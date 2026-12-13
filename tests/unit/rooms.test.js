// HOME-01: decorating every room without losing or copying furniture.
const test = require('node:test'), assert = require('node:assert');
const L = require('./load.js').load();
const js = o => JSON.stringify(o);
function home() { const s = L.freshState(); s.owned.furniture = ['lamp', 'bed', 'plant', 'sofa', 'mirror']; s.pet.room = { floorL: 'bed', wallR: 'lamp' }; return s; }
const placed = s => L.DECO_ROOMS.flatMap(r => Object.values(L.roomSpots(s, r)));

test('every room has big, separate spots inside the picture', () => {
  for (const r of L.DECO_ROOMS) { const sp = L.ROOM_SPOTS[r]; assert.ok(sp.length >= 2, r);
    for (const a of sp) { assert.ok(a.x > 5 && a.x < 95 && a.y > 10 && a.y < 92 && a.size >= 10, `${r}.${a.id}`); for (const b of sp) if (a !== b) assert.ok(Math.hypot(a.x - b.x, (a.y - b.y) * 0.6) > 12, `${r} ${a.id}/${b.id} apart`); } }
  assert.strictEqual(L.ROOM_SPOTS.bedroom, L.ROOM_SLOTS, 'the bedroom keeps its original spots');
});

test('placing moves a piece (never a copy); put away keeps it owned', () => {
  const s = home();
  assert.ok(L.placeItem(s, 'kitchen', 'floorR', 'bed'));
  assert.strictEqual(s.pet.room.floorL, undefined); assert.strictEqual(L.roomSpots(s, 'kitchen').floorR, 'bed');
  assert.strictEqual(js(L.furnitureWhere(s, 'bed')), js({ room: 'kitchen', spot: 'floorR' }));
  assert.ok(L.placeItem(s, 'garden', 'hillL', 'bed')); assert.strictEqual(L.roomSpots(s, 'kitchen').floorR, undefined);
  assert.strictEqual(placed(s).filter(x => x === 'bed').length, 1);
  assert.ok(L.placeItem(s, 'garden', 'hillL', null)); assert.strictEqual(L.furnitureWhere(s, 'bed'), null); assert.ok(s.owned.furniture.includes('bed'));
  assert.ok(!L.placeItem(s, 'kitchen', 'floorR', 'fountain'), 'not owned'); assert.ok(!L.placeItem(s, 'kitchen', 'nope', 'bed')); assert.ok(!L.placeItem(s, 'attic', 'floorR', 'bed'));
  assert.ok(L.placeFurniture(s, 'floorR', 'plant') && s.pet.room.floorR === 'plant', 'the old bedroom call still works');
});

test('walls, floors and themes are free looks for indoor rooms only', () => {
  const s = home(), coins = s.coins;
  assert.ok(L.setRoomLook(s, 'kitchen', { wall: 'stripes' })); assert.strictEqual(js(L.roomLook(s, 'kitchen')), js({ wall: 'stripes', floor: 'plain' }));
  assert.ok(L.applyTheme(s, 'bedroom', 'starry')); assert.strictEqual(js(L.roomLook(s, 'bedroom')), js({ wall: 'stars', floor: 'rug' }));
  assert.ok(!L.setRoomLook(s, 'garden', { wall: 'sunny' })); assert.ok(!L.setRoomLook(s, 'kitchen', { wall: 'lava' })); assert.ok(!L.applyTheme(s, 'kitchen', 'nope'));
  const before = js(placed(s)); L.applyTheme(s, 'bedroom', 'candy'); assert.strictEqual(js(placed(s)), before, 'a theme never moves furniture');
  assert.ok(L.applyTheme(s, 'kitchen', 'classic')); assert.strictEqual(s.pet.looks.kitchen, undefined); assert.strictEqual(s.coins, coins);
});

