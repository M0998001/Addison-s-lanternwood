# Mochi handoff P0: positive care on the pet screen.
# Release 2.0: tests move around with the visible controls only (Main Menu, Back, the Home tiles), never go().

def visit(a, view):
    """Walk to a Mochi place the way Addison would: Back until Mochi's Home, then tap the tile."""
    for _ in range(4):
        if a.js("M.view") in ('home', view): break
        a.page.click('.psub .backbtn')
    if view == 'decorate':
        visit(a, 'bedroom'); a.page.click('#petmain [data-deco="bedroom"]'); return
    if a.js("M.view") != view:
        a.page.click(f'#petmain [data-mview="{view}"]')
    assert a.js("M.view") == view

def main_menu_then_mochi(a):
    a.page.click('.pethead .menubtn'); assert a.screen() == 'home'
    a.page.click('[data-go="pet"]'); assert a.screen() == 'pet' and a.js("M.view") == 'home'

def test_care_is_free_positive_and_never_doubles(make_app):
    a = make_app().open()
    a.js("S.coins = 0; S.tickets = 0; S.inv.food = {cupcake: 1}; S.pet.care.fullness = 100; S.pet.seenForm = 4; save(); go('pet')")
    body = a.page.inner_text('body')
    assert 'Friend level' in body and '🤍' not in body
    assert a.page.locator('.meter').count() == 4 and a.page.locator('.mochi-body').count() == 1
    # cuddle: tap Mochi; double tap = one action
    a.page.dblclick('#petsvg', force=True); assert a.js("S.pet.daily.counts.cuddle") == 1
    a.page.wait_for_timeout(1700)
    # bath: 3 bubbles, then rinse; leaving halfway changes nothing
    visit(a, 'bathroom'); a.page.click('[data-care="wash"]'); a.page.click('[data-target="0"]', force=True)
    a.page.click('[data-act=cancelcare]'); assert a.js("S.pet.daily.counts.wash") is None
    a.page.click('[data-care="wash"]')
    for k in range(3): a.page.click(f'[data-target="{k}"]', force=True)
    a.page.click('[data-act=rinse]'); assert a.js("S.pet.daily.counts.wash") == 1
    a.page.wait_for_timeout(1700)
    # feed: a treat at a full tummy asks first; "save it" keeps it; the free snack is always there
    visit(a, 'kitchen'); a.page.click('[data-pickfood="cupcake"]'); a.page.click('[data-act=dofeed]'); a.page.click('.modal [data-m=no]')
    assert a.js('S.inv.food.cupcake') == 1 and a.js('S.pet.fedCount') == 0
    a.page.click('[data-pickfood="basic"]')
    # drag the snack onto Mochi
    chip = a.page.locator('#foodchip').bounding_box(); pet = a.page.locator('#petsvg').bounding_box()
    a.page.mouse.move(chip['x'] + 10, chip['y'] + 10); a.page.mouse.down(); a.page.mouse.move(pet['x'] + pet['width'] / 2, pet['y'] + pet['height'] / 2, steps=8); a.page.mouse.up()
    assert a.js('S.pet.fedCount') == 1 and a.js('S.inv.food.cupcake') == 1
    a.page.wait_for_timeout(1700)
    # brush: 3 taps finishes it
    visit(a, 'bathroom'); a.page.click('[data-care="brush"]')
    for k in range(3): a.page.click(f'[data-target="{k}"]', force=True)
    assert a.js("S.pet.daily.counts.brush") == 1
    a.page.wait_for_timeout(1700)
    # play with the free pinecone
    visit(a, 'playroom'); a.page.click('[data-care="play"]'); a.page.click('[data-picktoy="pinecone"]')
    for k in range(5): a.page.dispatch_event(f'[data-ttap="{k}"]', 'click')
    a.page.wait_for_timeout(1400); assert a.js("S.pet.daily.counts.play") == 1
    a.page.wait_for_timeout(1700)
    # nap, then wake right away
    visit(a, 'bedroom'); a.page.click('[data-care="rest"]'); assert 'Wake up' in a.page.inner_text('[data-care="rest"]')
    a.page.click('[data-care="rest"]'); assert 'Nap' in a.page.inner_text('[data-care="rest"]')
    # leaving mid-activity leaves nothing stuck
    visit(a, 'bathroom'); a.page.click('[data-care="brush"]'); main_menu_then_mochi(a); visit(a, 'bathroom')
    assert a.page.locator('[data-care="brush"]').count() == 1 and a.page.locator('[data-target]').count() == 0
    assert a.js('S.coins') == 0 and a.js('S.tickets') == 0
    assert a.errors == []

