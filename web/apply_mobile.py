"""Apply browser-shell files to an existing extracted release. No Unreal build/cook."""
from pathlib import Path
import argparse
import hashlib
import json
import shutil

ASSETS = Path(__file__).resolve().parent
MARKER = '<!-- SHOCKWAVE_TOUCH_V1 -->'

def patch_index(html):
    css_version = hashlib.sha1((ASSETS / 'shockwave-mobile.css').read_bytes()).hexdigest()[:12]
    js_version = hashlib.sha1((ASSETS / 'shockwave-mobile.js').read_bytes()).hexdigest()[:12]
    diagnostics_version = hashlib.sha1((ASSETS / 'shockwave-diagnostics.js').read_bytes()).hexdigest()[:12]
    if MARKER in html:
        return html
    anchor = '<script src="wasm-strings.js"></script>'
    if anchor not in html:
        raise ValueError('Unexpected Unreal page: shell script anchor is missing')
    return html.replace(anchor, MARKER + f'\n<link rel="stylesheet" href="shockwave-mobile.css?v={css_version}">\n'
                        f'<script src="shockwave-diagnostics.js?v={diagnostics_version}"></script>\n'
                        f'<script src="shockwave-mobile.js?v={js_version}"></script>\n' + anchor, 1)

def patch_cache(entries):
    names = ('shockwave-mobile.js', 'shockwave-mobile.css', 'shockwave-diagnostics.js')
    entries = [entry for entry in entries if entry['url'] not in names]
    # The stock engine data worker recognizes JS, Wasm and binary MIME types.
    # Leave CSS to the normal HTTP cache so it retains text/css.
    for name in ('shockwave-mobile.js', 'shockwave-diagnostics.js'):
        data = (ASSETS / name).read_bytes()
        entries.append({'url': name, 'size':len(data), 'sha1':hashlib.sha1(data).hexdigest(), 'br':0})
    return entries

def apply(stage):
    index = stage / 'index.html'
    html = patch_index(index.read_text(encoding='utf-8'))
    index.write_text(html, encoding='utf-8')
    # An obsolete compressed sibling must never serve the unpatched shell.
    compressed = stage / 'index.html.br'
    if compressed.exists():
        compressed.unlink()
    for name in ('shockwave-mobile.js', 'shockwave-mobile.css', 'shockwave-diagnostics.js'):
        shutil.copyfile(ASSETS / name, stage / name)
    cache = stage / 'wasm-cache.json'
    cache.write_text(json.dumps(patch_cache(json.loads(cache.read_text(encoding='utf-8'))), indent=2), encoding='utf-8')
    cache_br = stage / 'wasm-cache.json.br'
    if cache_br.exists():
        cache_br.unlink()
    print('Applied mobile browser shell; Unreal binaries and cooked content unchanged.')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage', type=Path)
    apply(parser.parse_args().stage.resolve())
