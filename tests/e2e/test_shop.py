# SHOP-01: real pictures on Wardrobe and Boutique cards, a try-on that stays on screen, filters per slot.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view

def test_every_outfit_picture_is_on_its_card(make_app):
    a = mochi(make_app); visit(a, 'boutique'); a.page.click('[data-btab="clothes"]')
    arts = a.js("PET_ACC.filter(x => !x.reward && x.slot !== 'aura' && wearArt(x, ART_FILES)).map(x => x.id)"); assert len(arts) >= 20
    for id in arts:
        img = a.page.locator(f'[data-bitem="acc:{id}"] .thumb img'); assert img.count() == 1, id
        assert img.get_attribute('src') == f'art/wear_{id}.webp'
    a.page.wait_for_timeout(500); assert a.js("[...document.querySelectorAll('.bitem .thumb img')].every(i => i.complete && i.naturalWidth > 0)")
    for id in a.js("PET_ACC.filter(x => !x.reward && MOCHI_WEAR_SVG[x.id] && !wearArt(x, ART_FILES)).map(x => x.id)"):
        assert a.page.locator(f'[data-bitem="acc:{id}"] .thumb svg').count() == 1, id
    a.page.click('[data-btab="toys"]'); assert a.page.locator('[data-bitem="toy:ball"] .thumb img').count() == 1  # drawn prop
    assert a.page.locator('[data-bitem="toy:kite"] .thumb.emo').count() == 1  # emoji only when there's no picture
    assert a.errors == []

def test_try_on_stays_on_screen_and_buy_confirms(make_app):
    a = mochi(make_app, viewport={'width': 390, 'height': 844}); a.js("S.coins = 160; save(); 0")
    visit(a, 'boutique'); a.page.click('[data-btab="clothes"]'); a.page.click('[data-bslot="head"]')
    assert all(a.js("PET_ACC.find(x => x.id === '%s').slot" % b.split(':')[1]) == 'head' for b in a.js("[...document.querySelectorAll('[data-bitem]')].map(e => e.dataset.bitem)"))
    a.page.click('[data-bitem="acc:pirate"]'); assert 'Pirate Hat' in a.page.inner_text('.trypanel')
    assert a.page.locator('.trypanel image[href="art/wear_pirate.webp"]').count() == 1 and a.js('S.pet.wear.head') is None  # only trying it on
    assert in_view(a, '.trypanel', 390, 844)
    a.page.locator('[data-bitem="acc:crown"]').scroll_into_view_if_needed(); a.page.click('[data-bitem="acc:crown"]')
    assert 'You need' in a.page.inner_text('.trypanel') and a.page.is_disabled('[data-buy="acc:crown"]')  # 300 > 160: no misleading Buy
    a.page.click('[data-bitem="acc:pirate"]'); a.page.click('[data-buy="acc:pirate"]'); a.page.click('.modal [data-m=buy]')
    assert a.js('S.owned.acc').count('pirate') == 1 and a.js('S.coins') == 160 - a.js("PET_ACC.find(x => x.id === 'pirate').price")
    assert 'Wearing' in a.page.inner_text('[data-bitem="acc:pirate"]') and 'Take it off' in a.page.inner_text('.trypanel')
    a.page.click('[data-bwear="pirate"]'); assert a.js('S.pet.wear.head') is None and a.errors == []

def test_wardrobe_one_category_at_a_time(make_app):
    a = mochi(make_app); a.js("S.owned.acc = ['bow', 'sunhat', 'fwings', 'pearls']; save(); 0"); visit(a, 'wardrobe')
    tabs = a.js("[...document.querySelectorAll('[data-wtab]')].map(e => e.dataset.wtab)"); assert tabs == ['forms', 'fur', 'head', 'neck', 'wings', 'outfits', 'sets']
    a.page.click('[data-wtab="head"]'); assert a.page.locator('[data-wear]').count() == 2 and a.page.locator('[data-wear="sunhat"] .thumb img').count() == 1
    a.page.click('[data-wear="sunhat"]'); assert a.js('S.pet.wear.head') == 'sunhat' and 'Wearing' in a.page.inner_text('[data-wear="sunhat"]')
    a.page.click('[data-wtab="fur"]'); assert a.page.locator('[data-color] .swatch').count() == a.js('S.owned.colors.length')
    a.page.reload(); a.page.wait_for_timeout(500); a.page.click('[data-go="pet"]'); visit(a, 'wardrobe'); a.page.click('[data-wtab="head"]')
    assert a.js('S.pet.wear.head') == 'sunhat' and a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_shop_fits(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); a.js("S.owned.acc = PET_ACC.map(x => x.id); save(); 0")
    visit(a, 'boutique'); a.page.click('[data-btab="clothes"]'); a.page.click('[data-bitem="acc:sunhat"]'); a.js("window.scrollTo(0, 0)")
    for sel in ['.pethead .menubtn', '.trypanel .tryfig', '[data-bslot="all"]']: assert in_view(a, sel, W, H), sel
    assert a.js('document.documentElement.scrollWidth <= innerWidth + 1')
    # the list scrolls inside its own box (the list or the control column), so Main Menu never scrolls away
    assert a.js("['.bscroll', '.boutique2 .mctl'].some(s => (e => e && e.scrollHeight > e.clientHeight + 1 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowY))(document.querySelector(s)))"), 'own scroller'
    a.page.locator('[data-bitem="acc:bunnybud"]').scroll_into_view_if_needed(); assert in_view(a, '.pethead .menubtn', W, H)
    visit(a, 'wardrobe'); a.page.click('[data-wtab="body"]'); a.js("window.scrollTo(0, 0)")
    assert in_view(a, '.pethead .menubtn', W, H) and in_view(a, '[data-wtab="forms"]', W, H)
    assert a.errors == []
