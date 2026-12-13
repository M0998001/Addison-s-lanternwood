# CARE-01: activities move the meters a little, and the change is shown right after.
from test_release20 import mochi, visit
from test_mochi import _solve

def test_adventure_moves_meters_and_shows_it(make_app):
    a = mochi(make_app); a.js("Object.assign(S.pet.care, {fullness: 80, playfulness: 60, cleanliness: 80, energy: 90}); save(); 0")
    for k in range(2):  # the first clear and a replay both count
        visit(a, 'adventures') if k == 0 else a.page.click('[data-advagain="1"]')
        if k == 0: a.page.click('[data-adv="mushroom"]')
        _solve(a); a.page.wait_for_timeout(200)
        chips = a.page.inner_text('.carechips')
        assert 'Tummy −10' in chips and 'Play +15' in chips and 'Sparkle −10' in chips and 'Energy −15' in chips
        assert 'might like' in a.page.inner_text('.caretip')
    assert a.js('S.pet.care') == {'fullness': 60, 'playfulness': 90, 'cleanliness': 60, 'energy': 60}
    assert a.js("JSON.parse(localStorage.getItem('lanternwood_save_v1')).pet.care.energy") == 60
    # a nap brings energy back, and the change shows
    a.page.click('[data-mview="adventures"]'); a.page.click('.psub .backbtn'); visit(a, 'bedroom'); a.page.click('[data-care="rest"]')
    assert 'Energy +25' in a.page.inner_text('.carechips') and a.js('S.pet.care.energy') == 85
    assert a.errors == []

def test_low_meters_never_block_anything(make_app):
    a = mochi(make_app); a.js("Object.assign(S.pet.care, {fullness: 40, playfulness: 40, cleanliness: 40, energy: 40}); save(); 0")
    visit(a, 'adventures'); a.page.click('[data-adv="mushroom"]'); _solve(a); a.page.wait_for_timeout(200)
    assert a.js('M.adv.stage') == 'done' and min(a.js('Object.values(S.pet.care)')) == 40
    assert a.page.inner_text('.carechips').strip() == '🎈 Play +15'  # at the floor, only Play moves
    a.page.click('[data-advagain="1"]'); assert a.js('M.adv.stage') != 'done'  # play again right away
    assert a.errors == []

def test_game_results_show_the_meter_change(make_app):
    a = mochi(make_app); a.js("Object.assign(S.pet.care, {playfulness: 60, energy: 90}); save(); 0")
    visit(a, 'playroom'); a.page.click('[data-gplay="music"]'); a.page.click('[data-gact="resume"]')
    a.js("gameDone('music', 'sprout', {score: 3}); showResults('<h3>done</h3>', null, ''); 0")
    assert 'Play +20' in a.page.inner_text('.gover') and 'Energy −5' in a.page.inner_text('.gover') and a.errors == []

# ---------- CARE-02: personality ----------
def test_reaction_shows_and_tap_skips_it(make_app):
    a = mochi(make_app); a.js("window.__said = []; speak = t => window.__said.push(t); 0")
    visit(a, 'kitchen'); a.page.click('[data-act=dofeed]') if not a.page.is_disabled('[data-act=dofeed]') else (a.page.click('[data-pickfood="basic"]'), a.page.click('[data-act=dofeed]'))
    assert a.js('M.react') == 'chew' and a.page.locator('#petsvg .mfig.react-chew').count() == 1
    assert any(l in a.js('window.__said') for l in a.js('MOCHI_REACT.feed.say'))
    a.page.click('#petsvg', force=True); assert a.js('M.react') is None and a.js('M.busy') is False  # skipped
    a.page.click('#petsvg', force=True); assert a.js('M.react') == 'wiggle'  # and the next tap is a normal cuddle
    a.page.click('.psub .backbtn'); assert a.js('M.view') == 'home'  # never blocks moving on
    assert a.errors == []

def test_idle_moves_and_blinks_stop_in_calm_mode(make_app):
    a = mochi(make_app, clock=True); visit(a, 'bedroom')
    seen = set()
    for _ in range(12):
        a.page.clock.run_for(1000); c = a.js("document.querySelector('#petsvg .mfig').className")
        seen |= {w for w in c.split() if w.startswith('idle-')}
    assert seen, 'Mochi does something now and then'
    assert a.js("getComputedStyle(document.querySelector('#petsvg .mochi-eyes')).animationName") == 'mblink'
    a.js("S.settings.calm = true; applyCalm(); save(); 0"); visit(a, 'kitchen'); visit(a, 'bedroom')
    for _ in range(14):
        a.page.clock.run_for(1000); assert 'idle-' not in a.js("document.querySelector('#petsvg .mfig').className")
    assert a.js("getComputedStyle(document.querySelector('#petsvg .mochi-eyes')).animationName") == 'none'
    assert a.errors == []

def test_mochi_can_be_quiet_and_cheers_after_lessons(make_app):
    a = mochi(make_app); a.js("window.__said = []; speak = t => window.__said.push(t); 0")
    a.js("S.settings.mochiVoice = false; save(); 0"); visit(a, 'bedroom'); a.page.click('#petsvg', force=True)
    assert a.js('window.__said') == [] and a.page.inner_text('#petsay') != ''  # words still show
    a.page.click('.pethead .menubtn'); a.js("M.learned = true; S.settings.mochiVoice = true; save(); 0"); a.page.click('[data-go="pet"]'); a.page.wait_for_timeout(500)
    assert a.js('M.react') == 'cheer' and any(l in a.page.inner_text('#petsay') for l in a.js('MOCHI_REACT.learn.say'))
    a.page.wait_for_timeout(2400); assert a.js('M.react') is None and a.js('M.learned') is False
    assert a.errors == []

def test_mochi_voice_setting_is_kept(make_app):
    a = mochi(make_app); a.js("S.settings.mochiVoice = false; save(); 0")
    assert a.js("loadFromRaw(localStorage.getItem('lanternwood_save_v1')).state.settings.mochiVoice") is False
    assert a.js("freshState().settings.mochiVoice") is True and a.errors == []

def test_a_real_lesson_makes_mochi_cheer_on_the_next_visit(make_app):
    a = mochi(make_app); a.page.click('.pethead .menubtn'); a.lesson('math', 1)
    assert a.js('M.learned') is True
    a.js("go('home')"); a.page.click('[data-go="pet"]'); a.page.wait_for_timeout(500)
    assert a.js('M.react') == 'cheer' and a.errors == []
