"""Publish the Pages build to the fixed Surge domain without changing that build."""
import base64
import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def safe_log(value):
    token = os.environ.get('SURGE_TOKEN')
    if token:
        for secret in (token, base64.b64encode(('token:' + token).encode()).decode()):
            value = value.replace(secret, '[REDACTED]')
    value = re.sub(r'\x1b\[[0-?]*[ -/]*[@-~]', '', value)
    return re.sub(r'[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}', '[account email]', value)


def publish():
    target = json.loads((ROOT / 'deploy/targets.json').read_text())['surge']
    url = urlsplit(target)
    if url.scheme != 'https' or not url.hostname.endswith('.surge.sh') or url.path != '/':
        raise ValueError('Invalid fixed Surge destination.')
    cli = ROOT / 'node_modules/.bin/surge'
    if not cli.is_file():
        raise RuntimeError('Run npm ci before publishing.')
    env = {**os.environ, 'CI': '1', 'NO_COLOR': '1'}
    auth = subprocess.run([str(cli), 'whoami'], capture_output=True, text=True, env=env)
    if auth.returncode:
        raise RuntimeError('Surge is not authenticated. Run npm run surge:login locally, or configure the SURGE_TOKEN Actions secret.')
    source = ROOT / '_site'
    report = json.loads((source / 'build-info.json').read_text())
    if report['missingReferences'] or report['symlinks']:
        raise ValueError('Publish only a validated, self-contained build.')
    if (source / 'CNAME').exists():
        raise ValueError('The shared Pages artifact must not contain a Surge CNAME.')
    files = [p for p in source.rglob('*') if p.is_file()]
    if any(p.is_symlink() for p in source.rglob('*')):
        raise ValueError('Deployment artifact contains symlinks.')
    if sum(p.stat().st_size for p in files) > 450_000_000 or len(files) > 10100:
        raise ValueError('The build exceeds the documented Surge project limit.')
    staging = ROOT / '_surge-site'
    if staging.exists():
        shutil.rmtree(staging)
    shutil.copytree(source, staging)
    print('Publishing commit ' + report['commit'] + ' to ' + target, flush=True)
    result = subprocess.run([str(cli), str(staging), url.hostname, '--force', 'https'],
                            capture_output=True, text=True, env=env)
    print(safe_log(result.stdout), flush=True)
    if result.returncode:
        print(safe_log(result.stderr), flush=True)
        raise RuntimeError('Surge publish failed; check authentication, domain access and account verification.')
    if (source / 'CNAME').exists():
        raise RuntimeError('Surge unexpectedly modified the shared Pages artifact.')
    print('Surge publish completed; the shared Pages artifact is unchanged.', flush=True)


if __name__ == '__main__':
    publish()
