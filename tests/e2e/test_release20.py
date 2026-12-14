# Release 2.0 (Work Order 02): Mochi navigation, layout, lifecycle, photo safety, game limits and update guard.
# Every move between places uses the visible controls a child would tap. go() is used only to set up a test.
import os, pathlib, pytest

SIZES = [(390, 844), (844, 390), (768, 1024), (1024, 768), (1366, 1024)]
SHOTS = os.environ.get('LW_SHOTS')  # set to a folder to keep the layout screenshots as evidence

SETUP = """S.pet.seenForm = 4; S.pet.xp = 1500; S.coins = 300; S.owned.toys = ['pinecone', 'yarn'];
  S.owned.furniture = ['plant']; S.inv.food = {cupcake: 2, apple: 3}; for (const k of SUBJECT_KEYS) for (let l = 1; l <= 6; l++) S.prog[k].best[l] = 9;
  save(); go('pet')"""

def mochi(make_app, **kw):
    a = make_app(**kw).open(); a.js(SETUP); a.page.wait_for_timeout(150); return a

def visit(a, view):
    for _ in range(4):
        if a.js("M.view") in ('home', view): break
        a.page.click('.psub .backbtn')
    if view == 'decorate':
        visit(a, 'bedroom'); a.page.click('#petmain [data-deco="bedroom"]'); return
    if a.js("M.view") != view: a.page.click(f'#petmain [data-mview="{view}"]')
    assert a.js("M.view") == view

def box(a, sel):
    return a.js("s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height}; }", sel)

def in_view(a, sel, W, H):
    b = box(a, sel); assert b, f'{sel} missing'
    return b['w'] > 0 and b['x'] >= -1 and b['y'] >= -1 and b['r'] <= W + 1 and b['b'] <= H + 1

def boxes(a, sel):
    return a.js("s => [...document.querySelectorAll(s)].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })", sel)

def overlaps(bs):
    out = []
    for i in range(len(bs)):
        for j in range(i + 1, len(bs)):
            x1, y1, r1, b1 = bs[i]; x2, y2, r2, b2 = bs[j]
            if min(r1, r2) - max(x1, x2) > 1 and min(b1, b2) - max(y1, y2) > 1: out.append((i, j))
    return out

# ---------- NAV-01: Main Menu from everywhere, including mid-activity ----------
def test_main_menu_works_from_every_place_and_mid_activity(make_app):
    a = mochi(make_app)
    places = ['home', 'bedroom', 'kitchen', 'bathroom', 'playroom', 'wardrobe', 'garden', 'treasure', 'adventures', 'boutique', 'decorate']
    actions = {'bathroom': ['[data-care="wash"]', '[data-target="0"]'], 'kitchen': ['[data-act=cook]', '[data-kact=free]', '[data-ingr="banana"]', '[data-ingr="milk"]', '[data-act=mix]', '[data-kact=tap]'],
               'playroom': ['[data-care="play"]', '[data-picktoy="pinecone"]'], 'adventures': ['[data-adv="mushroom"]']}
    for place in places:
        a.page.click('[data-go="pet"]') if a.screen() == 'home' else None
        visit(a, place)
        for sel in actions.get(place, []): a.page.click(sel, force=True)
        a.page.mouse.wheel(0, 3000); a.page.wait_for_timeout(50)  # scrolled down: the sticky header is still on screen
        assert a.page.is_visible('.pethead .menubtn') and box(a, '.pethead .menubtn')['y'] >= -1, place
        assert 'Main Menu' in a.page.inner_text('.pethead .menubtn')
        a.page.click('.pethead .menubtn')
        assert a.screen() == 'home', place
        a.page.wait_for_timeout(1800)  # nothing left over fires later
        assert a.screen() == 'home' and a.page.locator('.modal').count() == 0, place
    # never disabled during a care animation (M.busy)
    a.page.click('[data-go="pet"]'); a.page.click('#petsvg', force=True); assert a.js('M.busy') is True
    a.page.click('.pethead .menubtn'); assert a.screen() == 'home'
    assert a.errors == []

