"""Archive every project source file in independently restorable release assets.

Local credentials, tool metadata, dependency caches, Git internals and generated
deployment artifacts are excluded. Git history is saved separately as a bundle.
"""
import argparse
import gzip
import hashlib
import json
import os
import subprocess
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKIP_DIRS = {'.git', '.openai', '.codex', '.agents', 'node_modules', '__pycache__', '_site', '_surge-site', '_backups'}
SKIP_NAMES = {'.DS_Store', '.env'}


def sources():
    entries, excluded = [], []
    for folder, dirs, files in os.walk(ROOT):
        for name in list(dirs):
            path = Path(folder) / name
            if name in SKIP_DIRS:
                dirs.remove(name)
                excluded.append(str(path.relative_to(ROOT)))
            elif path.is_symlink():
                dirs.remove(name)
                entries.append(path)
        for name in files:
            path = Path(folder) / name
            if name in SKIP_NAMES or name.startswith('.env.') or path.suffix in {'.key', '.pem', '.pyc'}:
                excluded.append(str(path.relative_to(ROOT)))
            else:
                entries.append(path)
    return sorted(entries), sorted(excluded)


class HashReader:
    def __init__(self, stream):
        self.stream = stream
        self.hash = hashlib.sha256()

    def read(self, count):
        data = self.stream.read(count)
        self.hash.update(data)
        return data


def archive(destination, label, resume=False, local_first=False):
    destination = destination.resolve()
    if destination.is_relative_to(ROOT):
        raise ValueError('Keep source archives outside the project.')
    destination.mkdir(parents=True, exist_ok=True)
    files, excluded = sources()
    manifest = {'label': label, 'baseCommit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT).decode().strip(), 'excluded': excluded, 'files': [], 'parts': []}
    previous = destination / 'source-manifest.json'
    if resume and previous.exists():
        manifest = json.loads(previous.read_text())
        if manifest['label'] != label:
            raise ValueError('Archive label differs from the existing snapshot.')
        if 'totalFiles' in manifest:
            print('Source snapshot already completed.', flush=True)
            return
        saved = {item['path'] for item in manifest['files']}
        files = [path for path in files if path.relative_to(ROOT).as_posix() not in saved]
        manifest['resumeCommit'] = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT).decode().strip()
    if local_first:
        # macOS cloud placeholders can block on their first read. Start with
        # resident files so completed volumes can upload during hydration.
        files.sort(key=lambda path: bool(getattr(path.lstat(), 'st_flags', 0) & 0x40000000))
    groups, group, size = [], [], 0
    max_raw = 1500 * 1024 ** 2
    for path in files:
        length = 0 if path.is_symlink() else path.stat().st_size
        if length > max_raw:
            raise ValueError(f'File needs a larger asset strategy: {path}')
        if group and size + length > max_raw:
            groups.append(group)
            group, size = [], 0
        group.append(path)
        size += length
    if group:
        groups.append(group)
    progress = sum(item.get('bytes', 0) for item in manifest['files'])
    first_index = len(manifest['parts']) + 1
    total_parts = len(manifest['parts']) + len(groups)
    for index, group in enumerate(groups, first_index):
        name = f'{label}-{index:03d}.tar.gz'
        output = destination / name
        with output.open('wb') as raw:
            with gzip.GzipFile(filename='', mode='wb', fileobj=raw, compresslevel=1, mtime=0) as compressed:
                with tarfile.open(fileobj=compressed, mode='w|') as tar:
                    tar.copybufsize = 1024 ** 2
                    for path in group:
                        relative = path.relative_to(ROOT).as_posix()
                        info = tar.gettarinfo(str(path), arcname=relative)
                        info.uid = info.gid = 0
                        info.uname = info.gname = ''
                        if path.is_symlink():
                            resolved = path.resolve()
                            if not resolved.is_relative_to(ROOT) or not resolved.exists():
                                raise ValueError(f'Broken or external project link: {relative}')
                            info.linkname = os.path.relpath(resolved, path.parent)
                            tar.addfile(info)
                            manifest['files'].append({'path': relative, 'kind': 'symlink', 'target': info.linkname, 'part': name})
                        else:
                            before = path.stat()
                            with path.open('rb') as stream:
                                reader = HashReader(stream)
                                tar.addfile(info, reader)
                            after = path.stat()
                            if info.size != after.st_size:
                                raise ValueError(f'Source size changed during backup: {relative}')
                            if before.st_mtime_ns != after.st_mtime_ns:
                                # Cloud hydration can restore an older timestamp on
                                # first read. Verify content instead of rejecting it.
                                with path.open('rb') as verified:
                                    current_hash = hashlib.file_digest(verified, 'sha256').hexdigest()
                                if current_hash != reader.hash.hexdigest():
                                    raise ValueError(f'Source content changed during backup: {relative}')
                            manifest['files'].append({'path': relative, 'kind': 'file', 'bytes': info.size, 'sha256': reader.hash.hexdigest(), 'part': name})
                            progress += info.size
        with output.open('rb') as verified:
            digest = hashlib.file_digest(verified, 'sha256').hexdigest()
        if output.stat().st_size >= 2 * 1024 ** 3:
            raise ValueError('Release asset exceeds 2 GiB.')
        manifest['parts'].append({'name': name, 'bytes': output.stat().st_size, 'sha256': digest})
        (destination / 'source-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
        print(f'Part {index}/{total_parts} ready; {progress:,} source bytes archived; {output.stat().st_size:,} compressed bytes', flush=True)
    manifest['totalSourceBytes'] = sum(item.get('bytes', 0) for item in manifest['files'])
    manifest['totalFiles'] = len(manifest['files'])
    manifest['totalArchiveBytes'] = sum(part['bytes'] for part in manifest['parts'])
    (destination / 'source-manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
    checksums = ''.join(f"{part['sha256']}  {part['name']}\n" for part in manifest['parts'])
    (destination / 'SHA256SUMS').write_text(checksums)
    print(json.dumps({k: manifest[k] for k in ['totalFiles', 'totalSourceBytes', 'totalArchiveBytes']}, indent=2), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--destination', type=Path, required=True)
    parser.add_argument('--label', default='linan-source-2026-11-28')
    parser.add_argument('--resume', action='store_true')
    parser.add_argument('--local-first', action='store_true')
    args = parser.parse_args()
    archive(args.destination, args.label, args.resume, args.local_first)
