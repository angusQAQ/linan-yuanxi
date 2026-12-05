"""Check deployed commit, game entry, GLB delivery and byte-range audio on both hosts."""
import argparse
import concurrent.futures
import json
import struct
import subprocess
import time
from pathlib import Path
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parents[1]


def fetch(url, byte_range=None):
    command = ['curl', '--fail', '--silent', '--show-error', '--location', '--max-time', '25',
               '--header', 'Cache-Control: no-cache', '--write-out', '\n%{http_code}']
    if byte_range:
        command += ['--range', byte_range, '--max-filesize', '4096']
    result = subprocess.run(command + [url], capture_output=True)
    if result.returncode:
        raise RuntimeError('Request failed: ' + url + ': ' + result.stderr.decode(errors='replace')[-300:])
    body, _, status = result.stdout.rpartition(b'\n')
    return body, int(status)


def model_header(url):
    body, status = fetch(url, '0-19')
    if status != 206 or len(body) != 20 or body[:4] != b'glTF' or struct.unpack('<I', body[4:8])[0] != 2:
        raise ValueError('Invalid GLB/range response: ' + url)


def verify(name, base, revision, all_models):
    build, status = fetch(base + 'build-info.json?verify=' + revision)
    info = json.loads(build)
    if status != 200 or info['commit'] != revision or info['missingReferences'] or info['symlinks']:
        raise ValueError('Website build differs from the expected commit: ' + name)
    entry, status = fetch(base + 'full-city/?verify=' + revision)
    if status != 200 or '元夕'.encode() not in entry:
        raise ValueError('Game entry is unavailable: ' + name)
    body, status = fetch(base + 'full-city/assets.json?verify=' + revision)
    assets = json.loads(body)
    if status != 200 or not assets or any(a.get('revision') != revision[:12] for a in assets.values()):
        raise ValueError('Website models differ from the expected commit: ' + name)
    if all_models:
        paths = sorted(p.relative_to(ROOT / '_site').as_posix() for p in (ROOT / '_site').rglob('*.glb'))
        if len(paths) != info['glbFiles']:
            raise ValueError('Build the matching local artifact before checking all models.')
        urls = [base + path + '?v=' + revision[:12] for path in paths]
    else:
        urls = [urljoin(base + 'full-city/', next(iter(assets.values()))['url']) + '?v=' + revision[:12]]
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(model_header, urls))
    body, status = fetch(base + 'full-city/audio/world/manifest.json?verify=' + revision)
    if status != 200:
        raise ValueError('Audio manifest is unavailable: ' + name)
    music = urljoin(base + 'full-city/audio/world/', json.loads(body)['music'])
    body, status = fetch(music, '0-1023')
    if status != 206 or len(body) != 1024:
        raise ValueError('Music byte-range playback is unavailable: ' + name)
    return {'site': name, 'url': base, 'commit': info['commit'], 'glbFiles': info['glbFiles'],
            'modelsRangeChecked': len(urls), 'musicRangeStatus': status, 'musicRangeBytes': len(body)}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--only', choices=['githubPages', 'surge'])
    parser.add_argument('--all-models', action='store_true')
    parser.add_argument('--attempts', type=int, default=12)
    parser.add_argument('--revision')
    args = parser.parse_args()
    revision = args.revision or subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT).decode().strip()
    targets = json.loads((ROOT / 'deploy/targets.json').read_text())
    if args.only:
        targets = {args.only: targets[args.only]}
    results = []
    for name, base in targets.items():
        for attempt in range(args.attempts):
            try:
                results.append(verify(name, base, revision, args.all_models))
                break
            except (RuntimeError, ValueError, KeyError) as error:
                if attempt + 1 == args.attempts:
                    raise
                print(str(error) + '; waiting for deployment (' + str(attempt + 1) + ')', flush=True)
                time.sleep(5)
    print(json.dumps({'expectedCommit': revision, 'sites': results, 'synchronized': len(results) == len(targets)}, indent=2), flush=True)


if __name__ == '__main__':
    main()
