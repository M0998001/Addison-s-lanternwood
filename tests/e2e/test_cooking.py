# COOK-01: Free cooking and Recipe challenge in the Kitchen, with each recipe's own steps.
import pytest
from test_release20 import SIZES, mochi, visit, box, in_view
from cookhelp import cook_through

def challenge(a, rid):
    visit(a, 'kitchen'); a.page.click('[data-act=cook]'); a.page.click('[data-kact=challenge]'); a.page.click(f'[data-krecipe="{rid}"]')

@pytest.mark.parametrize('rid', ['smoothie', 'berrybowl', 'oatmeal', 'chocobanana', 'honeyapple', 'sunsalad', 'parfait', 'cheeseplate', 'muffin', 'cocoa'])
def test_every_recipe_cooks_its_own_way(make_app, rid):
    a = mochi(make_app); a.js("S.coins = 0; S.pet.recipes = []; save(); 0"); food = a.js('JSON.stringify(S.inv.food)')
    challenge(a, rid); kinds = [s['k'] for s in a.js('cafeOrder(M.act.d).steps')]
    assert kinds[0] == 'gather' and kinds[-1] == 'serve' and kinds[1:-1] == [f[0] for f in a.js(f'KITCHEN_FLOWS.{rid}')]
    assert 'Secret recipe' not in a.page.inner_text('.carebox') and a.js('M.act.secret')
    cook_through(a)
    assert a.js('M.act.stage') == 'done' and a.js('S.pet.recipes') == [rid] and 'New recipe' in a.page.inner_text('.carebox')
    fed = a.js('S.pet.fedCount'); a.page.click('[data-act=serve]'); a.page.wait_for_timeout(200)
    assert a.js('S.pet.fedCount') == fed + 1 and a.js('S.coins') == 0 and a.js('JSON.stringify(S.inv.food)') == food and a.errors == []

def test_challenge_counting_wrong_items_hints_and_speech(make_app):
    a = mochi(make_app); a.js("S.pet.recipes = ['oatmeal']; save(); 0")
    challenge(a, 'muffin'); assert a.js('M.act.secret')
    assert '❓' in a.page.inner_text('.cneeds') and '🥕' in a.page.inner_text('.cneeds')  # only the first ingredient is shown
    a.page.click('[data-kid="cheese"]'); assert 'no cheese' in a.page.inner_text('#kmsg') and a.js('M.act.d.got.cheese') is None
    a.page.click('[data-kact=hint]'); assert a.page.locator('.cing.glow').count() == 1 and a.js("document.querySelector('.cing.glow').dataset.kid") == 'carrot'
    n = a.js('cafeOrder(M.act.d).items.carrot')
    for _ in range(n): a.page.click('[data-kid="carrot"]')
    a.page.click('[data-kid="carrot"]'); assert 'enough' in a.page.inner_text('#kmsg')
    cook_through(a, upto='measure'); assert 'Scoop 3 spoons of oats' in a.page.inner_text('#kmsg')
    a.page.click('.cwork [data-kact=tap]'); assert '1 of 3 spoons' in a.page.inner_text('.cwork')
    cook_through(a, upto='stir')
    b = box(a, '#kstir'); cx, cy, r = b['x'] + b['w'] / 2, b['y'] + b['h'] / 2, min(b['w'], b['h']) / 3  # stir in circles
    import math; m = a.page.mouse; m.move(cx + r, cy); m.down()
    for t in range(1, 50): m.move(cx + r * math.cos(t * math.pi / 12), cy + r * math.sin(t * math.pi / 12))
    m.up(); assert a.js('M.act.d.progress') >= 2 or a.js('M.act.ready')
    cook_through(a); assert a.js("S.pet.recipes") == ['oatmeal', 'muffin'] and a.errors == []

def test_pour_to_a_fraction_line(make_app):
    a = mochi(make_app); challenge(a, 'cocoa'); cook_through(a, upto='pour')
    fill = a.js('cafeStep(M.act.d).fill'); assert fill in (0.25, 0.5, 0.75, 1)
    for _ in range(int(fill * 8) + 1): a.page.click('[data-kact=drop]')
    a.page.click('[data-kact=check]'); assert 'Too much' in a.page.inner_text('#kmsg') and not a.js('M.act.ready')
    a.page.click('[data-kact=empty]'); assert a.js('M.act.pour') == 0
    cook_through(a, upto='measure'); assert a.errors == []

def test_cancel_at_any_step_costs_nothing_and_keeps_recipes(make_app):
    a = mochi(make_app); a.js("S.pet.recipes = ['cocoa']; save(); 0"); fed, cooked = a.js('S.pet.fedCount'), a.js('S.pet.cooked')
    for upto in ['gather', 'wash', 'slice', 'pour', 'blend']:
        challenge(a, 'smoothie'); cook_through(a, upto=upto)
        a.page.click('[data-act=cancelcare]'); assert a.js('M.act.kind') == 'feed' and a.js('M.view') == 'kitchen'
    assert a.js('S.pet.recipes') == ['cocoa'] and a.js('S.pet.fedCount') == fed and a.js('S.pet.cooked') == cooked and a.errors == []

def test_cafe_orders_from_the_kitchen(make_app):
    a = mochi(make_app); visit(a, 'kitchen'); a.page.click('[data-act=cook]'); a.page.click('[data-kact=cafe]')
    assert a.js('M.view') == 'game' and a.js('M.game.id') == 'cafe' and a.errors == []

@pytest.mark.parametrize('W,H', SIZES)
def test_cooking_fits(make_app, W, H):
    a = mochi(make_app, viewport={'width': W, 'height': H}); visit(a, 'kitchen'); a.page.click('[data-act=cook]')
    assert in_view(a, '[data-kact=challenge]', W, H)
    a.page.click('[data-kact=challenge]'); a.page.click('[data-krecipe="muffin"]')
    for upto in ['gather', 'wash', 'measure', 'stir', 'bake', 'decorate']:
        cook_through(a, upto=upto)
        sel = {'gather': '[data-kid="cheese"]', 'stir': '#kstir', 'bake': '[data-kact=heat]', 'decorate': '.cplate'}.get(upto, '.cwork [data-kact=tap]')
        a.page.locator(sel).scroll_into_view_if_needed(); assert in_view(a, sel, W, H), upto
        assert a.js('document.documentElement.scrollWidth <= innerWidth + 1'), upto
    assert a.errors == []
