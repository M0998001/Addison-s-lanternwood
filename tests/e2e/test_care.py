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
