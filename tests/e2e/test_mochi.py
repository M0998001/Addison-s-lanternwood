# Mochi handoff P0: positive care on the pet screen.

def test_care_is_free_positive_and_never_doubles(make_app):
    a = make_app().open()
    a.js("S.coins = 0; S.tickets = 0; S.inv.food = {cupcake: 1}; S.pet.care.fullness = 100; save(); go('pet')")
    body = a.page.inner_text('body')
    assert 'Friend level' in body and '🤍' not in body and '❤️' not in body
    assert a.page.locator('.meter').count() == 4
    # double tap = one action
    a.page.dblclick('[data-care="play"]')
    assert a.js("S.pet.daily.counts.play") == 1 and a.js('S.pet.xp') == 5
    a.page.wait_for_timeout(1600)
    # treat at a full tummy asks first; "save it" keeps it
    a.page.click('[data-feed="cupcake"]'); a.page.click('.modal [data-m=no]')
    assert a.js('S.inv.food.cupcake') == 1
    a.page.click('[data-feed="basic"]'); a.page.wait_for_timeout(1600)
    assert a.js('S.inv.food.cupcake') == 1 and a.js('S.pet.fedCount') == 1
    # nap, then wake right away
    a.page.click('[data-care="rest"]'); assert 'Wake up' in a.page.inner_text('[data-care="rest"]')
    a.page.click('[data-care="rest"]'); assert 'Nap' in a.page.inner_text('[data-care="rest"]')
    # leaving mid-reaction leaves nothing stuck
    a.page.click('[data-care="wash"]'); a.js("go('home')"); a.js("go('pet')")
    a.page.click('[data-care="brush"]'); assert a.js("S.pet.daily.counts.brush") == 1
    assert a.js('S.coins') == 0 and a.js('S.tickets') == 0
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