# ---------- NAV-02: local Back/Cancel routes, separate from Main Menu ----------
def test_local_back_routes_and_free_cancel(make_app):
    a = mochi(make_app)
    coins, food, fed = a.js('S.coins'), a.js('JSON.stringify(S.inv.food)'), a.js('S.pet.fedCount')
    visit(a, 'decorate'); assert 'Back to Bedroom' in a.page.inner_text('.psub .backbtn')
    a.page.click('.psub .backbtn'); assert a.js('M.view') == 'bedroom'
    a.page.click('.psub .backbtn'); assert a.js('M.view') == 'home'
    # adventures: Back to Map mid-puzzle
    visit(a, 'adventures'); a.page.click('[data-adv="mushroom"]'); assert 'Back to Map' in a.page.inner_text('.psub .backbtn')
    a.page.click('.psub .backbtn'); assert a.js('M.view') == 'adventures'
    # cooking: cancel at pick, stir and done — nothing used up, nothing fed
    visit(a, 'kitchen')
    from cookhelp import cook_through
    for stage in ['pick', 'steps', 'done']:
        a.page.click('[data-act=cook]'); a.page.click('[data-kact=free]'); a.page.click('[data-ingr="banana"]'); a.page.click('[data-ingr="chocolate"]')
        if stage != 'pick': a.page.click('[data-act=mix]')
        if stage == 'done': cook_through(a)
        assert a.js('M.act.stage') == stage and 'Back to Kitchen' in a.page.inner_text('[data-act=cancelcare]')
        a.page.click('[data-act=cancelcare]'); assert a.js('M.act.kind') == 'feed' and a.js('M.view') == 'kitchen'
    # bath / brush / play: cancel is named for the room and costs nothing
    for room, start in [('bathroom', '[data-care="wash"]'), ('playroom', '[data-care="play"]')]:
        visit(a, room); a.page.click(start); a.page.click('[data-act=cancelcare]'); assert a.js('M.act') is None
    assert a.js('S.coins') == coins and a.js('JSON.stringify(S.inv.food)') == food and a.js('S.pet.fedCount') == fed
    # Rooms picker (labeled) goes anywhere
    a.page.click('.roomsbtn'); assert 'Garden' in a.page.inner_text('.modal'); a.page.click('.modal [data-m="garden"]'); assert a.js('M.view') == 'garden'
    # Boutique from the Prize Shop returns to the Prize Shop (a true return route)
    a.page.click('.pethead .menubtn'); a.page.click('[data-go="shop"]'); a.page.click('[data-tab="pet"]'); a.page.click('[data-pview="boutique"]')
    assert a.screen() == 'pet' and a.js('M.view') == 'boutique' and 'Back to Prize Shop' in a.page.inner_text('.psub .backbtn')
    a.page.click('.psub .backbtn'); assert a.screen() == 'shop'
    # ...but from Mochi's Home it returns home
    a.page.click('[data-go="home"]') if a.page.locator('[data-go="home"]').count() else a.js("go('home')")
    a.page.click('[data-go="pet"]'); visit(a, 'boutique'); assert "Home" in a.page.inner_text('.psub .backbtn')
    a.page.click('.psub .backbtn'); assert a.js('M.view') == 'home'
    assert a.page.locator('.modal').count() == 0 and a.errors == []

# ---------- NAV-03/04/05 + BUG-05: first viewport at five sizes, no clipping, no overlapping tap areas ----------
CHECKS = {
    'home': ['.pethead .menubtn', '[data-mview="playroom"]', '[data-mview="kitchen"]', '[data-mview="bathroom"]', '[data-mview="wardrobe"]', '#petsvg'],
    'kitchen': ['.pethead .menubtn', '.psub .backbtn', '[data-act=dofeed]', '[data-act=cook]', '#petsvg'],
    'bathroom': ['.pethead .menubtn', '.psub .backbtn', '[data-care="wash"]', '[data-care="brush"]', '#petsvg'],
    'playroom': ['.pethead .menubtn', '.psub .backbtn', '[data-gplay="forestdash"]', '[data-gplay="bubblemagic"]'],  # 2.1: games first; quick toy play is below
    'bedroom': ['.pethead .menubtn', '.psub .backbtn', '[data-care="rest"]', '[data-deco="bedroom"]', '#petsvg'],
    'wardrobe': ['.pethead .menubtn', '.psub .backbtn', '.mscroll [data-form]', '#petsvg'],
    'garden': ['.pethead .menubtn', '.psub .backbtn', '[data-plot="0"]', '[data-plot="5"]'],
    'treasure': ['.pethead .menubtn', '.psub .backbtn', '.mscroll [data-magic]'],
    'adventures': ['.pethead .menubtn', '.psub .backbtn', '[data-adv]'],
    'boutique': ['.pethead .menubtn', '.psub .backbtn', '[data-btab]', '.bitem'],
}
ACTIVITIES = {
    'wash': ('bathroom', ['[data-care="wash"]'], ['[data-target="0"]', '[data-target="1"]', '[data-target="2"]', '[data-act=cancelcare]']),
    'stir': ('kitchen', ['[data-act=cook]', '[data-kact=free]', '[data-ingr="banana"]', '[data-ingr="milk"]', '[data-act=mix]'], ['[data-kact=tap]', '[data-act=cancelcare]']),
    'find': ('adventures', ['[data-adv="mushroom"]'], ['.psub .backbtn', '[data-qtap]', '.qmap']),  # ADV-01: the Mushroom Forest trail
}

