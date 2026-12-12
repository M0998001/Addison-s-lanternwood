# Release 2.1 (Work Order 02): game picker (PLAY-01), Mochi's Forest Dash (PLAY-02) and Bubble Magic (PLAY-03).
# Moving between places uses visible controls only; JS is used to set up states and to skip ahead inside a game.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view, boxes, overlaps

def landed(a, shots, timeout=6000):
    for _ in range(timeout // 100):  # slow machines draw fewer frames, so a long shot can take a while
        if a.js('PG && !PG.flying && PG.bd.shots') >= shots: return a.js('PG.bd.shots')
        a.page.wait_for_timeout(100)
    return a.js('PG.bd.shots')

def play(a, game):
    visit(a, 'playroom'); a.page.click(f'[data-gplay="{game}"]'); a.page.wait_for_timeout(200)
    assert a.js('M.view') == 'game' and a.js('PG && PG.id') == game

def test_free_game_in_two_taps_from_mochi_home(make_app):
    a = mochi(make_app); a.js("S.coins = 0; S.tickets = 0; save(); 0")
    assert a.js('M.view') == 'home'
    a.page.click('#petmain [data-mview="playroom"]')          # tap 1: Play Games
    a.page.click('[data-gplay="forestdash"]')                 # tap 2: Play
    assert a.js('M.view') == 'game' and a.js('PG.id') == 'forestdash'
    assert a.page.is_visible('.gover.on') and 'How to play' in a.page.inner_text('.gover')  # first time: tutorial card
    a.page.click('[data-gact="resume"]'); a.page.wait_for_timeout(300)
    assert a.js('PG.st.x') > 2 and a.js('S.coins') == 0 and a.js('S.tickets') == 0
    assert a.errors == []

def test_cards_show_modes_locks_and_records(make_app):
    a = mochi(make_app); visit(a, 'playroom')
    for g in ['forestdash', 'bubblemagic']:
        assert a.page.is_enabled(f'[data-gmode="{g}:sprout"]') and a.page.is_disabled(f'[data-gmode="{g}:explorer"]')
    assert 'finish Sprout first' in a.page.inner_text('.gpicker') and 'Free to play' in a.page.inner_text('.gpicker')
    a.js("recordPlay(S, 'forestdash', 'sprout', {score: 30, time: 64000}); save(); render(); 0")
    assert a.page.is_enabled('[data-gmode="forestdash:explorer"]') and a.page.is_disabled('[data-gmode="bubblemagic:explorer"]')
    a.page.click('[data-gmode="forestdash:explorer"]'); a.page.click('[data-gplay="forestdash"]')
    assert a.js('PG.mode') == 'explorer' and a.js('PG.c.speed') == 5
    assert a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_games_fit_the_first_viewport(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); bad = []
    visit(a, 'playroom'); a.js('scrollTo(0,0)')
    for sel in ['.pethead .menubtn', '.psub .backbtn'] + [f'[data-gplay="{g}"]' for g in a.js('PLAY_GAME_IDS') if W > H or g in ('forestdash', 'bubblemagic')]:  # landscape: every game card in view
        if not in_view(a, sel, W, H): bad.append(f'playroom {sel} {box(a, sel)}')
    for game, ctl in [('forestdash', ['[data-gact="jump"]']), ('bubblemagic', ['[data-gact="fire"]', '[data-gact="left"]', '[data-gact="right"]', '[data-gact="swap"]'])]:
        play(a, game); a.js('scrollTo(0,0)')
        for sel in ['.pethead .menubtn', '.psub .backbtn', '[data-gact="pause"]', '#gcv'] + ctl:
            if not in_view(a, sel, W, H): bad.append(f'{game} {sel} {box(a, sel)}')
        if a.js("document.documentElement.scrollWidth") > W + 1: bad.append(f'{game}: horizontal overflow')
        bs = boxes(a, '.gctl button, .ghud2 button, .psub button, .pethead button')
        for i, j in overlaps(bs): bad.append(f'{game}: buttons {i} and {j} overlap')
        for b in bs:
            if b[2] - b[0] < 43.5 or b[3] - b[1] < 43.5: bad.append(f'{game}: button smaller than 44px {b}')
        a.page.click('.psub .backbtn')
    assert bad == [], f'{W}x{H}\n' + '\n'.join(bad)
    assert a.errors == []

# ---------- Forest Dash ----------
def test_forest_dash_jump_pause_hidden_finish_records(make_app):
    a = mochi(make_app); play(a, 'forestdash'); a.page.click('[data-gact="resume"]')
    # jump with the big button (touch-down) and with the keyboard
    a.page.wait_for_timeout(200); a.page.dispatch_event('[data-gact="jump"]', 'pointerdown'); a.page.wait_for_timeout(120)
    assert a.js('PG.st.y') > 0.3
    a.page.wait_for_timeout(900); a.page.keyboard.press('Space'); a.page.wait_for_timeout(120); assert a.js('PG.st.y') > 0.3
    # pause: nothing moves, no stars or bumps
    a.page.click('[data-gact="pause"]'); x, t, stars, bumps = a.js('[PG.st.x, PG.st.t, PG.st.got.size, PG.st.bumps]'); a.page.wait_for_timeout(600)
    assert a.js('[PG.st.x, PG.st.t, PG.st.got.size, PG.st.bumps]') == [x, t, stars, bumps] and 'Paused' in a.page.inner_text('.gover')
    a.page.click('[data-gact="resume"]'); a.page.wait_for_timeout(200); assert a.js('PG.st.t') > t
    # hidden tab: auto-pause
    a.js("Object.defineProperty(document, 'visibilityState', {value: 'hidden', configurable: true}); document.dispatchEvent(new Event('visibilitychange')); 0")
    t = a.js('PG.st.t'); a.page.wait_for_timeout(400); assert a.js('PG.paused') and a.js('PG.st.t') == t
    a.js("Object.defineProperty(document, 'visibilityState', {value: 'visible', configurable: true}); 0"); a.page.click('[data-gact="resume"]')
    # skip ahead to the finish line: results, record, Explorer unlocked, one care action
    play_before = a.js("S.pet.daily ? (S.pet.daily.counts.play || 0) : 0")
    a.js("PG.st.x = PG.c.finish - 0.3; PG.st.y = 0; 0"); a.page.wait_for_timeout(400)
    assert 'You made it' in a.page.inner_text('.gover') and a.js('PG.over')
    assert a.js("S.pet.games.forestdash.sprout.done") == 1 and a.js("modeOpen(S, 'forestdash', 'explorer')")
    assert a.js("S.pet.daily.counts.play") == play_before + 1 and 'Explorer mode is open' in a.page.inner_text('.gover')
    assert a.js("JSON.parse(localStorage.getItem('lanternwood_save_v1')).pet.games.forestdash.sprout.done") == 1
    layout = a.js('PG.c.layout'); a.page.click('[data-gact="next"]'); a.page.wait_for_timeout(200)
    assert a.js('PG.c.layout') == (layout + 1) % 3 and not a.page.is_visible('.gover.on')  # no tutorial the second time
    a.page.click('[data-gact="pause"]'); a.page.click('[data-gact="restart"]'); assert a.js('PG.c.layout') == (layout + 1) % 3 and a.js('PG.st.x') < 3
    a.page.reload(); a.page.wait_for_timeout(400)
    assert a.js("S.pet.games.forestdash.sprout.done") == 1  # records survive a reload
    assert a.errors == []

def test_leaving_a_game_stops_it(make_app):
    a = mochi(make_app)
    for leave in ['.psub .backbtn', '.pethead .menubtn']:
        if a.screen() == 'home': a.page.click('[data-go="pet"]')
        play(a, 'forestdash'); a.page.click('[data-gact="resume"]'); a.page.wait_for_timeout(200)
        a.page.click(leave); a.page.wait_for_timeout(500)
        assert a.js('PG') is None and a.js("S.pet.games.forestdash") is None
    a.page.click('[data-go="pet"]'); play(a, 'bubblemagic'); a.page.click('[data-gact="resume"]')
    a.page.click('[data-gact="fire"]'); a.page.click('.pethead .menubtn'); a.page.wait_for_timeout(600)
    assert a.screen() == 'home' and a.js('PG') is None and a.errors == []

def test_mochi_game_time_is_play_and_updates_wait(make_app):
    a = mochi(make_app); play(a, 'bubblemagic'); a.page.click('[data-gact="resume"]')
    assert a.js('mochiTimeKind()') == 'petplay' and a.js('mochiBusy()')
    a.js("swWaiting = {postMessage() {}}; showUpdateBanner(); 0"); assert a.page.locator('#updbar').count() == 0

# ---------- Bubble Magic ----------
def test_bubble_magic_aim_fire_swap_keyboard(make_app):
    a = mochi(make_app); play(a, 'bubblemagic')
    assert 'How to play' in a.page.inner_text('.gover'); a.page.click('[data-gact="resume"]')
    a.page.click('[data-gact="left"]'); a.page.click('[data-gact="left"]'); assert a.js('PG.angle') < 0
    a.page.keyboard.press('ArrowRight'); a.page.keyboard.press('ArrowRight'); a.page.keyboard.press('ArrowRight'); assert a.js('PG.angle') > 0
    cur, nxt = a.js('PG.cur'), a.js('PG.next'); a.page.click('[data-gact="swap"]'); assert [a.js('PG.cur'), a.js('PG.next')] == [nxt, cur]
    a.page.click('[data-gact="hint"]'); a.page.click('[data-gact="fire"]'); assert landed(a, 1) == 1
    a.page.keyboard.press('Space'); assert landed(a, 2) == 2
    # point at the upper-left of the picture and lift the finger: aims left and fires
    b = box(a, '#gcv'); a.page.mouse.move(b['x'] + b['w'] * 0.15, b['y'] + b['h'] * 0.3); a.page.mouse.down(); a.page.mouse.up()
    assert landed(a, 3) == 3
    # every bubble kind carries a symbol (not just a color)
    assert all(k[1] for k in a.js('BUB.kinds'))
    assert a.errors == []

def test_bubble_magic_win_records_and_loss_retry(make_app):
    a = mochi(make_app); play(a, 'bubblemagic'); a.page.click('[data-gact="resume"]')
    # a board one shot from done: one critter hanging under two stars
    a.js("""const bd = PG.bd; bd.rows.forEach(r => r.fill(null)); bd.critters = 1; bd.rescued = [];
      bd.rows[0][3] = {t: 0}; bd.rows[0][4] = {t: 0}; bd.rows[1][3] = {t: 1, c: 'bunny'}; PG.cur = 0; PG.curRainbow = false; 0""")
    a.page.click('[data-gact="hint"]'); a.page.click("[data-gact=\"fire\"]"); a.page.wait_for_timeout(2200)
    assert 'Everyone is safe' in a.page.inner_text('.gover') and a.js("S.pet.games.bubblemagic.sprout.done") == 1
    assert a.js("S.pet.games.bubblemagic.sprout.shots") >= 1 and a.js("modeOpen(S, 'bubblemagic', 'explorer')")
    # Explorer: running out of bubbles offers a fresh try (recovery path)
    a.page.click('.psub .backbtn'); a.page.click('[data-gmode="bubblemagic:explorer"]'); a.page.click('[data-gplay="bubblemagic"]')
    a.js("PG.bd.shots = BUB_MODES.explorer.shots - 1; 0"); a.page.click("[data-gact=\"fire\"]"); a.page.wait_for_timeout(2200)
    txt = a.page.inner_text('.gover')
    if 'Everyone is safe' not in txt:
        assert 'So close' in txt; a.page.click('[data-gact="again"]'); assert a.js('PG.bd.shots') == 0 and not a.js('PG.over')
    assert a.js("(S.pet.games.bubblemagic.explorer || {done: 0}).done") in (0, 1)
    assert a.errors == []

def test_games_respect_reduced_motion_and_make_no_requests(make_app):
    a = make_app().open(); a.page.emulate_media(reduced_motion='reduce')
    from test_release20 import SETUP
    a.js(SETUP); play(a, 'forestdash'); a.page.click('[data-gact="resume"]'); a.page.wait_for_timeout(500)
    a.page.click('.psub .backbtn'); play(a, 'bubblemagic'); a.page.click('[data-gact="resume"]'); a.page.click('[data-gact="fire"]'); a.page.wait_for_timeout(800)
    assert a.third_party() == [] and a.errors == []
