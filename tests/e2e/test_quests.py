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


LIT = "for (const k of SUBJECT_KEYS) for (let l = 1; l <= 6; l++) S.prog[k].best[l] = 9; save(); 0"  # 36 lanterns
@pytest.mark.parametrize('qid,side,kinds,reward', [
    ('caverns', 'left', 'pattern,beam,echo,door,chest', "S.pet.relics.includes('gem')"),
    ('caverns', 'right', 'pattern,beam,sort,door,chest', "S.pet.relics.includes('gem')"),
    ('falls', 'left', 'stones,bridge,mix,mist,chest', "S.owned.colors.includes('aqua')"),
    ('falls', 'right', 'stones,bridge,colorhunt,mist,chest', "S.owned.colors.includes('aqua')"),
    ('meadow', 'left', 'flutter,match,flowerbed,album,chest', "S.owned.acc.includes('petalaura')"),
    ('meadow', 'right', 'flutter,match,shadow,album,chest', "S.owned.acc.includes('petalaura')"),
    ('lake', 'left', 'fishing,lily,reflect,discover,chest', "S.owned.acc.includes('lilycap')"),
    ('lake', 'right', 'fishing,lily,boat,discover,chest', "S.owned.acc.includes('lilycap')")])
def test_caverns_and_falls_trails(make_app, qid, side, kinds, reward):
    a = mochi(make_app); a.js(LIT); xp = a.js('S.pet.xp')
    visit(a, 'adventures'); a.page.click(f'[data-adv="{qid}"]'); assert a.page.locator('.qnode').count() == 5
    seen = []
    for _ in range(300):
        if a.js("M.adv.stage") != 'quest': break
        k = a.js('questStage(M.adv.q).kind')
        if k != 'fork' and (not seen or seen[-1] != k): seen.append(k)
        play_quest(a, side, steps=1)
    play_quest(a, side)
    assert ','.join(x for x in seen if x != 'fork') == kinds
    gain = a.js('S.pet.xp') - xp; assert a.js('M.adv.stage') == 'done' and a.js(reward) and gain > 0
    a.page.click('[data-advagain="1"]'); play_quest(a, side)
    assert a.js('S.pet.xp') - xp == gain and a.errors == []

def test_mistakes_are_gentle(make_app):
    a = mochi(make_app); a.js(LIT); visit(a, 'adventures'); a.page.click('[data-adv="falls"]')
    wrong = a.js("M.adv.q.s.rows[0].findIndex(c => c !== 'red')"); a.page.click(f'[data-qstone="{wrong}"]')
    assert 'Remember the rainbow' in a.page.inner_text('#qmsg') and a.js('M.adv.q.s.at') == 0
    play_quest(a, upto='bridge'); gap = a.js('M.adv.q.s.gaps[0]')
    other = a.js(f"M.adv.q.s.planks.findIndex(p => p.n !== {gap})"); a.page.click(f'[data-qplank="{other}"]')
    assert ('Too short' in a.page.inner_text('#qmsg') or 'Too long' in a.page.inner_text('#qmsg')) and a.js('M.adv.q.s.at') == 0
    play_quest(a, 'left', upto='mist'); a.page.click('[data-qfog="0"]'); a.page.click('[data-qfog="1"]')
    bad = a.js("M.adv.q.s.opts.findIndex(o => o !== M.adv.q.s.pic)"); a.page.click(f'[data-qguess="{bad}"]')
    assert 'Not quite' in a.page.inner_text('#qmsg') and a.js('M.adv.stage') == 'quest' and a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_new_trails_fit(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); a.js(LIT)
    for qid, side, stops in [('caverns', 'left', {'pattern': '[data-qpick]', 'beam': '[data-qmirror]', 'echo': '[data-qecho="3"]', 'door': '[data-qdoor="2"]'}),
                             ('caverns', 'right', {'sort': '[data-qsort="0"]'}),
                             ('falls', 'left', {'stones': '[data-qstone="2"]', 'bridge': '[data-qplank="4"]', 'mix': '[data-qpaint="blue"]', 'mist': '[data-qfog="5"]'}),
                             ('falls', 'right', {'colorhunt': '[data-qhunt="5"]'}),
                             ('meadow', 'left', {'match': '[data-qcard="7"]', 'flowerbed': '[data-qflower]', 'album': '[data-qpage]'}),
                             ('meadow', 'right', {'shadow': '[data-qshs]'}),
                             ('lake', 'left', {'fishing': '[data-qdepth="2"]', 'lily': '[data-qlily]', 'reflect': '[data-qrefl]', 'discover': '[data-qfind]'}),
                             ('lake', 'right', {'boat': '[data-qact="right"]'})]:
        visit(a, 'adventures'); a.page.click(f'[data-adv="{qid}"]')
        for k, sel in stops.items():
            play_quest(a, side, upto=k); a.js("window.scrollTo(0, 0)")
            a.page.locator(sel).first.scroll_into_view_if_needed(); assert in_view(a, sel, W, H), (qid, k)
            assert a.js('document.documentElement.scrollWidth <= innerWidth + 1'), (qid, k)
            for b in a.js(f"[...document.querySelectorAll('{sel.split('=')[0]}]')].map(e => {{ const r = e.getBoundingClientRect(); return [r.width, r.height]; }})" if '=' in sel else "[]"):
                assert b[0] >= 40 and b[1] >= 40, (qid, k, b)
        a.page.click('.psub .backbtn')
    assert a.errors == []


def test_meadow_and_lake_are_gentle(make_app):
    a = mochi(make_app); a.js(LIT); visit(a, 'adventures'); a.page.click('[data-adv="meadow"]')
    i = a.js("M.adv.q.s.bf.findIndex(b => !flutterPos(b, M.adv.q.s.t || 0).resting)")
    if i >= 0: a.page.dispatch_event(f'[data-qbf="{i}"]', 'click'); assert 'Too fast' in a.page.inner_text('#qmsg') or a.js('M.adv.q.s.got') == 1
    play_quest(a, upto='match'); c = a.js("M.adv.q.s.cards.map(x => x.e)"); j = next(k for k in range(1, 8) if c[k] != c[0])
    a.page.click('[data-qcard="0"]'); a.page.click(f'[data-qcard="{j}"]'); a.page.wait_for_timeout(1100); assert a.js("M.adv.q.s.cards.filter(x => x.open).length") == 0
    play_quest(a, 'right', upto='shadow'); ks = a.js('M.adv.q.s.kinds'); a.page.click(f'[data-qshb="{ks[0]}"]'); a.page.click(f'[data-qshs="{ks[1]}"]')
    assert 'different shape' in a.page.inner_text('#qmsg') and a.js('M.adv.q.s.done') == []
    a.page.click('.psub .backbtn'); a.page.click('[data-adv="lake"]'); a.page.click('[data-qdepth="0"]'); a.page.click('[data-qact="reel"]') if not a.js("fishNibble(M.adv.q.s, M.adv.q.s.t)") else None
    assert a.js('M.adv.q.s.cast') and a.js('M.adv.q.s.got') == 0
    play_quest(a, upto='lily'); wrong = a.js("M.adv.q.s.pads.findIndex(p => p.n === 3)"); a.page.click(f'[data-qlily="{wrong}"]'); assert 'Look for 1' in a.page.inner_text('#qmsg')
    play_quest(a, 'left', upto='discover'); a.page.click('[data-qfind="0"]'); assert a.js('M.adv.q.s.things[0].fact') in a.page.inner_text('#qmsg')
    assert a.errors == []
