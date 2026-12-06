"""Browser regression tests. Run: python3 -m pytest tests/e2e -q
Needs: pip install pytest playwright && python3 -m playwright install chromium
Set CHROME_PATH to use an installed Chrome instead of Playwright's Chromium."""
import functools, http.server, json, os, pathlib, shutil, socketserver, threading
import pytest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIXTURES = ROOT / 'tests' / 'fixtures'

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()

def serve(directory):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler); httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

@pytest.fixture(scope='session')
def site(tmp_path_factory):
    # Serve a copy so update tests can change files without touching the repo
    d = tmp_path_factory.mktemp('site')
    for name in ['index.html', 'sw.js', 'manifest.webmanifest']: shutil.copy(ROOT / name, d / name)
    shutil.copytree(ROOT / 'icons', d / 'icons')
    if (ROOT / 'art').exists(): shutil.copytree(ROOT / 'art', d / 'art')
    httpd = serve(d)
    yield {'dir': d, 'url': f'http://localhost:{httpd.server_address[1]}/'}
    httpd.shutdown()

@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        kw = {'args': ['--no-sandbox']}
        if os.environ.get('CHROME_PATH'): kw['executable_path'] = os.environ['CHROME_PATH']
        b = p.chromium.launch(**kw); yield b; b.close()

def legacy(name):
    return json.loads((FIXTURES / f'legacy_{name}.json').read_text())['raw']

class App:
    """A fresh browser context (own storage) with error and request tracking."""
    def __init__(self, browser, site, viewport=None, init_storage=None, init_script=None, clock=False):
        self.site = site
        self.ctx = browser.new_context(viewport=viewport or {'width': 1024, 'height': 768}, accept_downloads=True, service_workers='allow')
        self.errors, self.requests = [], []
        if init_storage:
            self.ctx.add_init_script("(() => { if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded','1'); const d = %s; for (const k in d) localStorage.setItem(k, d[k]); })()" % json.dumps(init_storage))
        if init_script: self.ctx.add_init_script(init_script)
        self.page = self.ctx.new_page()
        if clock: self.page.clock.install()
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.on('console', lambda m: self.errors.append(m.text) if m.type == 'error' else None)
        self.page.on('request', lambda r: self.requests.append(r.url))
    def open(self, wait=500):
        self.page.goto(self.site['url']); self.page.wait_for_timeout(wait); return self
    def js(self, expr, arg=None): return self.page.evaluate(expr, arg) if arg is not None else self.page.evaluate(expr)
    def screen(self): return self.js('cur.screen')
    def q(self): return self.js('L && ({t:L.qs[L.i].type,a:L.qs[L.i].answer,c:(L.qs[L.i].choices||[]).map(c=>c.value),i:L.i,p:L.qs[L.i].prompt})')
    def answer(self, right=True, wait=True):
        """Pick a choice, tap Check (or type and tap ✔), then tap Next unless wait=False."""
        q = self.q(); pg = self.page
        if q['t'] == 'mc':
            k = q['c'].index(q['a']) if right else [j for j, v in enumerate(q['c']) if v != q['a']][0]
            pg.click(f'[data-ch="{k}"]'); pg.click('[data-act=check]')
        elif q['t'] == 'order':
            order = self.js("(r) => { const q = L.qs[L.i], used = []; return r ? q.answer.split('|').map(w => { const k = q.tiles.findIndex((t, j) => t === w && !used.includes(j)); used.push(k); return k; }) : q.tiles.map((_, k) => k); }", right)
            for k in order: pg.click(f'[data-tile="{k}"]')
            pg.click('[data-act=check]')
        elif q['t'] == 'clock':
            if right: self.js("L.clock = L.qs[L.i].answer; 0")
            pg.click('[data-act=check]')
        else:
            for d in (q['a'] if right else str(int(q['a']) + 1)): pg.click(f'[data-d="{d}"]')
            pg.click('[data-d=ok]')
        if wait:
            pg.click('[data-act=next]'); pg.wait_for_timeout(120)
    def lesson(self, subj, lvl, right=10):
        self.js(f"startLesson('{subj}',{lvl},{{skipTeach:true}})"); self.page.wait_for_timeout(150)
        for i in range(10): self.answer(i < right)
        self.page.wait_for_timeout(300)
    def third_party(self):
        return [u for u in self.requests if not u.startswith(self.site['url']) and not u.startswith(('data:', 'blob:'))]
    def close(self): self.ctx.close()

@pytest.fixture
def make_app(browser, site):
    apps = []
    def make(**kw):
        a = App(browser, site, **kw); apps.append(a); return a
    yield make
    for a in apps: a.close()
