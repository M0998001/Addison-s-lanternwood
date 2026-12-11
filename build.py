#!/usr/bin/env python3
"""Build index.html and sw.js from src/.

  python3 build.py          write index.html and sw.js
  python3 build.py --check  exit 1 if the committed index.html / sw.js do not match src/ (used in CI)

BUILD_ID is a hash of every input, so the service-worker cache version changes automatically
whenever anything the app ships changes, and builds are reproducible.
"""
import hashlib, json, pathlib, sys

APP_VERSION = '1.4.0'
ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / 'src'
ART = ROOT / 'art'  # optional illustrations (webp), picked up automatically
JS = ['util.js', 'math.js', 'reading.js', 'science.js', 'art.js', 'health.js', 'history.js', 'explain.js',
      'catalog.js', 'pet.js', 'core.js', 'skills.js', 'app.js', 'teach.js', 'music.js', 'shop.js', 'settings.js', 'games.js']
STATIC = ['manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png']

def build():
    art = sorted(p.name for p in ART.glob('*.webp')) if ART.exists() else []
    static = STATIC + ['art/' + a for a in art]
    inputs = [SRC / 'template.html', SRC / 'styles.css', SRC / 'sw.template.js'] + [SRC / f for f in JS] + [ROOT / f for f in static]
    h = hashlib.sha256(APP_VERSION.encode())
    for f in inputs:
        h.update(f.relative_to(ROOT).as_posix().encode()); h.update(f.read_bytes())
    build_id = h.hexdigest()[:10]
    art_ids = json.dumps([a[:-5] for a in art])
    js = f"const APP_VERSION = '{APP_VERSION}', BUILD_ID = '{build_id}', ART_FILES = {art_ids};\n" + '\n'.join((SRC / f).read_text() for f in JS)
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
