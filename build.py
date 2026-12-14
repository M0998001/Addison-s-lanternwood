#!/usr/bin/env python3
"""Build index.html and sw.js from src/.

  python3 build.py          write index.html and sw.js
  python3 build.py --check  exit 1 if the committed index.html / sw.js do not match src/ (used in CI)

BUILD_ID is a hash of every input, so the service-worker cache version changes automatically
whenever anything the app ships changes, and builds are reproducible.
"""
import hashlib, re, json, pathlib, sys

APP_VERSION = '2.3.0'
ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
ART = ROOT / 'art'  # optional illustrations (webp), picked up automatically
JS = ['util.js', 'math.js', 'reading.js', 'science.js', 'art.js', 'health.js', 'history.js', 'explain.js',
      'catalog.js', 'pet.js', 'minigames.js', 'toys.js', 'cooking.js', 'rooms.js', 'outfitsets.js', 'quests.js', 'core.js', 'skills.js', 'app.js', 'teach.js', 'music.js', 'shop.js', 'mochi.js', 'playroom.js', 'toyplay.js', 'kitchen.js', 'personality.js', 'decor.js', 'outfits.js', 'questplay.js', 'settings.js', 'games.js']
STATIC = ['manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png']

MOCHI = ART / 'mochi'  # Mochi art pack: characters are embedded (recolorable); rooms, props, companions ship as files
ATTRS = 'class|cx|cy|d|fill|fill-opacity|stroke|stroke-width|stroke-linecap|stroke-linejoin|opacity|r|rx|ry|transform|x|y|width|height|font-size|font-family|font-weight'
SAFE_SVG = re.compile((r'^<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 \d+ \d+">(?:<(?:g|path|ellipse|circle|rect|line|polyline|polygon)(?: (?:' + ATTRS + r')="[#\w .,\-()%]*")*/?>|</g>|<text(?: (?:' + ATTRS + r')="[#\w .,\-]*")*>[A-Za-z?!]{1,3}</text>)*</svg>\s*$'))

def safe_svg(path):
    text = path.read_text().strip()
    if not SAFE_SVG.match(text):
        sys.exit(f'Refusing {path}: only plain shapes are allowed in shipped SVGs (no scripts, links or styles; text only for a short Z or ?).')
    return text

def build():
    art = sorted(p.name for p in ART.glob('*.webp')) if ART.exists() else []
    chars = sorted(MOCHI.glob('characters/*.svg')) if MOCHI.exists() else []
    mochi_files = sorted(p.relative_to(ART).as_posix() for d in ('rooms', 'props', 'companions') for p in (MOCHI / d).glob('*.svg')) if MOCHI.exists() else []
    for f in mochi_files: safe_svg(ART / f)
    mochi_art = json.dumps({p.stem: safe_svg(p) for p in chars}, separators=(',', ':'))
    static = STATIC + ['art/' + a for a in art] + ['art/' + f for f in mochi_files]
    inputs = [SRC / 'template.html', SRC / 'styles.css', SRC / 'sw.template.js'] + [SRC / f for f in JS] + [ROOT / f for f in static] + chars
    h = hashlib.sha256(APP_VERSION.encode())
    for f in inputs:
        h.update(f.relative_to(ROOT).as_posix().encode()); h.update(f.read_bytes())
    build_id = h.hexdigest()[:10]
    art_ids = json.dumps([a[:-5] for a in art])
    mochi_ids = json.dumps([f[:-4] for f in mochi_files])
    js = f"const APP_VERSION = '{APP_VERSION}', BUILD_ID = '{build_id}', ART_FILES = {art_ids}, MOCHI_FILES = {mochi_ids}, MOCHI_ART = {mochi_art};\n" + '\n'.join((SRC / f).read_text() for f in JS)
    tpl = (SRC / 'template.html').read_text()
    html = (tpl.replace('/*CSS*/', (SRC / 'styles.css').read_text())
               .replace('/*JS*/', js)
               .replace('__APP_VERSION__', APP_VERSION).replace('__BUILD_ID__', build_id))
    assets = ['./', './index.html'] + ['./' + f for f in static]
    sw = (SRC / 'sw.template.js').read_text().replace('__BUILD_ID__', build_id).replace('__ASSETS__', json.dumps(assets))
    return {'index.html': html, 'sw.js': sw}, build_id

if __name__ == '__main__':
    out, build_id = build()
    if '--check' in sys.argv:
        bad = [n for n, text in out.items() if not (ROOT / n).exists() or (ROOT / n).read_text() != text]
        if bad:
            print('Out of date: ' + ', '.join(bad) + '. Run python3 build.py and commit the result.'); sys.exit(1)
        print(f'Build is up to date ({APP_VERSION}, {build_id}).'); sys.exit(0)
    for n, text in out.items(): (ROOT / n).write_text(text)
    print(f'Built index.html and sw.js ({APP_VERSION}, {build_id}, {len(out["index.html"])} bytes).')
