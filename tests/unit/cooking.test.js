// COOK-01: every recipe has its own steps, and every recipe can be cooked to the end in both modes.
const test = require('node:test'), assert = require('node:assert');
const L = require('./load.js').load();

// Plays a kitchen dish to the end the way a child would: right ingredients, every tap, pour to the line.
function cook(d) {
  const kinds = [];
  for (let guard = 0; guard < 200; guard++) {
    const st = L.cafeStep(d); kinds.push(st.k);
    if (st.k === 'serve') return kinds;
    if (st.k === 'gather') { const o = L.cafeOrder(d); for (const [id, n] of Object.entries(o.items)) for (let k = 0; k < n; k++) L.cafeGather(d, id); }
    else if (L.COOK_TAP_STEPS.includes(st.k)) { let n = 0; while (!L.kitchenTap(d)) n++; assert.strictEqual(n + 1, L.cafeNeed(st)); }
    else if (st.k === 'pour') assert.ok(L.cafePourOk(st.fill, Math.round(st.fill * 8) / 8), 'reachable in eighths');
    L.cafeNext(d);
  }
  throw new Error('never served');
}

test('all ten recipes keep their ids and ingredients, and each has its own steps', () => {
  assert.strictEqual(L.RECIPES.length, 10);
  const flows = new Set();
  for (const r of L.RECIPES) {
    const f = L.KITCHEN_FLOWS[r.id]; assert.ok(f && f.length >= 3, r.id);
    flows.add(f.map(s => s[0] + (s[1] || '')).join('>'));
    for (const [, item] of f) if (item) assert.ok(r.needs.includes(item), `${r.id} uses ${item}`);
  }
  assert.strictEqual(flows.size, 10, 'no two recipes cook the same way');
  const kinds = new Set(Object.values(L.KITCHEN_FLOWS).flatMap(f => f.map(s => s[0])));
  for (const k of ['wash', 'slice', 'measure', 'pour', 'stir', 'blend', 'warm', 'bake', 'decorate']) assert.ok(kinds.has(k), k);
});

test('free cooking: the picks are already in the bowl; every dish (and the mystery mix) cooks to the end', () => {
  for (const id of [...L.RECIPES.map(r => r.id), 'mystery']) {
    const d = L.makeKitchenDish(id, 'free', 3); assert.ok(d, id);
    const kinds = cook(d); assert.notStrictEqual(kinds[0], 'gather'); assert.strictEqual(kinds[kinds.length - 1], 'serve');
  }
  assert.strictEqual(L.makeKitchenDish('nope', 'free'), null);
});

test('recipe challenge: gather and count first (1–3 of each); wrong things are refused', () => {
  for (let seed = 1; seed <= 40; seed++) for (const r of L.RECIPES) {
    const d = L.makeKitchenDish(r.id, 'challenge', seed), o = L.cafeOrder(d);
    assert.strictEqual(L.cafeStep(d).k, 'gather');
    for (const n of Object.values(o.items)) assert.ok(n >= 1 && n <= 3);
    const other = L.COOK_INGREDIENTS.find(i => !r.needs.includes(i.id)).id;
    assert.strictEqual(L.cafeGather(d, other), 'wrong');
    assert.strictEqual(L.kitchenHint(d), r.needs[0]);
    const kinds = cook(d); assert.strictEqual(kinds[0], 'gather');
  }
});

test('pours use quarters, halves and three quarters', () => {
  const fills = new Set(); for (let seed = 1; seed < 80; seed++) for (const id of ['smoothie', 'oatmeal', 'cocoa']) fills.add(L.cafeStep(Object.assign(L.makeKitchenDish(id, 'challenge', seed), { step: 1 })) && L.makeKitchenDish(id, 'challenge', seed).orders[0].steps.find(s => s.k === 'pour').fill);
  for (const f of [0.25, 0.5, 0.75, 1]) assert.ok(fills.has(f), f);
});

test('cooking does not touch coins, food or the recipe book by itself', () => {
  const S = L.freshState(); const before = JSON.stringify(S);
  cook(L.makeKitchenDish('muffin', 'challenge', 2)); assert.strictEqual(JSON.stringify(S), before);
});

test('mystery mixes get their own names', () => {
  const names = new Set();
  for (const a of L.COOK_INGREDIENTS) for (const b of L.COOK_INGREDIENTS) if (a.id < b.id) names.add(L.mixName([a.id, b.id]));
  assert.ok(names.size > 25); assert.strictEqual(L.mixName(['milk', 'cheese']), L.mixName(['cheese', 'milk']));
});
