"""Verify and restore downloaded private release assets without external tools."""
import argparse
import hashlib
import json
import tarfile
import tempfile
from pathlib import Path


def restore(downloads, destination):
    downloads, destination = downloads.resolve(), destination.resolve()
    if destination.exists() and any(destination.iterdir()):
        raise ValueError('Restore into an empty directory to protect existing work.')
    destination.mkdir(parents=True, exist_ok=True)
    manifest = json.loads((downloads / 'source-manifest.json').read_text())
    transfer = json.loads((downloads / 'source-transfer.json').read_text())
    with tempfile.TemporaryDirectory(prefix='linan-restore-') as temporary:
        for part in manifest['parts']:
            if Path(part['name']).name != part['name']:
                raise ValueError('Invalid archive name.')
            record = transfer['parts'][part['name']]
            combined = Path(temporary) / part['name']
            whole_hash = hashlib.sha256()
            with combined.open('wb') as output:
                for asset in record['assets']:
                    name = asset['name']
                    if Path(name).name != name:
                        raise ValueError('Invalid asset name.')
                    piece_hash = hashlib.sha256()
                    length = 0
                    with (downloads / name).open('rb') as source:
                        while data := source.read(1024 ** 2):
                            whole_hash.update(data)
                            piece_hash.update(data)
                            length += len(data)
                            output.write(data)
                    if piece_hash.hexdigest() != asset['sha256'] or length != asset['bytes']:
                        raise ValueError('Transfer checksum mismatch: ' + name)
            if whole_hash.hexdigest() != part['sha256'] or combined.stat().st_size != part['bytes']:
                raise ValueError('Archive checksum mismatch: ' + part['name'])
            with tarfile.open(combined, 'r:gz') as archive:
                archive.extractall(destination, filter='data')
            combined.unlink()
            print('Restored ' + part['name'], flush=True)
    for item in manifest['files']:
        relative = Path(item['path'])
        if relative.is_absolute() or '..' in relative.parts:
            raise ValueError('Invalid source path.')
        path = destination / item['path']
        if item['kind'] == 'file':
            with path.open('rb') as source:
                digest = hashlib.file_digest(source, 'sha256').hexdigest()
            if digest != item['sha256'] or path.stat().st_size != item['bytes']:
                raise ValueError('Source checksum mismatch: ' + item['path'])
        elif not path.is_symlink() or path.readlink().as_posix() != item['target']:
            raise ValueError('Source link mismatch: ' + item['path'])
    print('All source files verified.', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--downloads', type=Path, required=True)
    parser.add_argument('--destination', type=Path, required=True)
    args = parser.parse_args()
    restore(args.downloads, args.destination)