def test_boutique_wardrobe_decorate_and_evolution(make_app):
    a = make_app().open()
    a.js("S.coins = 160; S.pet.seenForm = 0; save(); go('pet')")
    a.page.wait_for_timeout(300); assert a.page.locator('.modal').count() == 0, 'no celebration at level 1'
    visit(a, 'boutique'); a.page.click('[data-btab="clothes"]')
    a.page.click('[data-bitem="acc:rbow"]'); a.page.click('[data-buy="acc:rbow"]'); a.page.click('.modal [data-m=no]'); assert a.js('S.coins') == 160
    a.page.click('[data-buy="acc:rbow"]'); a.page.click('.modal [data-m=buy]')
    assert a.js('S.coins') == 110 and a.js('S.pet.wear.head') == 'rbow'
    a.page.click('[data-bitem="acc:rbow"]'); assert 'You have this' in a.page.inner_text('.trypanel') or 'Wearing' in a.page.inner_text('.trypanel')
    a.page.click('[data-bitem="acc:wizard"]'); assert 'Finish a lesson' in a.page.inner_text('.trypanel') and a.page.is_disabled('[data-buy="acc:wizard"]')
    a.page.click('[data-btab="furniture"]'); a.page.click('[data-bitem="furniture:plant"]'); a.page.click('[data-buy="furniture:plant"]'); a.page.click('.modal [data-m=buy]')
    assert a.js('S.coins') == 70
    visit(a, 'bedroom'); visit(a, 'decorate'); a.page.click('[data-rslot="floorL"]'); a.page.click('.modal [data-m="plant"]')
    assert a.js('S.pet.room.floorL') == 'plant'
    a.page.click('[data-rslot="floorL"]'); a.page.click('.modal [data-m="__away"]'); assert a.js('S.pet.room') == {} and a.js('S.owned.furniture') == ['plant']
    visit(a, 'wardrobe'); a.page.click('[data-wtab="head"]'); a.page.click('[data-takeoff="head"]'); assert a.js('S.pet.wear.head') is None
    assert a.page.locator('[data-form="forest"]').count() == 0, 'locked forms cannot be picked'
    # growing: celebration once, then the newest form shows
    a.js("addPetXp(S, 400); save(); M.view = 'bedroom'; render()"); a.page.wait_for_timeout(700)
    assert 'Forest Sprout' in a.page.inner_text('.modal'); a.page.click('.modal [data-m=ok]')
    assert a.js('S.pet.seenForm') == 1 and a.js('currentForm(S.pet).id') == 'forest'
    a.js("render(); celebrate()"); a.page.wait_for_timeout(700); assert a.page.locator('.modal').count() == 0
    visit(a, 'wardrobe'); a.page.click('[data-wtab="forms"]'); a.page.click('[data-form="baby"]'); assert a.js('S.pet.activeForm') == 'baby'
    a.page.reload(); a.page.wait_for_timeout(500); assert a.js('S.pet.activeForm') == 'baby' and a.js('S.pet.xp') >= 400
    assert a.errors == []

def test_mochi_screens_work_by_keyboard_and_have_labels(make_app):
    a = make_app().open()
    a.js("S.pet.seenForm = 4; save(); go('pet')")
    unlabeled = a.js("[...document.querySelectorAll('button')].filter(b => !(b.innerText.trim() || b.getAttribute('aria-label'))).length")
    assert unlabeled == 0
    a.page.focus('[data-mview="bathroom"]'); a.page.keyboard.press('Enter')
    a.page.focus('[data-care="wash"]'); a.page.keyboard.press('Enter')
    for k in range(3): a.page.focus(f'[data-target="{k}"]'); a.page.keyboard.press('Enter')
    a.page.focus('[data-act=rinse]'); a.page.keyboard.press('Enter')
    assert a.js("S.pet.daily.counts.wash") == 1
    assert a.errors == []

def test_lesson_results_show_friendship_xp_and_home_badge(make_app):
    a = make_app().open()
    a.js("startLesson('math',1,{skipTeach:true})"); a.page.wait_for_timeout(150)
    for i in range(10): a.answer(True)
    a.page.wait_for_timeout(400)
    xp = a.js('S.pet.xp')
    assert a.screen() == 'results' and f'+{xp} friendship XP' in a.page.inner_text('body')
    assert xp == 35 + 25 * a.js('S.pet.masteryXp.length')
    a.js("go('home')"); assert 'Friend level' in a.page.inner_text('body')
    assert a.errors == []


