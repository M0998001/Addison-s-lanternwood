# PLAY-04, game 3: Music Party. The test reads the pattern Mochi plays and taps the visible pads.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view, boxes, overlaps
from test_release21 import play

def wait_for(a, expr, timeout=15000):  # the page's CSP forbids eval, so poll from here
    for _ in range(timeout // 100):
        if a.js(expr): return
        a.page.wait_for_timeout(100)
    raise AssertionError('timed out: ' + expr)

def wait_turn(a, timeout=15000):
    wait_for(a, "PG && PG.id === 'music' && (PG.over || !PG.listening)", timeout)

def test_music_full_song_records_and_unlock(make_app):
    a = mochi(make_app); a.js("S.coins = 0; S.tickets = 0; save(); 0")
    play(a, 'music'); assert 'How to play' in a.page.inner_text('.gover'); a.page.click('[data-gact="resume"]')
    for _ in range(10):
        wait_turn(a)
        if a.js('PG.over'): break
        for k in a.js('PG.m.rounds[PG.m.round]'): a.page.click(f'[data-mpad="{k}"]')
        a.page.wait_for_timeout(200)
    a.page.wait_for_timeout(300)
    assert 'What a song' in a.page.inner_text('.gover') and a.js("S.pet.games.music.sprout.best") == 3 and a.js("modeOpen(S, 'music', 'explorer')")
    assert a.js('S.coins') == 0 and a.errors == []

def test_music_slip_replays_pause_and_keys(make_app):
    a = mochi(make_app); a.js("recordPlay(S, 'music', 'sprout', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="music:explorer"]'); a.page.click('[data-gplay="music"]')
    assert a.page.is_disabled('[data-mpad="0"]')  # pads wait while Mochi plays
    wait_turn(a); seq = a.js('PG.m.rounds[0]'); wrong = next(k for k in a.js('PG.m.pads') if k != seq[0])
    a.page.click(f'[data-mpad="{wrong}"]'); assert a.js('PG.m.mistakes') == 1 and a.js('PG.listening') and 'Oops' in a.page.inner_text('#mmsg')
    wait_turn(a)
    for k in seq: a.page.keyboard.press(str(k + 1))  # number keys play the pads
    assert a.js('PG.m.round') == 1
    a.page.click('[data-gact="pause"]'); a.page.wait_for_timeout(2500); assert a.js('PG.paused') and a.js('PG.listening')
    a.page.click('[data-gact="resume"]'); wait_turn(a); assert a.js('PG.m.pos') == 0 and a.js('PG.m.round') == 1
    a.page.click('[data-gact="mreplay"]'); assert a.js('PG.listening')
    a.page.click('.pethead .menubtn'); a.page.wait_for_timeout(2500)
    assert a.screen() == 'home' and a.js('PG') is None and a.js("S.pet.games.music.explorer") is None and a.errors == []

def test_music_works_with_sound_off(make_app):
    a = mochi(make_app); a.js("S.settings.sfx = false; save(); 0"); play(a, 'music'); a.page.click('[data-gact="resume"]')
    assert 'Sounds are off' in a.page.inner_text('#music')
    wait_for(a, "!!document.querySelector('.mpad.lit')", 5000)  # the lights still play the tune
    assert a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_music_fits_first_viewport(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); a.js("recordPlay(S, 'music', 'sprout', {score: 1}); recordPlay(S, 'music', 'explorer', {score: 1}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gmode="music:guardian"]'); a.page.click('[data-gplay="music"]'); a.js('scrollTo(0,0)')
    bad = [f'{s} {box(a, s)}' for s in ['.pethead .menubtn', '.psub .backbtn', '[data-gact="pause"]', '#mmsg', '[data-gact="mreplay"]'] + [f'[data-mpad="{k}"]' for k in range(6)] if not in_view(a, s, W, H)]
    assert a.js("document.documentElement.scrollWidth") <= W + 1
    pads = boxes(a, '.mpad'); assert overlaps(pads) == [] and all(b[2] - b[0] >= 44 and b[3] - b[1] >= 44 for b in pads)
    assert bad == [], f'{W}x{H}: {bad}'
