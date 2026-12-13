// SHOP-02: saved outfits, favorites, take-all-off with undo and themed sets never buy or lose anything.
const test = require('node:test'), assert = require('node:assert');
const L = require('./load.js').load();
const js = o => JSON.stringify(o), srt0 = o => js(Object.keys(o).sort().map(k => [k, o[k]]));
function kid() { const s = L.freshState(); s.pet.created = true; s.owned.acc = ['tiara', 'pearls', 'bow', 'fwings', 'bfly', 'cape']; s.owned.colors = ['mint', 'rose']; s.pet.wear = { head: 'tiara', neck: 'pearls', wings: 'fwings' }; s.pet.color = 'rose'; return s; }

test('every set uses real pieces, one per slot, all still sold one at a time; no bundles', () => {
  assert.strictEqual(L.OUTFIT_SETS.length, 7);
  for (const st of L.OUTFIT_SETS) { const slots = st.items.map(id => L.PET_ACC.find(a => a.id === id)); assert.ok(slots.every(Boolean), st.id);
    assert.strictEqual(new Set(slots.map(a => a.slot)).size, slots.length, st.id + ' one per slot');
    for (const a of slots) { assert.ok(!a.reward && a.price > 0, `${a.id} is in the Boutique`); }
    assert.strictEqual(st.price, undefined, 'no set price'); }
});

test('save, wear, rename and delete outfits without touching what she owns', () => {
  const s = kid(), own = js(s.owned), coins = s.coins;
  const o = L.saveOutfit(s); assert.strictEqual(o.name, 'Outfit 1'); assert.strictEqual(js(o.wear), js({ head: 'tiara', neck: 'pearls', wings: 'fwings' })); assert.strictEqual(o.color, 'rose');
  s.pet.wear = { head: 'bow' }; s.pet.color = 'mint';
  assert.strictEqual(js(L.wearOutfit(s, 0).missing), '[]'); assert.strictEqual(js(s.pet.wear), js(o.wear)); assert.strictEqual(s.pet.color, 'rose');
  assert.ok(L.renameOutfit(s, 0, ' Ball gown ')); assert.strictEqual(s.pet.outfits[0].name, 'Ball gown'); assert.ok(!L.renameOutfit(s, 0, '  '));
  for (let k = 1; k < 6; k++) assert.ok(L.saveOutfit(s)); assert.strictEqual(L.saveOutfit(s), null, 'six at most');
  assert.ok(L.deleteOutfit(s, 0)); assert.strictEqual(s.pet.outfits.length, 5); assert.strictEqual(js(s.owned), own); assert.strictEqual(s.coins, coins);
});

test('a missing piece is never put on', () => {
  const s = kid(); L.saveOutfit(s); s.pet.outfits[0].wear.face = 'shades'; s.pet.outfits[0].color = 'gold';
  const r = L.wearOutfit(s, 0); assert.strictEqual(js(r.missing), js(['shades'])); assert.strictEqual(s.pet.wear.face, undefined); assert.strictEqual(s.pet.color, 'rose');
  assert.strictEqual(L.wearOutfit(s, 9), null);
});

test('take everything off, then undo', () => {
  const s = kid(), was = L.takeAllOff(s); assert.strictEqual(js(s.pet.wear), '{}'); L.putBack(s, was); assert.strictEqual(js(s.pet.wear), js({ head: 'tiara', neck: 'pearls', wings: 'fwings' }));
});

test('favorites are owned pieces only, toggled', () => {
  const s = kid(); assert.ok(L.toggleFavorite(s, 'bow')); assert.strictEqual(js(s.pet.favorites), js(['bow'])); assert.ok(!L.toggleFavorite(s, 'crown')); L.toggleFavorite(s, 'bow'); assert.strictEqual(js(s.pet.favorites), '[]');
});

test('wearing a set puts on only what she owns and lists the rest', () => {
  const s = kid(); s.pet.wear = { face: 'shades' };
  const r = L.wearSet(s, 'princess'); assert.ok(r.ok); assert.strictEqual(js(r.missing), js(['tutu', 'heartaura'])); assert.strictEqual(s.pet.wear.head, 'tiara'); assert.strictEqual(s.pet.wear.body, undefined); assert.strictEqual(s.pet.wear.face, 'shades');
  const none = L.wearSet(s, 'space'); assert.ok(!none.ok); assert.strictEqual(js(s.pet.wear.head), js('tiara'));
});

test('outfits, favorites, fur and buddy survive a reload; bad entries are dropped; old saves load', () => {
  const s = kid(); s.pet.wear.friend = 'bfly'; L.saveOutfit(s, 'Party'); L.toggleFavorite(s, 'cape');
  const back = L.normalize(JSON.parse(js(s)), { strict: true }); assert.strictEqual(back.issues.length, 0, back.issues.join());
  assert.strictEqual(back.state.pet.outfits.length, 1); assert.strictEqual(srt0(back.state.pet.outfits[0].wear), srt0(s.pet.outfits[0].wear)); assert.strictEqual(js(back.state.pet.favorites), js(['cape']));
  const srt = o => js(Object.keys(o).sort().map(k => [k, o[k]])); assert.strictEqual(srt(back.state.pet.wear), srt(s.pet.wear)); assert.strictEqual(back.state.pet.color, 'rose');
  const bad = JSON.parse(js(s)); bad.pet.outfits.push({ name: 'x', wear: { head: 'pearls', face: 'zzz' }, color: 'plaid' }); bad.pet.favorites = ['cape', 'crown', 'cape'];
  const f = L.normalize(bad).state; assert.strictEqual(js(f.pet.outfits[1]), js({ name: 'x', wear: {}, color: 'mint' })); assert.strictEqual(js(f.pet.favorites), js(['cape']));
  const old = JSON.parse(js(s)); delete old.pet.outfits; delete old.pet.favorites; const o = L.normalize(old, { strict: true });
  assert.strictEqual(o.issues.length, 0); assert.strictEqual(js(o.state.pet.outfits), '[]');
});