test('saved rooms: save, load (moving pieces back), rename, delete; at most 3; missing pieces just leave a gap', () => {
  const s = home(); L.applyTheme(s, 'bedroom', 'ocean');
  const pr = L.saveRoomPreset(s, 'bedroom'); assert.strictEqual(pr.name, 'Room 1'); assert.strictEqual(js(pr.slots), js({ floorL: 'bed', wallR: 'lamp' })); assert.strictEqual(pr.wall, 'sky');
  L.placeItem(s, 'playroom', 'floorR', 'bed'); L.placeItem(s, 'bedroom', 'wallR', 'mirror'); L.applyTheme(s, 'bedroom', 'classic');
  assert.ok(L.loadRoomPreset(s, 'bedroom', 0));
  assert.strictEqual(js(s.pet.room), js({ floorL: 'bed', wallR: 'lamp' })); assert.strictEqual(L.roomSpots(s, 'playroom').floorR, undefined, 'moved back, not copied');
  assert.strictEqual(L.furnitureWhere(s, 'mirror'), null); assert.ok(s.owned.furniture.includes('mirror')); assert.strictEqual(L.roomLook(s, 'bedroom').wall, 'sky');
  assert.ok(L.renameRoomPreset(s, 'bedroom', 0, '  Night room ')); assert.strictEqual(s.pet.roomPresets.bedroom[0].name, 'Night room'); assert.ok(!L.renameRoomPreset(s, 'bedroom', 0, '   '));
  assert.ok(L.saveRoomPreset(s, 'bedroom')); assert.ok(L.saveRoomPreset(s, 'bedroom')); assert.strictEqual(L.saveRoomPreset(s, 'bedroom'), null);
  s.pet.roomPresets.bedroom[1].slots = { floorL: 'fountain' }; L.loadRoomPreset(s, 'bedroom', 1); assert.strictEqual(js(s.pet.room), js({}), 'an item she does not own is never placed');
  assert.ok(L.deleteRoomPreset(s, 'bedroom', 0)); assert.strictEqual(s.pet.roomPresets.bedroom.length, 2); assert.strictEqual(js(s.owned.furniture), js(['lamp', 'bed', 'plant', 'sofa', 'mirror']));
  const g = L.saveRoomPreset(s, 'garden'); assert.strictEqual(g.wall, undefined);
});

test('saves: rooms, looks and presets survive a reload; bad or doubled entries are dropped, old saves still load', () => {
  const s = home(); s.pet.created = true; L.placeItem(s, 'kitchen', 'floorR', 'plant'); L.applyTheme(s, 'kitchen', 'forest'); L.saveRoomPreset(s, 'kitchen', 'Green');
  const back = L.normalize(JSON.parse(js(s)), { strict: true });
  assert.strictEqual(back.issues.length, 0, back.issues.join()); assert.strictEqual(js(back.state.pet.rooms), js({ kitchen: { floorR: 'plant' } }));
  assert.strictEqual(js(back.state.pet.looks), js({ kitchen: { wall: 'mint', floor: 'grassy' } })); assert.strictEqual(back.state.pet.roomPresets.kitchen[0].name, 'Green');
  const bad = JSON.parse(js(s)); bad.pet.rooms = { kitchen: { floorR: 'bed', wallL: 'fountain' }, attic: { x: 'lamp' } }; bad.pet.looks = { kitchen: { wall: 'lava', floor: 'wood' } };
  const fixed = L.normalize(bad).state;
  assert.strictEqual(js(fixed.pet.rooms), js({}), 'bed is already in the bedroom; fountain not owned'); assert.strictEqual(js(fixed.pet.looks), js({})); assert.strictEqual(fixed.pet.room.floorL, 'bed');
  const old = JSON.parse(js(s)); delete old.pet.rooms; delete old.pet.looks; delete old.pet.roomPresets;
  const o = L.normalize(old, { strict: true }); assert.strictEqual(o.issues.length, 0); assert.strictEqual(js(o.state.pet.room), js({ floorL: 'bed', wallR: 'lamp' }));
});

test('every piece of furniture does something when tapped, and each indoor room has a built-in', () => {
  for (const f of L.MOCHI_FURNITURE) assert.ok(L.FURNITURE_TAP[f.id], f.id);
  for (const r of ['bedroom', 'kitchen', 'bathroom', 'playroom']) assert.ok(L.ROOM_FIXTURES[r], r);
});