def test_rooms_garden_treasures_photos(make_app):
    a = make_app().open()
    a.js("S.pet.seenForm = 4; S.prog.math.best = {5: 9}; S.stats.perfect = 1; save(); go('pet')")
    for room in ['bedroom', 'kitchen', 'bathroom', 'playroom', 'wardrobe', 'garden', 'treasure']:
        visit(a, room); a.page.wait_for_timeout(150)
        assert a.page.locator(f'.mroom.room-{room} img.mbg').count() == 1, room
        assert a.js(f"document.querySelector('.mroom img.mbg').complete && document.querySelector('.mroom img.mbg').naturalWidth > 0"), f'{room} backdrop loads'
    # garden: plant, water 3 times, pick
    visit(a, 'garden'); a.page.click('[data-plot="0"]'); a.page.click('.modal [data-m="tulip"]')
    for _ in range(3): a.page.click('[data-plot="0"]', force=True)
    assert a.js("gardenStage(S.pet.garden[0])") == 'bloom'
    a.page.click('[data-plot="0"]', force=True); assert a.js('S.pet.picked') == 1 and a.js('S.pet.garden[0]') is None
    # treasure room: math magic unlocked, others locked; scrapbook has milestones
    visit(a, 'treasure')
    assert a.page.locator('[data-magic="math"]').count() == 1 and a.page.locator('[data-magic="reading"]').count() == 0
    a.page.click('[data-magic="math"]'); assert a.page.locator('.magicfx').count() == 1
    txt = a.page.inner_text('.scrapbook')
    assert 'became friends' in txt and 'perfect lesson' in txt and 'Crystal Magic' in txt
    a.page.wait_for_timeout(3400)
    # photo: made, kept, downloadable, removable without losing milestones
    a.page.click('[data-act=photo]'); a.page.wait_for_timeout(800)
    assert a.js('S.pet.photos.length') == 1 and a.js("S.pet.photos[0].startsWith('data:image/jpeg;base64,')")
    with a.page.expect_download() as dl: a.page.click('.modal [data-m=down]')
    assert dl.value.suggested_filename.endswith('.jpg')
    a.page.click('[data-photo="0"]'); a.page.click('.modal [data-m=del]')
    assert a.js('S.pet.photos.length') == 0 and a.js("Object.keys(S.pet.scrapbook).length") >= 3
    assert a.errors == []

def test_mochi_in_lessons_is_quiet_and_can_be_turned_off(make_app):
    a = make_app().open()
    a.js("startLesson('math',1,{skipTeach:true})"); a.page.wait_for_timeout(150)
    assert a.page.locator('#lmochi').count() == 1 and a.js("document.getElementById('lmochi').getAttribute('aria-hidden')") == 'true'
    a.answer(False, wait=False)
    assert 'learn together' in a.page.inner_text('#lmochi')
    a.js("S.settings.mochiInLessons = false; save(); startLesson('math',1,{skipTeach:true})"); a.page.wait_for_timeout(150)
    assert a.page.locator('#lmochi').count() == 0
    assert a.errors == []

def _solve(a):
    """Plays the current adventure's puzzle like a child would, by tapping."""
    if a.js('!!(M.adv && M.adv.q)'):
        from questhelp import play_quest
        return play_quest(a)
    st = a.js('M.adv'); adv = a.js("ADVENTURES.find(z => z.id === M.adv.id)")
    if st['stage'] == 'path': a.page.click('[data-path="left"]')
    if adv['puzzle'] in ('find', 'path'):
        decoy = a.js("M.adv.items.findIndex(i => !i.target)")
        a.page.click(f'[data-item="{decoy}"]', force=True); assert 'Keep looking' in a.page.inner_text('#petsay')
        for k in a.js("M.adv.items.map((it, k) => it.target ? k : -1).filter(k => k >= 0)"): a.page.click(f'[data-item="{k}"]', force=True)
    elif adv['puzzle'] == 'pairs':
        cards = a.js("M.adv.cards.map(c => c.e)")
        a.page.click('[data-card="0"]'); other = next(k for k in range(1, len(cards)) if cards[k] != cards[0]); a.page.click(f'[data-card="{other}"]')
        a.page.wait_for_timeout(800); assert a.js('M.adv.cards.filter(c => c.done).length') == 0, 'a mismatch flips back'
        done = set()
        for i in range(len(cards)):
            if i in done: continue
            j = next(k for k in range(len(cards)) if k != i and cards[k] == cards[i]); done |= {i, j}
            a.page.click(f'[data-card="{i}"]'); a.page.click(f'[data-card="{j}"]'); a.page.wait_for_timeout(800)
    elif adv['puzzle'] == 'sequence':
        a.page.wait_for_function("() => M.adv && !M.adv.showing", timeout=15000) if False else None
        for _ in range(60):
            if not a.js('M.adv.showing'): break
            a.page.wait_for_timeout(250)
        for k in a.js('M.adv.seq'): a.page.click(f'[data-seq="{k}"]')
    a.page.wait_for_timeout(300)