@pytest.mark.parametrize('W,H', SIZES)
def test_first_viewport_layout(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H})
    problems = []
    def check(name, sels):
        a.js("window.scrollTo(0, 0)"); a.page.wait_for_timeout(60)
        for sel in sels:
            if not in_view(a, sel, W, H): problems.append(f'{W}x{H} {name}: {sel} not fully on screen {box(a, sel)}')
        if a.js("document.documentElement.scrollWidth") > W + 1: problems.append(f'{W}x{H} {name}: horizontal overflow')
        for sel in ['.ctarget', '.gplot', '.advitem', '.qitem', '.pethead button, .psub button']:
            bs = boxes(a, sel)
            for i, j in overlaps(bs): problems.append(f'{W}x{H} {name}: {sel} {i} overlaps {j}')
            for b in bs:
                if b[2] - b[0] < 43.5 or b[3] - b[1] < 43.5: problems.append(f'{W}x{H} {name}: {sel} smaller than 44px {b}')
        if SHOTS: pathlib.Path(SHOTS).mkdir(parents=True, exist_ok=True); a.page.screenshot(path=f'{SHOTS}/{W}x{H}-{name}.png')
    for view, sels in CHECKS.items():
        visit(a, view); check(view, sels)
    for name, (room, start, sels) in ACTIVITIES.items():
        visit(a, room)
        for s in start: a.page.click(s)
        check(name, sels)
        a.page.click('.psub .backbtn')
    a.page.click('.pethead .menubtn'); a.page.click('[data-go="pet"]')
    assert problems == [], '\n'.join(problems)
    assert a.errors == []

# ---------- NAV-05: a new place starts at the top; small updates keep scroll and focus ----------
def test_scroll_resets_on_room_change_and_focus_survives_small_updates(make_app):
    a = mochi(make_app, viewport={'width': 390, 'height': 700})
    visit(a, 'boutique'); a.page.click('[data-btab="clothes"]'); a.js("window.scrollTo(0, 400)"); a.page.wait_for_timeout(50)
    y = a.js('scrollY'); assert y > 50  # (the item list has its own scroller since 2.2.4, so the page itself scrolls less)
    a.js("document.querySelector('[data-btab=\"clothes\"]').click(); 0")  # same-size re-render (a real tap doesn't scroll first)
    assert abs(a.js('scrollY') - y) <= 2  # small update keeps the place
    a.page.focus('[data-btab="toys"]'); a.page.keyboard.press('Enter')
    assert a.js("M.tab") == 'toys' and a.js("document.activeElement.dataset.btab") == 'toys'  # focus kept after re-render
    a.page.click('.psub .backbtn'); assert a.js('scrollY') == 0  # new place starts at the top
    assert a.errors == []

