# PLAY-04, game 2: Treasure Hunt. Taps go to the visible picture; JS only reads where things were hidden.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view, boxes, overlaps
from test_release21 import play

def tap_item(a, it):
    # tap relative to the scene (Playwright scrolls it into view first, so items near the bottom are reachable)
    b = box(a, '#hscene'); a.page.click('#hscene', position={'x': it['x'] * b['w'], 'y': it['y'] * b['h']}, force=True)

def test_hunt_full_round_records_and_unlock(make_app):
    a = mochi(make_app); a.js("S.coins = 0; S.tickets = 0; save(); 0")
    play(a, 'treasure'); assert 'How to play' in a.page.inner_text('.gover'); a.page.click('[data-gact="resume"]')
    h = a.js('PG.h'); assert len(h['list']) == 4 and all(not i['cover'] for i in h['items'])
    for it in [i for i in h['items'] if i['target']]:
        tap_item(a, it); assert a.page.locator(f'#hlist [data-hl="{it["id"]}"].got').count() == 1
    a.page.wait_for_timeout(1000)
    assert 'found them all' in a.page.inner_text('.gover') and a.js("S.pet.games.treasure.sprout.done") == 1 and a.js("modeOpen(S, 'treasure', 'explorer')")
    assert a.js('PG.h.misses') == 0 and a.js('S.coins') == 0 and a.js('S.tickets') == 0 and a.errors == []

def test_hunt_decoys_misses_hint_pause_and_cover_lets_taps_through(make_app):
    a = mochi(make_app); a.js("recordPlay(S, 'treasure', 'sprout', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="treasure:explorer"]'); a.page.click('[data-gplay="treasure"]')
    h = a.js('PG.h'); decoy = next(i for i in h['items'] if not i['target'])
    tap_item(a, decoy); assert a.js('PG.h.misses') == 1 and a.js('PG.h.found.length') == 0
    tap_item(a, {'x': 0.5, 'y': 0.02}); assert a.js('PG.h.misses') == 2  # the sky: nothing there
    a.page.click('[data-gact="hhint"]'); assert a.page.locator('.hring').count() == 1
    # a partly covered item is still found by tapping on it (the leaves let the tap through)
    target = next(i for i in h['items'] if i['target'] and i['cover']); tap_item(a, target); assert a.js('PG.h.found.length') == 1
    tap_item(a, target); assert a.js('PG.h.misses') == 2  # tapping it again is fine
    a.page.click('[data-gact="pause"]'); nxt = next(i for i in h['items'] if i['target'] and not i['id'] == target['id'])
    a.js("(p) => { const s = document.getElementById('hscene'), r = s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, clientX: r.left + p[0] * r.width, clientY: r.top + p[1] * r.height})); }", [nxt['x'], nxt['y']])
    assert a.js('PG.h.found.length') == 1  # paused: nothing happens (the pause card covers the scene, so the tap is sent to it directly)
    a.page.click('[data-gact="resume"]'); a.page.click('.pethead .menubtn'); a.page.wait_for_timeout(300)
    assert a.screen() == 'home' and a.js('PG') is None and a.js("S.pet.games.treasure.explorer") is None and a.errors == []

def test_hunt_guardian_shows_silhouettes_and_no_hint(make_app):
    a = mochi(make_app); a.js("recordPlay(S, 'treasure', 'sprout', {score: 1}); recordPlay(S, 'treasure', 'explorer', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="treasure:guardian"]'); a.page.click('[data-gplay="treasure"]')
    assert a.page.locator('.hchip.shape').count() == 7 and a.page.locator('[data-gact="hhint"]').count() == 0
    assert a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_hunt_fits_first_viewport(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); play(a, 'treasure'); a.page.click('[data-gact="resume"]'); a.js('scrollTo(0,0)')
    bad = [f'{s} {box(a, s)}' for s in ['.pethead .menubtn', '.psub .backbtn', '[data-gact="pause"]', '#hscene', '[data-gact="hhint"]'] if not in_view(a, s, W, H)]
    for s in ['.hchip']:
        for b in boxes(a, s):
            if b[3] > H + 1: bad.append(f'list chip below the screen {b}')
    assert a.js("document.documentElement.scrollWidth") <= W + 1
    assert overlaps(boxes(a, '.pethead button, .psub button, .ghud2 button, .hside button')) == []
    assert bad == [], f'{W}x{H}: {bad}'
