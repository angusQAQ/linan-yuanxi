"""Build a self-contained, case-sensitive GitHub Pages artifact from tracked files."""
import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
FORMAL = Path('prototypes/linan-greybox/dist/full-city')
AUDIO = Path('prototypes/linan-greybox/dist/audio')
VENDOR = Path('prototypes/linan-greybox/dist/vendor')


def build(output):
    output = output.resolve()
    if output == ROOT or ROOT.is_relative_to(output):
        raise ValueError('The artifact must not replace the project.')
    if output.exists():
        shutil.rmtree(output)
    output.mkdir(parents=True)
    tracked = subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0')
    revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT).decode().strip()
    tag = revision[:12]
    copied = []
    for name in tracked:
        if not name:
            continue
        path = Path(name)
        if path.is_relative_to(FORMAL) and 'qa' not in path.relative_to(FORMAL).parts:
            relative = Path('full-city') / path.relative_to(FORMAL)
        elif path.is_relative_to(AUDIO):
            relative = Path('audio') / path.relative_to(AUDIO)
        elif path.is_relative_to(VENDOR):
            relative = Path('full-city/vendor') / path.relative_to(VENDOR)
        elif name == 'prototypes/linan-greybox/dist/expected-panorama.png':
            relative = Path('expected-panorama.png')
        else:
            continue
        source = (ROOT / path).resolve()
        if source.is_dir():  # The shared audio directory is copied via its real files.
            continue
        if not source.is_file() or not source.is_relative_to(ROOT):
            raise ValueError(f'Invalid asset: {name}')
        if str(source.relative_to(ROOT)) not in tracked:
            raise ValueError(f'Untracked dependency: {name}')
        target = output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, target)
        if target.suffix in {'.js', '.css', '.html'}:
            text = target.read_text()
            text = re.sub(r'\?v=[A-Za-z0-9._-]+', '?v=' + tag, text)
            if target.name == 'index.html':
                text = re.sub(r'<a href="\.\./compare\.html"[^>]*>.*?</a>', '', text)
            target.write_text(text)
        copied.append(relative.as_posix())
    # Audio is shared by the original development layout. The published site uses
    # real files rather than a directory symlink (Pages artifacts reject symlinks).
    shutil.copytree(output / 'audio', output / 'full-city/audio')
    shutil.rmtree(output / 'audio')
    assets_path = output / 'full-city/assets.json'
    assets = json.loads(assets_path.read_text())
    for asset in assets.values():
        asset['revision'] = tag
    assets_path.write_text(json.dumps(assets, ensure_ascii=False, indent=2) + '\n')
    sound_path = output / 'full-city/audio/world/manifest.json'
    sound = json.loads(sound_path.read_text())
    sound['music'] += '?v=' + tag
    sound['loops'] = {k: v + '?v=' + tag for k, v in sound['loops'].items()}
    for line in sound['lines'].values():
        line['file'] += '?v=' + tag
    sound_path.write_text(json.dumps(sound, ensure_ascii=False, indent=2) + '\n')
    (output / '.nojekyll').touch()
    (output / 'index.html').write_text('''<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>元夕・臨安</title><meta http-equiv="refresh" content="0;url=./full-city/"><script>location.replace('./full-city/'+location.search+location.hash)</script><a href="./full-city/">進入元夕・臨安</a></html>''')
    errors = []
    checked = 0

    def check_reference(file, ref):
        nonlocal checked
        url = urlsplit(ref)
        if url.scheme or url.netloc or not url.path or ref.startswith(('data:', '#')):
            return
        target = (file.parent / unquote(url.path)).resolve()
        checked += 1
        if not target.is_relative_to(output) or not target.exists():
            errors.append(f'{file.relative_to(output)} -> {ref}')

    for file in output.rglob('*'):
        if file.is_symlink():
            errors.append('Symlink: ' + str(file.relative_to(output)))
        if file.suffix not in {'.html', '.js', '.css'}:
            continue
        text = file.read_text()
        if file.suffix == '.html':
            for ref in re.findall(r'(?:src|href)=["\x27]([^"\x27]+)', text):
                check_reference(file, ref)
            for ref in re.findall(r'import\(["\x27]([^"\x27]+)', text):
                check_reference(file, ref)
            for mapping in re.findall(r'<script type="importmap">(.*?)</script>', text, re.S):
                for ref in json.loads(mapping).get('imports', {}).values():
                    check_reference(file, ref)
        elif file.suffix == '.css':
            for ref in re.findall(r'url\(["\x27]?([^\)"\x27]+)', text):
                check_reference(file, ref)
        elif file.parent.name != 'vendor':
            for ref in re.findall(r'(?:from\s*|import\s*)["\x27](\.{1,2}/[^"\x27]+)', text):
                check_reference(file, ref)
    for asset in assets.values():
        check_reference(output / 'full-city/index.html', asset['url'])
    for ref in [sound['music'], *sound['loops'].values(), *(v['file'] for v in sound['lines'].values())]:
        check_reference(output / 'full-city/audio/world/manifest.json', ref)
    for name in ['lantern', 'avenue', 'dance', 'adornment', 'moon', 'alley']:
        check_reference(output / 'full-city/index.html', 'audio/' + name + '.wav')
    glbs = list(output.rglob('*.glb'))
    for file in glbs:
        with file.open('rb') as stream:
            if stream.read(4) != b'glTF':
                errors.append('Invalid GLB: ' + str(file.relative_to(output)))
    if errors:
        raise ValueError('\n'.join(errors))
    files = [p for p in output.rglob('*') if p.is_file()]
    total = sum(p.stat().st_size for p in files)
    if total >= 1024 ** 3:
        raise ValueError('Pages artifact exceeds 1 GiB.')
    report = {'commit': revision, 'files': len(files), 'bytes': total, 'glbFiles': len(glbs), 'referencesChecked': checked, 'missingReferences': 0, 'symlinks': 0}
    (output / 'build-info.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))
    return report


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', type=Path, default=ROOT / '_site')
    build(parser.parse_args().output)