# ---------- BUG-01 / BUG-03: lifecycle, cooking protection ----------
def test_leaving_cancels_timers_and_stale_callbacks(make_app):
    a = mochi(make_app); a.js("for (const k of SUBJECT_KEYS) for (let l = 1; l <= 6; l++) S.prog[k].best[l] = 9; save(); 0")  # (ADV-01: the first places are trails now)
    # pairs: flip two cards, leave before they settle, start another adventure: old callback must not touch it
    visit(a, 'adventures')
    from questhelp import play_quest  # (ADV-01: the flower pairs are a stop on the Butterfly Meadow trail now)
    a.page.click('[data-adv="meadow"]'); play_quest(a, upto='match'); c = a.js("M.adv.q.s.cards.map(x => x.e)"); j = next(k for k in range(1, 8) if c[k] != c[0])
    a.page.click('[data-qcard="0"]'); a.page.click(f'[data-qcard="{j}"]')
    a.page.click('.psub .backbtn'); a.page.click('[data-adv="meadow"]'); a.page.wait_for_timeout(1200)
    assert a.js("M.adv.q.i") == 0 and a.js("M.adv.q.s.kind") == 'flutter'
    # sequence: leave while the pattern plays; nothing lights up or re-renders later
    seq = a.js("ADVENTURES.find(z => z.puzzle === 'sequence' && !QUESTS[z.id] && adventureOpen(S, z)).id")
    a.page.click('.psub .backbtn'); a.page.click(f'[data-adv="{seq}"]'); a.page.wait_for_timeout(300)
    a.page.click('.psub .backbtn'); sid = a.js('M.sid'); a.page.wait_for_timeout(4500)
    assert a.js('M.view') == 'adventures' and a.js('M.sid') == sid and a.page.locator('.seqbtn').count() == 0
    # bath half done, change room through the picker: nothing stays behind
    visit(a, 'bathroom'); a.page.click('[data-care="wash"]'); a.page.click('[data-target="0"]', force=True)  # targets pulse on purpose
    a.page.click('.roomsbtn'); a.page.click('.modal [data-m="playroom"]')
    assert a.js('M.act') is None and a.page.locator('[data-target]').count() == 0 and a.js('S.pet.daily && S.pet.daily.counts.wash') in (None, 0)
    assert a.errors == []

def test_cooking_cannot_be_interrupted_or_served_twice(make_app):
    a = mochi(make_app)
    visit(a, 'kitchen'); a.page.click('[data-act=cook]'); a.page.click('[data-kact=free]'); a.page.click('[data-ingr="banana"]'); a.page.click('[data-ingr="chocolate"]'); a.page.click('[data-act=mix]')
    a.page.click('#petsvg', force=True)  # cuddle mid-stir does nothing
    assert a.js('M.act.kind') == 'cook' and a.js('S.pet.daily ? (S.pet.daily.counts.cuddle || 0) : 0') == 0
    from cookhelp import cook_through
    cook_through(a)
    fed, cooked = a.js('S.pet.fedCount'), a.js('S.pet.cooked')
    a.js("const b = document.querySelector('[data-act=serve]'); HANDLERS.pet(b); HANDLERS.pet(b); b.click(); 0")
    assert a.js('S.pet.fedCount') == fed + 1 and a.js('S.pet.cooked') == cooked
    assert a.errors == []

# ---------- BUG-04: photos ----------
PHOTO = "data:image/jpeg;base64," + "QUJD" * 4

def test_photo_save_failure_restores_full_album(make_app):
    a = mochi(make_app)
    a.js(f"S.pet.photos = Array.from({{length: 12}}, (_, k) => '{PHOTO}'.replace('QUJD', 'QU' + 'JKLMNOPQRSTU'[k] + 'D')); save(); 0")
    before = a.js('JSON.stringify(S.pet.photos)')
    visit(a, 'bedroom'); a.js("window.__save = save; save = () => false; 0")
    a.page.click('.mroom .camera'); a.page.wait_for_timeout(1500)
    assert a.js('JSON.stringify(S.pet.photos)') == before  # the oldest photo (12th) is back too
    assert a.page.locator('.modal').count() == 0 and 'no room' in a.page.inner_text('body')
    a.js("save = window.__save; 0")

def test_photo_one_at_a_time_and_stale_photos_dropped(make_app):
    a = mochi(make_app)
    visit(a, 'bedroom'); n = a.js('S.pet.photos.length')
    a.js("takePhoto(); takePhoto(); takePhoto(); 0"); a.page.wait_for_timeout(1500)
    assert a.js('S.pet.photos.length') == n + 1
    a.page.click('.modal [data-m="x"]')
    a.js("takePhoto(); document.querySelector('.psub .backbtn').click(); 0"); a.page.wait_for_timeout(1500)  # left before it finished
    assert a.js('S.pet.photos.length') == n + 1 and a.page.locator('.modal').count() == 0 and a.js('M.view') == 'home'
    visit(a, 'bedroom'); a.js("takePhoto(); document.querySelector('.pethead .menubtn').click(); 0"); a.page.wait_for_timeout(1500)  # left Mochi entirely
    assert a.screen() == 'home' and a.page.locator('.modal').count() == 0 and a.js('S.pet.photos.length') == n + 1
    assert a.errors == []

