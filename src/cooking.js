// ---------- COOK-01: kitchen cooking with real steps (rules only, no DOM) ----------
// Two ways to cook in the Kitchen: Free Cooking (pick 2–3 things, then that dish's own steps) and Recipe Challenge
// (follow a recipe card, counting the ingredients). Every recipe has its own steps: wash, cut, measure, pour,
// mix, pretend cooking (stove, oven, blender), decorate, then serve to Mochi. Nothing can fail and nothing costs anything.
// The step engine is the Café's (minigames.js): a kitchen dish is a café "day" with one order, for Mochi.
const KITCHEN_FLOWS = {
  smoothie: [['wash', 'strawberry'], ['slice', 'banana', 3], ['pour', 'milk', 0.5], ['blend']],
  berrybowl: [['wash', 'strawberry'], ['wash', 'blueberry'], ['slice', 'strawberry', 2], ['decorate', 'blueberry', 5]],
  oatmeal: [['measure', 'oats', 2], ['pour', 'milk', 0.75], ['warm'], ['stir', null, 3], ['decorate', 'honey', 3]],
  chocobanana: [['slice', 'banana', 4], ['warm', 'chocolate'], ['decorate', 'chocolate', 4]],
  honeyapple: [['wash', 'apple'], ['slice', 'apple', 4], ['decorate', 'honey', 4]],
  sunsalad: [['wash', 'carrot'], ['wash', 'apple'], ['slice', 'carrot', 3], ['slice', 'apple', 3], ['stir', null, 2]],
  parfait: [['wash', 'blueberry'], ['measure', 'oats', 2], ['decorate', 'blueberry', 4], ['decorate', 'honey', 2]],
  cheeseplate: [['wash', 'apple'], ['slice', 'apple', 4], ['slice', 'cheese', 4]],
  muffin: [['wash', 'carrot'], ['measure', 'oats', 3], ['stir', null, 3], ['bake'], ['decorate', 'carrot', 3]],
  cocoa: [['pour', 'milk', 1], ['measure', 'chocolate', 2], ['warm'], ['stir', null, 3]],
  mystery: [['stir', null, 3], ['warm']],
};
const COOK_STEP_ICONS = { gather: '🧺', wash: '💧', slice: '🔪', measure: '🥄', pour: '🥛', stir: '🥣', blend: '🌀', warm: '🍳', bake: '♨️', decorate: '✨', serve: '🍽️' };
// The scrubs a wash needs, and the presses of the blender.
const COOK_WASH = 3, COOK_BLEND = 3;
const COOK_FILLS = [0.25, 0.5, 0.75, 1];
// Builds the one-order "day" for a dish. mode 'free': the picks are already in the bowl. mode 'challenge': gather
// first, with how many of each (1–3, for counting) and, for a second try, a different fraction to pour.
function makeKitchenDish(rid, mode = 'free', seed = 1) {
  const r = RECIPES.find(x => x.id === rid) || (rid === 'mystery' ? MYSTERY_DISH : null); if (!r || !KITCHEN_FLOWS[rid]) return null;
  const rnd = bubRng(seed * 19 + rid.length), items = {};
  for (const id of r.needs) items[id] = mode === 'challenge' ? 1 + Math.floor(rnd() * 3) : 1;
  const steps = (mode === 'challenge' ? [{ k: 'gather' }] : []).concat(KITCHEN_FLOWS[rid].map(([k, item, n]) =>
    k === 'pour' ? { k, item, fill: mode === 'challenge' && seed % 2 ? COOK_FILLS[Math.floor(rnd() * COOK_FILLS.length)] : n }
      : k === 'wash' ? { k, item, n: COOK_WASH } : k === 'blend' ? { k, n: COOK_BLEND } : k === 'warm' || k === 'bake' ? { k, item } : { k, item, n }), [{ k: 'serve' }]);
  return { layout: 0, mode, kitchen: true, orders: [{ who: 'mochi', recipe: rid, items, steps }], at: 0, step: 0, got: mode === 'challenge' ? {} : Object.assign({}, items), progress: 0, mistakes: 0, served: 0 };
}
// Tapping steps: one tap = one cut, scrub, spoonful, stir, blender press or topping. True when the step is done.
const COOK_TAP_STEPS = ['slice', 'stir', 'decorate', 'wash', 'measure', 'blend'];
function kitchenTap(d) { const st = cafeStep(d); if (!st || !COOK_TAP_STEPS.includes(st.k)) return false; d.progress = Math.min(cafeNeed(st), d.progress + 1); return d.progress >= cafeNeed(st); }
// The next ingredient a hint points at while gathering (null when nothing is missing).
function kitchenHint(d) { const o = cafeOrder(d); return o ? (Object.keys(o.items).find(id => (d.got[id] || 0) < o.items[id]) || null) : null; }
// Mystery Mix gets a name of its own from what went in, so every mix is its own dish.
const MIX_NAMES = { strawberry: 'Berry', blueberry: 'Blueberry', banana: 'Banana', apple: 'Apple', carrot: 'Carrot', honey: 'Honey', oats: 'Oaty', milk: 'Creamy', chocolate: 'Choco', cheese: 'Cheesy' };
const MIX_KINDS = ['Surprise', 'Swirl', 'Stew', 'Crumble', 'Mash', 'Medley'];
function mixName(picks) { const p = picks.slice().sort(), k = p.reduce((n, id) => n + id.length, 0); return `${MIX_NAMES[p[0]] || 'Mochi'}-${MIX_NAMES[p[p.length - 1]] || 'Mochi'} ${MIX_KINDS[k % MIX_KINDS.length]}`; }
