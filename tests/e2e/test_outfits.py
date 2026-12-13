# SHOP-02: saved outfits, favorites, take everything off (with Undo) and themed sets.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view

OWN = "S.owned.acc = ['tiara', 'pearls', 'fwings', 'bfly', 'fcrown', 'cape', 'sunhat']; S.owned.colors = ['mint', 'rose']; S.pet.wear = {}; S.pet.color = 'mint'; save(); 0"
def wardrobe(a, tab):
    visit(a, 'wardrobe'); a.page.click(f'[data-wtab="{tab}"]')

def test_save_wear_rename_delete_outfits(make_app):
    a = mochi(make_app); a.js(OWN); own, coins = a.js('JSON.stringify([S.owned.acc, S.owned.colors])'), a.js('S.coins')
    wardrobe(a, 'sets'); a.page.click('[data-wearset="princess"]')
    assert a.js('S.pet.wear') == {'head': 'tiara', 'neck': 'pearls'}
    a.js("S.pet.color = 'rose'; save(); 0"); a.page.click('[data-wtab="outfits"]'); a.page.click('[data-outfit="save"]')
    assert a.js('S.pet.outfits[0]') == {'name': 'Outfit 1', 'wear': {'head': 'tiara', 'neck': 'pearls'}, 'color': 'rose'}
    a.page.click('[data-outfit="rename:0"]'); a.page.fill('#outfitname', 'Ball'); a.page.click('.modal [data-m="ok"]'); assert 'Ball' in a.page.inner_text('.outfits')
    a.page.click('[data-wtab="head"]'); a.page.click('[data-wear="sunhat"]'); a.js("S.pet.color = 'mint'; save(); 0")
    a.page.click('[data-wtab="outfits"]'); a.page.click('[data-outfit="wear:0"]')
    assert a.js('S.pet.wear') == {'head': 'tiara', 'neck': 'pearls'} and a.js('S.pet.color') == 'rose'
    a.page.reload(); a.page.wait_for_timeout(500); a.page.click('[data-go="pet"]')
    assert a.js('S.pet.wear') == {'head': 'tiara', 'neck': 'pearls'} and a.js('S.pet.color') == 'rose' and a.js('S.pet.outfits[0].name') == 'Ball'
    wardrobe(a, 'outfits'); a.page.click('[data-outfit="del:0"]'); a.page.click('.modal [data-m="yes"]'); assert a.js('S.pet.outfits') == []
    assert a.js('JSON.stringify([S.owned.acc, S.owned.colors])') == own and a.js('S.coins') == coins and a.errors == []

def test_take_everything_off_and_undo(make_app):
    a = mochi(make_app); a.js(OWN + "; S.pet.wear = {head: 'tiara', wings: 'fwings', friend: 'bfly'}; save(); 0"); wardrobe(a, 'forms')
    a.page.click('[data-takeall="1"]'); assert a.js('S.pet.wear') == {} and a.page.locator('[data-undowear]').count() == 1
    a.page.click('[data-undowear="1"]'); assert a.js('S.pet.wear') == {'head': 'tiara', 'wings': 'fwings', 'friend': 'bfly'} and a.page.locator('[data-undowear]').count() == 0
    a.page.click('[data-takeall="1"]'); a.page.click('[data-wtab="head"]'); a.page.click('[data-wear="sunhat"]'); assert a.page.locator('[data-undowear]').count() == 0  # Undo ends once she dresses again
    assert a.errors == []

def test_favorites(make_app):
    a = mochi(make_app); a.js(OWN); wardrobe(a, 'head')
    assert a.page.locator('[data-wtab="favs"]').count() == 0
    a.page.click('[data-fav="tiara"]'); assert a.js('S.pet.favorites') == ['tiara']
    a.page.click('[data-wtab="favs"]'); assert a.page.locator('[data-wear]').count() == 1
    a.page.click('[data-wear="tiara"]'); assert a.js('S.pet.wear.head') == 'tiara'
    a.page.click('[data-fav="tiara"]'); assert a.js('S.pet.favorites') == [] and a.errors == []

def test_sets_only_use_owned_pieces_and_link_to_the_boutique(make_app):
    a = mochi(make_app); a.js(OWN + "; S.coins = 0; save(); 0"); wardrobe(a, 'sets')
    assert a.page.locator('[data-wearset="space"]').count() == 0  # owns none of it
    a.page.click('[data-wearset="fairy"]'); assert a.js('S.pet.wear') == {'head': 'fcrown', 'wings': 'fwings', 'friend': 'bfly'}
    assert '2 more pieces' in a.page.inner_text('#petsay')
    a.page.click('[data-shopset="fairy"]'); assert a.js('M.view') == 'boutique'
    shown = a.js("[...document.querySelectorAll('[data-bitem]')].map(e => e.dataset.bitem.split(':')[1])")
    assert sorted(shown) == sorted(a.js("OUTFIT_SETS.find(s => s.id === 'fairy').items"))
    a.page.click('[data-bitem="acc:daisychain"]'); assert a.page.is_disabled('[data-buy="acc:daisychain"]')  # still bought one at a time, at its own price
    assert a.js('S.coins') == 0 and 'daisychain' not in a.js('S.owned.acc') and a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_outfits_fit(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); a.js(OWN)
    for tab in ['outfits', 'sets']:
        wardrobe(a, tab); a.js("window.scrollTo(0, 0)")
        assert in_view(a, '.pethead .menubtn', W, H) and a.js('document.documentElement.scrollWidth <= innerWidth + 1'), tab
    a.page.click('[data-wtab="outfits"]'); a.page.click('[data-outfit="save"]'); a.page.locator('[data-outfit="del:0"]').scroll_into_view_if_needed()
    for sel in ['[data-outfit="wear:0"]', '[data-outfit="rename:0"]', '[data-outfit="del:0"]']: assert in_view(a, sel, W, H), sel
    assert a.errors == []