# ---------- BUG-05: swiping across bubbles works with touch-style pointers ----------
def test_swipe_pops_bubbles_across_rerenders(make_app):
    a = mochi(make_app, viewport={'width': 390, 'height': 844})
    visit(a, 'bathroom'); a.page.click('[data-care="wash"]')
    pts = a.js("[0,1,2].map(k => { const r = document.querySelector(`[data-target=\"${k}\"]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })")
    m = a.page.mouse; m.move(*pts[0]); m.down()
    for x, y in pts[1:] + [pts[0]]:
        for t in range(1, 9): m.move(pts[0][0] + (x - pts[0][0]) * t / 8, pts[0][1] + (y - pts[0][1]) * t / 8)
    m.up()
    assert a.js("M.act.targets.every(t => t.done)") and a.page.is_visible('[data-act=rinse]')
    assert a.js("getComputedStyle(document.getElementById('stage')).touchAction") == 'none'
    assert a.errors == []

# ---------- POL-01: game limit ends timed and relaxed games (Paint too) once; Mochi time reported apart ----------
@pytest.mark.parametrize('gid,relaxed', [('words', False), ('words', True), ('sort', False), ('paint', False), ('paint', True)])
def test_game_limit_ends_every_game_once(make_app, gid, relaxed):
    a = make_app(clock=True).open()
    a.js(f"S.owned.games = GAMES.map(g => g.id); S.tickets = 5; S.settings.gameLimit = 1; S.settings.relaxedGames = {str(relaxed).lower()}; dayEntry(S).play = 57; save(); go('games')")
    a.page.click(f'[data-game="{gid}"]'); a.page.clock.run_for(800); t = a.js('S.tickets'); coins = a.js('S.coins')
    assert a.screen() == 'play'
    a.page.clock.run_for(5000)
    assert a.js('G') is None and a.page.locator('.modal').count() == 1
    if gid == 'paint': assert 'Games are done for today' in a.page.inner_text('.modal')
    a.page.clock.run_for(5000)
    assert a.page.locator('.modal').count() == 1 and a.js('S.tickets') == t and a.js('S.coins') <= coins + 5
    a.page.click('.modal button >> nth=-1'); a.page.clock.run_for(500)
    a.js("go('games')"); a.page.click(f'[data-game="{gid}"]'); a.page.clock.run_for(500)
    assert a.screen() == 'games' and a.js('S.tickets') == t  # resting until tomorrow, no ticket taken
    assert a.errors == []

def test_mochi_time_is_care_or_play_never_game_time(make_app):
    a = mochi(make_app, clock=True)
    a.page.clock.run_for(500); d0 = a.js('JSON.stringify(dayEntry(S))')
    visit(a, 'playroom'); a.page.clock.run_for(4000)
    visit(a, 'kitchen'); a.page.clock.run_for(3000)
    d = a.js('dayEntry(S)'); import json; d0 = json.loads(d0)
    assert d['petplay'] - d0['petplay'] >= 3 and d['petcare'] - d0['petcare'] >= 2 and d['play'] == d0['play']

# ---------- SAFE-02: an update never interrupts a pet activity; progress is saved first ----------
def test_update_prompt_waits_for_pet_activities(make_app):
    a = mochi(make_app)
    visit(a, 'kitchen'); a.page.click('[data-act=cook]')
    a.js("swWaiting = {postMessage(m) { window.__upd = m; }}; showUpdateBanner(); 0")
    assert a.page.locator('#updbar').count() == 0
    a.js("applyUpdate(); 0"); assert a.js('window.__upd') is None
    a.page.click('[data-act=cancelcare]'); assert a.page.locator('#updbar').count() == 1
    a.page.click('#updbar'); assert a.js('window.__upd.type') == 'SKIP_WAITING'
    assert a.js("JSON.parse(localStorage.getItem('lanternwood_save_v1')).pet.xp") == a.js('S.pet.xp')

def test_reduced_motion_and_offline_requests(make_app):
    a = make_app().open(); a.page.emulate_media(reduced_motion='reduce'); a.js(SETUP)
    a.page.click('#petsvg', force=True); a.page.wait_for_timeout(100)
    assert a.page.locator('.burst').count() == 0
    visit(a, 'bathroom'); visit(a, 'adventures'); visit(a, 'boutique')
    assert a.third_party() == [] and a.errors == []
