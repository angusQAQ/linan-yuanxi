"""Upload completed source archives as small, hash-verified private release assets.

The release must already exist. Requires an authenticated GitHub CLI. This can
run while archive_sources.py is preparing later volumes in the same directory.
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
import subprocess
import threading
import time
from pathlib import Path


def run(args):
    root = args.directory.resolve()
    chunks = root / 'chunks'
    chunks.mkdir(exist_ok=True)
    lock = threading.Lock()
    transfer_path = root / 'source-transfer.json'
    transfer = json.loads(transfer_path.read_text()) if transfer_path.exists() else {'version': 1, 'parts': {}, 'uploaded': {}}
    if transfer.get('repo', args.repo) != args.repo or transfer.get('releaseId', args.release_id) != args.release_id:
        raise ValueError('Transfer state belongs to a different release.')
    transfer.update({'repo': args.repo, 'tag': args.tag, 'releaseId': args.release_id})

    def save():
        temporary = root / 'source-transfer.tmp'
        temporary.write_text(json.dumps(transfer, indent=2) + '\n')
        temporary.replace(transfer_path)

    def assets():
        result = subprocess.run(['gh', 'api', f'repos/{args.repo}/releases/{args.release_id}/assets?per_page=100'], capture_output=True, text=True)
        if result.returncode:
            return {}
        return {item['name']: item for item in json.loads(result.stdout)}

    def matches(item, expected):
        return item.get('state') == 'uploaded' and item.get('size') == expected['bytes'] and item.get('digest') == 'sha256:' + expected['sha256']

    def upload(expected):
        name = expected['name']
        for attempt in range(4):
            existing = assets().get(name, {})
            settle_until = time.monotonic() + args.settle_existing_seconds
            while existing.get('state') == 'starter' and time.monotonic() < settle_until:
                # A previous uploader may still be streaming this same asset.
                # Let it finish before retrying, rather than deleting its work.
                time.sleep(15)
                existing = assets().get(name, {})
            if existing.get('state') == 'uploaded' and not matches(existing, expected):
                raise ValueError('Existing release asset has different content: ' + name)
            if not matches(existing, expected):
                result = subprocess.run(['gh', 'release', 'upload', args.tag, str(chunks / name), '--repo', args.repo, '--clobber'], capture_output=True, text=True)
                if result.returncode:
                    print('Retry ' + name + ': ' + result.stderr[-200:], flush=True)
                    time.sleep(4 * (attempt + 1))
                    continue
            if matches(assets().get(name, {}), expected):
                with lock:
                    transfer['uploaded'][name] = {**expected, 'remoteVerified': True}
                    save()
                # The local chunk is a temporary duplicate, now verified on GitHub.
                (chunks / name).unlink(missing_ok=True)
                print('Verified on GitHub: ' + name, flush=True)
                return
        raise RuntimeError('Upload failed: ' + name)

    prepared, futures = set(transfer['parts']), {}
    last_notice = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        for record in transfer['parts'].values():
            for asset in record['assets']:
                if asset['name'] not in transfer['uploaded']:
                    futures[pool.submit(upload, asset)] = asset['name']
        while True:
            try:
                manifest = json.loads((root / 'source-manifest.json').read_text())
                verified = json.loads((root / 'verification-log.json').read_text())
            except (FileNotFoundError, json.JSONDecodeError):
                time.sleep(3)
                continue
            for index, part in enumerate(manifest['parts']):
                name = part['name']
                if name in prepared:
                    continue
                if name not in verified:
                    continue  # The tar must pass file-by-file validation first.
                if index == 0 and args.legacy_first:
                    remote = assets().get(name, {})
                    if matches(remote, part):
                        with lock:
                            transfer['parts'][name] = {'sha256': part['sha256'], 'bytes': part['bytes'], 'assets': [part]}
                            transfer['uploaded'][name] = {**part, 'remoteVerified': True}
                            save()
                        (root / name).unlink(missing_ok=True)
                        prepared.add(name)
                        print('Verified original first volume on GitHub', flush=True)
                    continue
                if len(futures) >= args.workers * 3:
                    continue
                whole_hash = hashlib.sha256()
                pieces = []
                with (root / name).open('rb') as source:
                    ordinal = 0
                    while True:
                        data = source.read(args.chunk_mib * 1024 ** 2)
                        if not data:
                            break
                        ordinal += 1
                        piece_name = name + f'.chunk-{ordinal:03d}'
                        digest = hashlib.sha256(data).hexdigest()
                        whole_hash.update(data)
                        (chunks / piece_name).write_bytes(data)
                        pieces.append({'name': piece_name, 'bytes': len(data), 'sha256': digest})
                if whole_hash.hexdigest() != part['sha256']:
                    raise ValueError('Archive changed: ' + name)
                with lock:
                    transfer['parts'][name] = {'sha256': part['sha256'], 'bytes': part['bytes'], 'assets': pieces}
                    save()
                # Every byte remains in the local chunks until each remote digest
                # is confirmed; this avoids retaining two full temporary copies.
                (root / name).unlink()
                prepared.add(name)
                for piece in pieces:
                    futures[pool.submit(upload, piece)] = piece['name']
                print('Scheduled ' + name + ': ' + str(len(pieces)) + ' transfer chunks', flush=True)
            for future in list(futures):
                if future.done():
                    future.result()
                    del futures[future]
            complete = len(prepared) == len(manifest['parts']) and 'totalFiles' in manifest
            if complete and not futures:
                break
            if time.monotonic() - last_notice > 45:
                print(f"Transfer progress: {len(transfer['uploaded'])} assets verified; {len(prepared)} volumes prepared; {len(futures)} queued", flush=True)
                last_notice = time.monotonic()
            time.sleep(3)
    print('ALL_SOURCE_TRANSFERS_VERIFIED', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--directory', type=Path, required=True)
    parser.add_argument('--repo', required=True)
    parser.add_argument('--tag', required=True)
    parser.add_argument('--release-id', type=int, required=True)
    parser.add_argument('--workers', type=int, default=8)
    parser.add_argument('--chunk-mib', type=int, default=128)
    parser.add_argument('--legacy-first', action='store_true')
    parser.add_argument('--settle-existing-seconds', type=int, default=0)
    run(parser.parse_args())
