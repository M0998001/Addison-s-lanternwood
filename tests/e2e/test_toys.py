# PLAY-05: every owned toy plays differently, through visible controls; finishing is one 'play' care action.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view

ALL = "S.owned.toys = MOCHI_TOYS.map(t => t.id); save(); 0"

def wait_for(a, expr, timeout=20000):  # the page's CSP forbids eval, so poll from here
    for _ in range(timeout // 50):
        if a.js(expr): return
        a.page.wait_for_timeout(50)
    raise AssertionError('timed out: ' + expr)

def start(a, toy):
    visit(a, 'playroom'); a.page.click('[data-care="play"]'); a.page.click(f'[data-picktoy="{toy}"]')
    assert a.js('M.act.toy') == toy

def finished(a, before):
    wait_for(a, 'M.act === null')
    assert a.js('S.pet.daily.counts.play') == before + 1, 'counted once as playtime'

def plays(a): return a.js('(S.pet.daily && S.pet.daily.counts.play) || 0')

def tap_scene(a, x, y):  # x, y in percent of the toy layer
    b = box(a, '#toyfx'); a.page.mouse.click(b['x'] + b['w'] * x / 100, b['y'] + b['h'] * y / 100)

def test_free_pinecone_moves_and_is_caught(make_app):
    a = mochi(make_app); a.js("S.coins = 0; S.tickets = 0; S.owned.toys = ['pinecone']; save(); 0"); n = plays(a)
    start(a, 'pinecone'); assert a.js('S.owned.toys') == ['pinecone']
    p0 = box(a, '[data-ttap="0"]'); a.page.wait_for_timeout(600); p1 = box(a, '[data-ttap="0"]')
    assert abs(p0['x'] - p1['x']) + abs(p0['y'] - p1['y']) > 3, 'pinecones move'
    for k in range(5): a.page.dispatch_event(f'[data-ttap="{k}"]', 'click')
    assert 'every pinecone' in a.page.inner_text('#toymsg'); finished(a, n)
    assert a.js('S.coins') == 0 and a.js('TP') is None and a.errors == []

def test_ball_bounces_past_clouds(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'ball')
    for lv in range(3):
        if lv: # straight at the hoop hits the cloud
            h = a.js(f'BALL_LEVELS[{lv}].hoop'); tap_scene(a, h['x'], h['y']); wait_for(a, '!M.act.flying')
            assert 'cloud' in a.page.inner_text('#toymsg') and a.js('M.act.s.level') == lv
        aim = a.js(f"(() => {{ for (let x = 0; x <= 100; x++) for (const y of [5, 15, 30, 50]) if (ballPath({lv}, {{x, y}}).end === 'hoop') return {{x, y}}; }})()")
        tap_scene(a, aim['x'], aim['y'])
        if lv < 2: wait_for(a, f'M.act.s.level === {lv + 1} && !M.act.flying')
    finished(a, n); assert a.errors == []

def test_ball_aim_buttons_work_without_dragging(make_app):
    a = mochi(make_app); a.js(ALL); start(a, 'ball')
    x0 = a.js('M.act.s.aim.x'); a.page.click('[data-tact="aimL"]'); assert a.js('M.act.s.aim.x') == x0 - 8
    a.page.click('[data-tact="aimR"]'); a.page.click('[data-tact="throw"]')  # straight up: level 1's hoop
    wait_for(a, 'M.act.s.level === 1 && !M.act.flying'); assert a.errors == []

def test_wand_bubbles_split_then_pop(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'wand')
    a.page.dispatch_event('[data-ttap="0"]', 'click'); assert a.js('M.act.s.items.length') == 6 and 'Split' in a.page.inner_text('#toymsg')
    for _ in range(20):
        ks = a.js("M.act ? M.act.s.items.map((b, k) => b.done ? -1 : k).filter(k => k >= 0) : []")
        if not ks: break
        a.page.dispatch_event(f'[data-ttap="{ks[0]}"]', 'click')
    finished(a, n); assert a.errors == []

def test_tea_party_serves_what_each_friend_wants(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'teddy')
    want = a.js('M.act.s.wants[0][0]'); other = a.js(f"TEA_TREATS.map(t => t[0]).find(t => !M.act.s.wants[0].includes(t))")
    a.page.click('[data-tguest="0"]'); assert 'Teddy would like' in a.page.inner_text('#toymsg')
    a.page.click(f'[data-ttreat="{other}"]'); a.page.click('[data-tguest="0"]'); assert 'Not that one' in a.page.inner_text('#toymsg') and not a.js('M.act.s.served[0]')
    for r in range(2):
        for g in range(3):
            a.page.click(f'[data-ttreat="{a.js(f"M.act.s.wants[{r}][{g}]")}"]'); a.page.click(f'[data-tguest="{g}"]')
    finished(a, n); assert a.errors == []

def test_puzzle_tiles_turn_into_the_picture(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'puzzle')
    r0 = a.js('M.act.s.list[0].rot.slice()'); i = next(k for k, r in enumerate(r0) if r)
    a.page.click(f'[data-ttile="{i}"]'); assert a.js(f'M.act.s.list[0].rot[{i}]') == (r0[i] + 1) % 4
    assert f'rotate({((r0[i] + 1) % 4) * 90}deg)' in a.js(f"document.querySelector('[data-ttile=\"{i}\"]').style.transform")
    for _ in range(40):
        if not a.js('M.act && !M.act.fin'): break
        p = a.js('M.act.s.list[M.act.s.ix].rot'); a.page.click(f'[data-ttile="{next(k for k, r in enumerate(p) if r)}"]')
    finished(a, n); assert a.errors == []

def test_kite_steers_to_stars(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'kite')
    a.page.click('[data-tact="up"]'); assert a.js('M.act.s.goal') == 34
    for _ in range(600):  # tap the sky at the height of the next star
        if not a.js('M.act && !M.act.fin'): break
        y = a.js("(() => { const s = M.act.s, n = s.objs.filter(o => !o.done && o.kind === 'star' && kiteObjX(o, s.t) > KITE.x - 3).sort((p, q) => p.at - q.at)[0]; return n ? n.y : null; })()")
        if y is not None and abs(a.js('M.act.s.goal') - y) > 2: tap_scene(a, 50, y)
        a.page.wait_for_timeout(80)
    finished(a, n); assert a.errors == []

def test_drum_copy_the_beat(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'drum')
    a.page.click('[data-tact="playbeat"]'); wait_for(a, '!M.act.busy')  # all quiet: not Mochi's beat
    assert a.js('M.act.s.round') == 0 and a.page.locator('.dcell.wrong').count() > 0
    for r in range(3):
        beat = a.js('M.act.s.beats[M.act.s.round]')
        for i, v in enumerate(beat):
            while a.js(f'M.act.s.mine[{i}]') != v: a.page.click(f'[data-tdrum="{i}"]')
        a.page.click('[data-tact="playbeat"]')
        if r < 2: wait_for(a, f'M.act.s.round === {r + 1} && !M.act.busy')
    finished(a, n); assert a.errors == []

SOLVE = [{'1,1': 'h', '3,1': 'h'}, {'1,0': 'sw', '1,2': 'ne'}, {'1,2': 'nw', '1,0': 'se', '3,0': 'h'}]
def test_train_track_must_join_up(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'train')
    a.page.click('[data-tact="go"]'); wait_for(a, '!M.act.moving')
    assert a.js('M.act.stop') == '1,1' and a.page.locator('.tcell.stop').count() == 1 and a.js('M.act.s.level') == 0
    for lv, sol in enumerate(SOLVE):
        for k, p in sol.items():
            while a.js(f"M.act.s.grid['{k}'].p") != p: a.page.click(f'[data-ttrack="{k}"]')
        a.page.click('[data-tact="go"]')
        if lv < 2: wait_for(a, f'M.act.s.level === {lv + 1} && !M.act.moving')
    finished(a, n); assert a.errors == []

def test_carousel_grab_the_ring(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a); start(a, 'carousel')
    a.page.click('[data-tact="grab"]'); assert a.js('M.act.s.rings') == 0 and any(w in a.page.inner_text('#toymsg') for w in ('Too soon', 'missed'))
    for _ in range(800):
        if not a.js('M.act && !M.act.fin'): break
        if abs(a.js('carouselOff(M.act.s)')) < 10: a.page.click('[data-tact="grab"]')
        a.page.wait_for_timeout(15)
    finished(a, n); assert a.errors == []

def test_toys_are_kept_never_recharged_and_xp_once_a_day(make_app):
    a = mochi(make_app); a.js("S.owned.toys = ['pinecone', 'drum']; S.coins = 7; save(); 0")
    xp0 = a.js('S.pet.xp'); start(a, 'pinecone')
    for k in range(5): a.page.dispatch_event(f'[data-ttap="{k}"]', 'click')
    wait_for(a, 'M.act === null'); xp1 = a.js('S.pet.xp'); assert xp1 > xp0
    a.page.wait_for_timeout(1600); start(a, 'pinecone')
    for k in range(5): a.page.dispatch_event(f'[data-ttap="{k}"]', 'click')
    wait_for(a, 'M.act === null'); assert a.js('S.pet.xp') == xp1, 'play XP only once a day'
    assert a.js('S.coins') == 7 and a.js('S.owned.toys') == ['pinecone', 'drum']
    # only owned toys show, and a toy not owned cannot be started
    a.page.wait_for_timeout(1600); visit(a, 'playroom'); a.page.click('[data-care="play"]')
    assert a.page.locator('[data-picktoy]').count() == 2 and 'Drum beats' in a.page.inner_text('[data-picktoy="drum"]')
    a.js("startToy('kite'); 0"); assert a.js('M.act.toy') is None
    # the boutique says what each toy does
    a.js("S.owned.toys = ['pinecone']; save(); 0"); a.page.click('[data-act=cancelcare]'); a.page.click('.psub .backbtn'); a.page.click('[data-mview="boutique"]'); a.page.click('[data-btab="toys"]')
    a.page.click('[data-bitem="toy:kite"]'); assert 'steer' in a.page.inner_text('.trypanel'); a.page.click('[data-buy="toy:kite"]'); assert 'Kite flying' in a.page.inner_text('.modal') and 'steer' in a.page.inner_text('.modal')
    assert a.errors == []

def test_leaving_mid_toy_stops_everything(make_app):
    a = mochi(make_app); a.js(ALL); n = plays(a)
    start(a, 'kite'); a.page.wait_for_timeout(300); assert a.js('TP && TP.act === M.act')
    a.page.click('[data-act=cancelcare]'); a.page.wait_for_timeout(200); assert a.js('TP') is None and a.js('M.act') is None
    start(a, 'drum'); a.page.click('[data-tdrum="0"]'); a.page.click('[data-tact="playbeat"]'); a.page.click('.pethead .menubtn'); a.page.wait_for_timeout(2500)
    assert a.screen() == 'home' and plays(a) == n and a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_toys_fit_every_screen(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); a.js(ALL)
    for toy in ['pinecone', 'ball', 'wand', 'kite', 'carousel', 'teddy', 'puzzle', 'drum', 'train']:
        start(a, toy); a.page.wait_for_timeout(100)
        assert a.js('document.documentElement.scrollWidth <= innerWidth + 1'), toy
        assert in_view(a, '.toy-' + toy + ' .acthead', W, H), toy
        if toy in ('pinecone', 'ball', 'wand', 'kite', 'carousel'): assert in_view(a, '#toyfx', W, H), toy  # the whole play area
        first = {'ball': '[data-tact="throw"]', 'kite': '[data-tact="up"]', 'carousel': '[data-tact="grab"]', 'teddy': '[data-tguest="0"]', 'puzzle': '[data-ttile="3"]', 'drum': '[data-tact="playbeat"]', 'train': '[data-tact="go"]'}.get(toy)
        if first:
            a.page.locator(first).scroll_into_view_if_needed(); assert in_view(a, first, W, H), toy
            b = box(a, first); assert b['h'] >= 40 and b['w'] >= 40, toy
        a.page.click('[data-act=cancelcare]')
    assert a.errors == []
