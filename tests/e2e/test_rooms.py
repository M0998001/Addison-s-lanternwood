# HOME-01: decorating every room, free looks, saved rooms, and furniture that does something.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view, boxes, overlaps

OWN = "S.owned.furniture = ['lamp', 'bed', 'plant', 'mirror', 'bookshelf', 'sofa', 'fountain', 'playhouse', 'mushlamp']; S.pet.room = {floorL: 'bed', wallR: 'lamp'}; save(); 0"
def deco(a, room):
    visit(a, room); a.page.click(f'[data-deco="{room}"]'); assert a.js('M.view') == 'decorate' and a.js('M.deco') == room
def reload(a):
    a.page.reload(); a.page.wait_for_timeout(500); a.page.click('[data-go="pet"]')

def test_tap_to_place_moves_furniture_between_rooms(make_app):
    a = mochi(make_app); a.js(OWN)
    deco(a, 'kitchen'); assert 'Decorate the Kitchen' in a.page.inner_text('.decobox')
    assert 'In the Bedroom' in a.page.inner_text('[data-decopick="bed"]')
    a.page.click('[data-decopick="bed"]'); assert a.page.locator('.rslot.target').count() == 3
    a.page.click('[data-rslot="floorR"]')
    assert a.js('S.pet.rooms.kitchen') == {'floorR': 'bed'} and 'floorL' not in a.js('S.pet.room')
    a.page.click('[data-rslot="wallL"]'); a.page.click('.modal [data-m="mirror"]'); assert a.js('S.pet.rooms.kitchen.wallL') == 'mirror'
    a.page.click('[data-decopick="bed"]'); a.page.click('[data-decoaway="bed"]'); assert a.js("furnitureWhere(S, 'bed')") is None and 'bed' in a.js('S.owned.furniture')
    a.page.click('.psub .backbtn'); assert a.js('M.view') == 'kitchen'
    reload(a); assert a.js('S.pet.rooms.kitchen') == {'wallL': 'mirror'} and a.js('S.pet.room') == {'wallR': 'lamp'}
    placed = a.js("DECO_ROOMS.flatMap(r => Object.values(roomSpots(S, r)))"); assert len(placed) == len(set(placed))
    assert a.js('S.coins') == 300 and a.errors == []

def test_walls_floors_and_themes_keep_furniture(make_app):
    a = mochi(make_app); a.js(OWN); deco(a, 'bedroom')
    a.page.click('[data-decotab="look"]'); a.page.click('[data-look="wall:stripes"]'); a.page.click('[data-look="floor:wood"]')
    assert a.page.locator('#stage .rlook.wall-stripes').count() == 1 and a.page.locator('#stage .rlook.floor-wood').count() == 1
    a.page.click('[data-decotab="theme"]'); a.page.click('[data-theme="starry"]')
    assert a.js('S.pet.looks.bedroom') == {'wall': 'stars', 'floor': 'rug'} and a.js('S.pet.room') == {'floorL': 'bed', 'wallR': 'lamp'}
    reload(a); assert a.js('S.pet.looks.bedroom.wall') == 'stars' and a.js('S.coins') == 300
    visit(a, 'garden'); a.page.click('[data-deco="garden"]'); assert a.page.locator('[data-decotab="look"]').count() == 0  # the garden has no walls
    assert a.errors == []

def test_saved_rooms(make_app):
    a = mochi(make_app); a.js(OWN); deco(a, 'bedroom'); a.page.click('[data-decotab="saved"]')
    a.page.click('[data-preset="save"]'); assert a.js('S.pet.roomPresets.bedroom.length') == 1
    a.page.click('[data-decotab="furniture"]'); a.page.click('[data-decopick="sofa"]'); a.page.click('[data-rslot="floorL"]')
    assert a.js('S.pet.room.floorL') == 'sofa'
    a.page.click('[data-decotab="saved"]'); a.page.click('[data-preset="load:0"]'); assert a.js('S.pet.room') == {'floorL': 'bed', 'wallR': 'lamp'}
    a.page.click('[data-preset="rename:0"]'); a.page.fill('#presetname', 'Sleepy room'); a.page.click('.modal [data-m="ok"]')
    assert 'Sleepy room' in a.page.inner_text('.presets')
    a.page.click('[data-preset="save"]'); a.page.click('[data-preset="save"]'); assert a.page.is_disabled('[data-preset="save"]')
    a.page.click('[data-preset="del:2"]'); a.page.click('.modal [data-m="yes"]'); assert a.js('S.pet.roomPresets.bedroom.length') == 2
    reload(a); assert a.js('S.pet.roomPresets.bedroom[0].name') == 'Sleepy room' and len(a.js('S.owned.furniture')) == 9 and a.errors == []

def test_furniture_and_built_ins_do_things(make_app):
    a = mochi(make_app); a.js(OWN + "; placeItem(S, 'bedroom', 'wallL', 'mirror'); placeItem(S, 'garden', 'hillL', 'fountain'); save(); 0")
    visit(a, 'bedroom')
    a.page.click('[data-furn="lamp"]'); assert a.js('M.dark.bedroom') and a.page.locator('#stage .rdark').count() == 1
    a.page.click('[data-furn="lamp"]'); assert not a.js('M.dark.bedroom')
    a.page.click('[data-furn="mirror"]'); assert 'Look at me' in a.page.inner_text('#petsay') or 'Hello, me' in a.page.inner_text('#petsay')
    a.page.wait_for_timeout(1500); a.page.click('[data-fixture="bedroom"]'); assert a.js('M.sleeping')  # the bed: nap
    visit(a, 'kitchen'); a.page.click('[data-fixture="kitchen"]'); assert a.js('M.act.kind') == 'cook'
    a.page.click('[data-act=cancelcare]'); visit(a, 'bathroom'); a.page.click('[data-fixture="bathroom"]'); assert a.js('M.act.kind') == 'wash'
    a.page.click('[data-act=cancelcare]'); visit(a, 'playroom'); a.page.click('[data-fixture="playroom"]'); assert a.js('M.act.kind') == 'play' and a.page.locator('[data-picktoy]').count() >= 1
    a.page.click('[data-act=cancelcare]'); visit(a, 'garden'); a.page.click('[data-furn="fountain"]'); assert 'fountain' in a.page.inner_text('#petsay').lower() or 'rainbow' in a.page.inner_text('#petsay')
    assert a.errors == []

def test_old_bedroom_layout_still_loads(make_app):
    a = mochi(make_app); a.js("S.owned.furniture = ['lamp', 'bed']; S.pet.room = {floorL: 'bed', wallR: 'lamp'}; delete S.pet.rooms; delete S.pet.looks; delete S.pet.roomPresets; localStorage.setItem('lanternwood_save_v1', JSON.stringify(S)); 0")
    reload(a); assert a.js('S.pet.room') == {'floorL': 'bed', 'wallR': 'lamp'} and a.js('S.pet.rooms') == {}
    visit(a, 'bedroom'); assert a.page.locator('[data-furn="bed"]').count() == 1 and a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_decorating_fits(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); a.js(OWN)
    for room in ['bedroom', 'kitchen', 'garden']:
        deco(a, room); a.js("window.scrollTo(0, 0)")
        assert in_view(a, '[data-decotab="furniture"]', W, H) and a.js('document.documentElement.scrollWidth <= innerWidth + 1')
        bs = boxes(a, '#stage .rslot'); assert not overlaps(bs), room
        for b in bs: assert b[2] - b[0] >= 43.5 and b[3] - b[1] >= 43.5, (room, b)
        a.page.click('.psub .backbtn')
    assert a.errors == []
