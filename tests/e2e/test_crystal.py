# PLAY-04, game 4: Crystal Quest. Swaps are made by tapping (or swiping) the visible crystals.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view, boxes, overlaps
from test_release21 import play

def cell(r, c): return f'[data-cx="{r},{c}"]'

def test_crystal_play_to_win_by_tapping_records_and_unlock(make_app):
    a = mochi(make_app); a.js("S.coins = 0; S.tickets = 0; save(); 0")
    play(a, 'crystal'); assert 'How to play' in a.page.inner_text('.gover'); a.page.click('[data-gact="resume"]')
    for _ in range(200):
        if a.js('PG.over || crystalWon(PG.b)'): break
        (r1, c1), (r2, c2) = a.js('crystalHint(PG.b)')
        a.page.click(cell(r1, c1)); a.page.click(cell(r2, c2))
    a.page.wait_for_timeout(800)
    assert 'cave is shining' in a.page.inner_text('.gover') and a.js("S.pet.games.crystal.sprout.done") == 1 and a.js("modeOpen(S, 'crystal', 'explorer')")
    assert a.js('S.coins') == 0 and a.errors == []

def test_crystal_bad_swap_select_swipe_hint_pause(make_app):
    a = mochi(make_app); a.js("recordPlay(S, 'crystal', 'sprout', {score: 1}); recordPlay(S, 'crystal', 'explorer', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="crystal:guardian"]'); a.page.click('[data-gplay="crystal"]')
    bad = a.js("(() => { const b = PG.b; for (let r = 0; r < b.h; r++) for (let c = 0; c + 1 < b.w; c++) if (b.cells[r][c] && !b.cells[r][c].rock && b.cells[r][c+1] && !b.cells[r][c+1].rock && !wouldMatch(b, [r, c], [r, c + 1])) return [r, c]; })()")
    a.page.click(cell(*bad)); a.page.click(cell(bad[0], bad[1] + 1)); assert a.js('PG.b.moves') == 0  # refused, nothing used
    # swipe from one crystal to its neighbor
    (r1, c1), (r2, c2) = a.js('crystalHint(PG.b)'); b1, b2 = box(a, cell(r1, c1)), box(a, cell(r2, c2))
    a.page.mouse.move(b1['x'] + b1['w'] / 2, b1['y'] + b1['h'] / 2); a.page.mouse.down(); a.page.mouse.move(b2['x'] + b2['w'] / 2, b2['y'] + b2['h'] / 2, steps=4); a.page.mouse.up()
    assert a.js('PG.b.moves') == 1
    # Guardian: three hints
    a.page.click('[data-gact="chint"]'); assert a.js('PG.hints') == 2 and a.page.locator('.ccell.hint').count() == 2
    a.page.click('[data-gact="pause"]'); (r1, c1), (r2, c2) = a.js('crystalHint(PG.b)')
    a.js("(p) => { crystalTap(document.querySelector(`[data-cx=\"${p[0]},${p[1]}\"]`)); }", [r1, c1]); assert a.js('PG.sel') is None  # paused
    a.page.click('[data-gact="resume"]'); a.page.click('.pethead .menubtn'); a.page.wait_for_timeout(300)
    assert a.screen() == 'home' and a.js('PG') is None and a.js("S.pet.games.crystal.guardian") is None and a.errors == []

def test_crystal_out_of_moves_offers_retry(make_app):
    a = mochi(make_app); a.js("recordPlay(S, 'crystal', 'sprout', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="crystal:explorer"]'); a.page.click('[data-gplay="crystal"]')
    a.js("PG.b.moves = CRYSTAL_MODES.explorer.moves - 1; PG.b.ice.forEach(r => r.fill(true)); 0")
    (r1, c1), (r2, c2) = a.js('crystalHint(PG.b)'); a.page.click(cell(r1, c1)); a.page.click(cell(r2, c2)); a.page.wait_for_timeout(800)
    assert 'So close' in a.page.inner_text('.gover'); a.page.click('[data-gact="again"]'); assert a.js('PG.b.moves') == 0 and not a.js('PG.over')
    assert a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_crystal_fits_first_viewport(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); a.js("recordPlay(S, 'crystal', 'sprout', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="crystal:explorer"]'); a.page.click('[data-gplay="crystal"]'); a.js('scrollTo(0,0)')
    pause = '.cbar .cpause' if H < 500 else '.ghud2 [data-gact="pause"]'  # short landscape: Pause sits next to Hint
    bad = [f'{s} {box(a, s)}' for s in ['.pethead .menubtn', '.psub .backbtn', pause, '[data-gact="chint"]', '#cgrid'] if not in_view(a, s, W, H)]
    assert a.js("document.documentElement.scrollWidth") <= W + 1
    gems = boxes(a, '.ccell.gem'); assert overlaps(gems) == [] and all(b[2] - b[0] >= (34 if H < 500 else 40) for b in gems), min(b[2] - b[0] for b in gems)
    assert bad == [], f'{W}x{H}: {bad}'
