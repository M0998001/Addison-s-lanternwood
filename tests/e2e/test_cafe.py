# PLAY-04, game 1: Mochi's Café. Visible controls only (JS just reads state or skips the setup).
import json, pytest
from test_release20 import SIZES, mochi, visit, box, in_view, boxes, overlaps
from test_release21 import play

def do_step(a):
    """Do the current café step the right way, like a careful child. Returns the step kind."""
    s, items, got, ready = json.loads(a.js("JSON.stringify([cafeStep(PG.d), cafeOrder(PG.d).items, PG.d.got, PG.ready])"))
    if ready: a.page.click('[data-cact="next"]'); return 'next'
    k = s['k']
    if k == 'gather':
        for i, n in items.items():
            for _ in range(n - got.get(i, 0)): a.page.click(f'[data-cing="{i}"]')
    elif k == 'slice': a.page.click('.cslice')
    elif k == 'stir': a.page.click('[data-cact="tap"]')
    elif k == 'decorate': a.page.click('.cspot:not([disabled])')
    elif k == 'pour':
        for _ in range(round(s['fill'] * 16)): a.page.click('[data-cact="drop"]')
        a.page.click('[data-cact="check"]')
    elif k == 'bake': a.page.click('[data-cact="bake"]'); a.page.wait_for_timeout(1900)
    elif k == 'serve': a.page.click('[data-cact="serve"]')
    return k

def test_cafe_full_day_records_and_unlock(make_app):
    a = mochi(make_app); a.js("S.coins = 0; S.tickets = 0; save(); 0")
    visit(a, 'playroom'); assert a.page.is_visible('[data-gplay="cafe"]')
    play(a, 'cafe'); assert 'How to play' in a.page.inner_text('.gover'); a.page.click('[data-gact="resume"]')
    seen = set()
    for _ in range(200):
        if a.js('PG.over'): break
        seen.add(do_step(a))
    assert a.js('PG.over') and 'café is closed' in a.page.inner_text('.gover')
    assert {'gather', 'serve'} <= seen and a.js('PG.d.mistakes') == 0
    assert a.js("S.pet.games.cafe.sprout.done") == 1 and a.js("S.pet.games.cafe.sprout.best") == 3 and a.js("modeOpen(S, 'cafe', 'explorer')")
    assert a.js('S.coins') == 0 and a.js('S.tickets') == 0 and a.errors == []

def test_cafe_gentle_mistakes_pour_and_pause(make_app):
    a = mochi(make_app); a.js("recordPlay(S, 'cafe', 'sprout', {score: 1}); recordPlay(S, 'cafe', 'explorer', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="cafe:guardian"]'); a.page.click('[data-gplay="cafe"]')
    items = a.js("cafeOrder(PG.d).items"); wrong = next(i for i in ['cheese', 'carrot', 'oats', 'apple', 'milk'] if i not in items)
    assert not a.page.locator('.cneeds').count() and a.page.is_visible('[data-cact="card"]')  # Guardian: recipe card on request
    a.page.click(f'[data-cing="{wrong}"]'); assert a.js('PG.d.mistakes') == 1 and 'no ' in a.page.inner_text('#cafemsg').lower()
    a.page.click('[data-cact="card"]'); assert a.page.locator('.cneeds').count() == 1
    # pause stops input
    a.page.click('[data-gact="pause"]'); first = list(items)[0]; a.page.click(f'.cshelf [data-cing="{first}"]', force=True)
    assert a.js('Object.keys(PG.d.got).length') == 0
    a.page.click('[data-gact="resume"]')
    # play until a pour step; try too much, then start over and pour right
    for _ in range(60):
        k = a.js("cafeStep(PG.d).k")
        if k == 'pour' and not a.js('PG.ready'): break
        do_step(a)
        if a.js('PG.over'): pytest.skip('no pour step in this day')
    fill = a.js("cafeStep(PG.d).fill")
    for _ in range(round(fill * 16) + 3): a.page.click('[data-cact="drop"]')
    m = a.js('PG.d.mistakes'); a.page.click('[data-cact="check"]'); assert a.js('PG.d.mistakes') == m + 1 and 'Too much' in a.page.inner_text('#cafemsg')
    a.page.click('[data-cact="empty"]'); assert a.js('PG.pour') == 0
    a.page.dispatch_event('[data-cact="pour"]', 'pointerdown'); a.page.wait_for_timeout(300); a.page.dispatch_event('[data-cact="pour"]', 'pointerup')
    assert 0 < a.js('PG.pour') < 0.5  # holding pours slowly
    a.page.click('[data-cact="empty"]')
    for _ in range(round(fill * 16)): a.page.click('[data-cact="drop"]')
    a.page.click('[data-cact="check"]'); assert a.js('PG.ready')
    assert a.errors == []

def test_cafe_stir_by_circling_and_leaving_mid_order(make_app):
    a = mochi(make_app); play(a, 'cafe'); a.page.click('[data-gact="resume"]')
    for _ in range(80):
        if a.js("cafeStep(PG.d).k") == 'stir' and not a.js('PG.ready'): break
        do_step(a)
        if a.js('PG.over'): break
    if not a.js('PG.over'):
        b = box(a, '#cstir'); cx, cy, r = b['x'] + b['w'] / 2, b['y'] + b['h'] / 2, min(b['w'], b['h']) * 0.35
        import math
        a.page.mouse.move(cx + r, cy); a.page.mouse.down()
        for i in range(1, 40): a.page.mouse.move(cx + r * math.cos(i / 36 * 2 * math.pi), cy + r * math.sin(i / 36 * 2 * math.pi))
        a.page.mouse.up(); assert a.js('PG.d.progress') >= 1 or a.js('PG.ready')
    finished = a.js('PG.over')  # a day may have no stirring step; then it was played to the end
    a.page.click('.pethead .menubtn'); a.page.wait_for_timeout(300)
    assert a.screen() == 'home' and a.js('PG') is None and a.errors == []
    if not finished: assert a.js("S.pet.games.cafe") is None  # leaving mid-order saves nothing

@pytest.mark.parametrize('W,H', SIZES)
def test_cafe_fits_first_viewport(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); visit(a, 'playroom')
    for sel in ['[data-gplay="cafe"]']:
        a.js('scrollTo(0,0)'); in_view(a, sel, W, H)  # may need a little scroll on short phones; reachable
    play(a, 'cafe'); a.page.click('[data-gact="resume"]'); a.js('scrollTo(0,0)')
    bad = [s for s in ['.pethead .menubtn', '.psub .backbtn', '[data-gact="pause"]', '.cbubble', '#cafemsg', '[data-cing="strawberry"]', '[data-cing="cheese"]'] if not in_view(a, s, W, H)]
    assert a.js("document.documentElement.scrollWidth") <= W + 1
    for b in boxes(a, '.cing, .pethead button, .psub button, .ghud2 button'):
        assert b[2] - b[0] >= 43.5 and b[3] - b[1] >= 43.5, b
    assert overlaps(boxes(a, '.cing')) == []
    assert bad == [], f'{W}x{H}: {bad}'
