# ADV-01: Mushroom Forest is a five-stop trail with a real fork; first clear rewarded once; Back to Map any time.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view
from questhelp import play_quest

def start(a):
    visit(a, 'adventures'); a.page.click('[data-adv="mushroom"]'); assert a.js('M.adv.q.id') == 'mushroom'

@pytest.mark.parametrize('side', ['left', 'right'])
def test_mushroom_forest_trail(make_app, side):
    a = mochi(make_app); a.js("S.pet.quests = []; S.owned.furniture = S.owned.furniture.filter(f => f !== 'mushlamp'); save(); 0"); xp = a.js('S.pet.xp')
    start(a); assert a.page.locator('.qnode').count() == 5
    # stage 1: a leaf hides a mushroom; a decoy is just "not that one"
    leaf = a.js("M.adv.q.s.items.findIndex(i => i.target && i.leaf)"); a.page.dispatch_event(f'[data-qtap="{leaf}"]', 'click'); assert 'hiding' in a.page.inner_text('#qmsg')
    decoy = a.js("M.adv.q.s.items.findIndex(i => !i.target && !i.leaf)"); a.page.dispatch_event(f'[data-qtap="{decoy}"]', 'click'); assert 'Not a mushroom' in a.page.inner_text('#qmsg')
    play_quest(a, side, upto='raft'); assert len(a.js('M.adv.q.got')) == 1 and a.page.locator('.qnode.done').count() == 1
    a.page.click('[data-qact="jump"]') if abs(a.js("raftX(M.adv.q.s, M.adv.q.s.t || 0) - RAFT_SPOT")) > 15 else None
    play_quest(a, side, upto='fork' if side else None)
    assert a.page.locator('[data-qpath]').count() == 2
    a.page.click(f'[data-qpath="{side}"]'); assert a.js('questStage(M.adv.q).kind') == ('trail' if side == 'left' else 'helper')
    if side == 'left':
        a.page.click('[data-qact="brush"]'); wrong = 'right' if a.js('M.adv.q.s.ways[0]') == 'left' else 'left'
        a.page.click(f'[data-qway="{wrong}"]'); assert 'no paw prints' in a.page.inner_text('#qmsg') and a.js('M.adv.q.s.at') == 0
    play_quest(a, side, upto='cave')
    b = box(a, '#qdark'); a.page.mouse.click(b['x'] + b['w'] * .05, b['y'] + b['h'] * .1); assert len(a.js('M.adv.q.s.lights')) == 1
    play_quest(a, side, upto='chest')
    clues = a.js('M.adv.q.clues'); assert ''.join(clues) in a.page.inner_text('.qmap').replace('\n', '').replace(' ', '') or all(c in a.page.inner_text('.qmap') for c in clues)
    for c in reversed(clues): a.page.click(f'[data-qsym="{c}"]')
    assert 'didn' in a.page.inner_text('#qmsg') and a.js('M.adv.stage') == 'quest'
    play_quest(a, side)
    assert a.js('M.adv.stage') == 'done' and a.js('S.pet.quests') == ['mushroom'] and 'mushlamp' in a.js('S.owned.furniture') and a.js('S.pet.xp') == xp + 30
    # a replay plays again but gives no second first-clear
    a.page.click('[data-advagain="1"]'); play_quest(a, 'right' if side == 'left' else 'left')
    assert a.js('M.adv.stage') == 'done' and a.js('S.pet.xp') == xp + 30 and a.js('S.owned.furniture').count('mushlamp') == 1 and a.errors == []

def test_old_clear_still_counts_and_back_to_map_any_time(make_app):
    a = mochi(make_app); a.js("S.pet.quests = ['mushroom']; save(); 0"); xp = a.js('S.pet.xp')
    visit(a, 'adventures'); assert 'Explored' in a.page.inner_text('[data-adv="mushroom"]')
    a.page.click('[data-adv="mushroom"]'); play_quest(a, upto='cave'); a.page.click('.psub .backbtn')
    assert a.js('M.view') == 'adventures' and a.js('S.pet.xp') == xp and a.js('QT') is None
    a.page.click('[data-adv="mushroom"]'); assert a.js('M.adv.q.i') == 0 and a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_trail_fits(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); start(a)
    for upto in ['find', 'raft', 'fork', 'cave', 'chest']:
        play_quest(a, upto=upto); a.js("window.scrollTo(0, 0)")
        sel = {'find': '.qmap', 'raft': '[data-qact="jump"]', 'fork': '[data-qpath="right"]', 'cave': '#qdark', 'chest': '[data-qsym]'}[upto]
        a.page.locator(sel).first.scroll_into_view_if_needed(); assert in_view(a, sel, W, H), upto
        assert a.js('document.documentElement.scrollWidth <= innerWidth + 1'), upto
    assert a.errors == []