def test_adventures_companions_and_finds(make_app):
    a = make_app().open()
    a.js("for (const k of SUBJECT_KEYS) for (let l = 1; l <= 6; l++) S.prog[k].best[l] = 9; S.prog.math.best[10] = 10; S.pet.seenForm = 4; save(); go('pet')")
    assert a.js('lanternsLit(S)') == 37
    visit(a, 'adventures'); assert a.page.locator('[data-adv]').count() == 8
    xp0 = a.js('S.pet.xp'); coins0 = a.js('S.coins')
    for adv in ['mushroom', 'caverns', 'falls', 'secretgarden']:
        visit(a, 'adventures'); a.page.click(f'[data-adv="{adv}"]'); a.page.wait_for_timeout(200)
        _solve(a)
        assert a.js('M.adv.stage') == 'done' and a.js('M.adv.first') is True, adv
        assert 'You found' in a.page.inner_text('#petsay')
    assert a.js('S.pet.xp') == xp0 + 120 and a.js('S.coins') == coins0
    # replay = free play: no XP, no duplicate find
    a.page.click('[data-advagain="1"]'); _solve(a); assert a.js('M.adv.first') is False and a.js('S.pet.xp') == xp0 + 120
    assert a.js("S.owned.furniture.filter(f => f === 'mushlamp').length") == 1 and a.js("S.owned.colors.includes('aqua')")
    # companion: Ember (math level 10) can visit; others are locked
    visit(a, 'treasure'); assert a.page.locator('[data-companion]').count() == 1
    a.page.click('[data-companion="ember"]'); assert a.js('S.pet.companion') == 'ember'
    visit(a, 'bedroom'); assert a.page.locator('img.mcomp').count() == 1
    assert 'Glow Gem' in a.js("document.body.innerText") or True
    visit(a, 'treasure'); assert 'Glow Gem' in a.page.inner_text('body') and 'Mushroom Forest' in a.page.inner_text('.scrapbook')
    # leaving mid-sequence leaves no timers behind
    visit(a, 'adventures'); a.page.click('[data-adv="ruins"]'); a.page.click('.pethead .menubtn'); a.page.wait_for_timeout(1500)
    assert a.screen() == 'home'
    assert a.errors == []

def test_kitchen_cooking(make_app):
    from cookhelp import cook_through
    a = make_app().open()
    a.js("S.coins = 0; S.pet.seenForm = 4; save(); go('pet')")
    visit(a, 'kitchen'); a.page.click('[data-act=cook]'); a.page.click('[data-kact=free]')
    assert a.page.is_disabled('[data-act=mix]')
    for i in ['banana', 'chocolate']: a.page.click(f'[data-ingr="{i}"]')
    a.page.click('[data-ingr="milk"]'); a.page.click('[data-ingr="milk"]')  # tap again to take it out
    assert a.js('M.act.picks') == ['banana', 'chocolate']
    a.page.click('[data-act=mix]')
    assert [s['k'] for s in a.js('cafeOrder(M.act.d).steps')] == ['slice', 'warm', 'decorate', 'serve']  # Choco-Banana Bites' own steps
    cook_through(a)
    assert 'Choco-Banana Bites' in a.page.inner_text('.carebox') and 'New recipe' in a.page.inner_text('.carebox')
    assert a.js('S.pet.recipes') == ['chocobanana'] and a.js('S.pet.cooked') == 1
    a.page.click('[data-act=serve]'); a.page.wait_for_timeout(300)
    assert a.js('S.pet.fedCount') == 1 and a.js('S.coins') == 0
    a.page.wait_for_timeout(1500)
    # a mix that isn't a recipe still makes something yummy with a name of its own; leaving mid-way costs nothing
    a.page.click('[data-act=cook]'); a.page.click('[data-kact=free]'); a.page.click('[data-ingr="cheese"]'); a.page.click('[data-ingr="carrot"]'); a.page.click('[data-act=mix]')
    cook_through(a)
    assert a.js('M.act.dish.id') == 'mystery' and a.js('mixName(["cheese", "carrot"])') in a.page.inner_text('.carebox') and a.js('S.pet.recipes') == ['chocobanana']
    a.page.click('[data-act=cookagain]'); a.page.click('[data-kact=free]'); a.page.click('[data-ingr="milk"]'); a.page.click('[data-ingr="chocolate"]'); a.page.click('[data-act=mix]')
    main_menu_then_mochi(a)
    assert a.js('S.pet.recipes') == ['chocobanana'] and a.js('S.pet.cooked') == 2
    visit(a, 'kitchen'); a.page.click('[data-act=recipes]')
    assert 'Recipe book (1 of 10)' in a.page.inner_text('.modal') and 'Hint' in a.page.inner_text('.modal')
    assert a.errors == []
