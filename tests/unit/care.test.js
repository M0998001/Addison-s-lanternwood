// CARE-01: activities move the meters a bounded amount; never below the floor, never above 100, never with time.
const test = require('node:test'), assert = require('node:assert');
const L = require('./load.js').load();
const fresh = () => { const s = L.freshState(); s.pet.created = true; return s; };

test('an adventure: fullness −10, play +15, sparkle −10, energy −15, and no care XP', () => {
  const s = fresh(); Object.assign(s.pet.care, { fullness: 80, playfulness: 60, cleanliness: 80, energy: 90 }); const xp = s.pet.xp;
  const r = L.careAction(s, 'adventure', { day: '2026-12-12' });
  assert.ok(r.ok); assert.strictEqual(JSON.stringify(r.changes), JSON.stringify({ fullness: -10, playfulness: 15, cleanliness: -10, energy: -15 }));
  assert.strictEqual(JSON.stringify(s.pet.care), JSON.stringify({ fullness: 70, playfulness: 75, cleanliness: 70, energy: 75 }));
  assert.strictEqual(s.pet.xp, xp); assert.strictEqual(r.xp, 0);
});

test('meters stay between 40 and 100 however many adventures in a row', () => {
  const s = fresh();
  for (let k = 0; k < 50; k++) { L.careAction(s, 'adventure', { day: '2026-12-12' }); for (const v of Object.values(s.pet.care)) assert.ok(v >= L.CARE_FLOOR && v <= 100); }
  assert.strictEqual(s.pet.care.fullness, 40); assert.strictEqual(s.pet.care.playfulness, 100);
  const r = L.careAction(s, 'adventure', { day: '2026-12-12' }); assert.strictEqual(L.careChangeList(r.changes).length, 0, 'nothing moves at the limits');
});

test('feed, bath and nap restore; basic care stays free; daily care XP caps still hold', () => {
  const s = fresh(); for (let k = 0; k < 5; k++) L.careAction(s, 'adventure', { day: '2026-12-12' });
  const coins = s.coins, food = JSON.stringify(s.inv.food);
  assert.ok(L.careAction(s, 'feed', { day: '2026-12-12' }).changes.fullness > 0);
  assert.ok(L.careAction(s, 'wash', { day: '2026-12-12' }).changes.cleanliness > 0);
  assert.ok(L.careAction(s, 'rest', { day: '2026-12-12' }).changes.energy > 0);
  assert.strictEqual(s.coins, coins); assert.strictEqual(JSON.stringify(s.inv.food), food);
  const xp = s.pet.xp; L.careAction(s, 'feed', { day: '2026-12-12' }); assert.strictEqual(s.pet.xp, xp, 'feed XP once a day');
});

test('the change list names each moved meter with its sign', () => {
  assert.strictEqual(JSON.stringify(L.careChangeList({ fullness: -10, playfulness: 15, energy: 0 })), JSON.stringify([['🍎', 'Tummy', -10], ['🎈', 'Play', 15]]));
  assert.strictEqual(L.careChangeList(undefined).length, 0);
});

test('nothing changes with time away: loading a save from long ago keeps every meter', () => {
  const s = fresh(); Object.assign(s.pet.care, { fullness: 41, playfulness: 99, cleanliness: 55, energy: 70 });
  s.pet.daily = { day: '2020-1-1', xp: 30, counts: { adventure: 3, feed: 1 } };
  const back = L.normalize(JSON.parse(JSON.stringify(s))).state;
  assert.strictEqual(JSON.stringify(back.pet.care), JSON.stringify(s.pet.care)); assert.strictEqual(back.pet.daily.counts.adventure, 3);
});

// CARE-02
test('reactions cover playing, exploring, feeding, bathing and learning, and every line is warm', () => {
  for (const k of ['cuddle', 'feed', 'cook', 'wash', 'brush', 'play', 'rest', 'explore', 'learn']) assert.ok(L.MOCHI_REACT[k] && L.MOCHI_REACT[k].say.length >= 2 && L.MOCHI_REACT[k].anim, k);
  const guilt = /\b(sad|lonely|miss(ed)?|forgot|hungry|starv|dirty|smelly|bored|cry|ignored?|neglect|why didn't|left me|tired of you)\b/i;
  for (const r of Object.values(L.MOCHI_REACT)) for (const line of r.say) assert.ok(!guilt.test(line), line);
  const S = L.freshState(); for (const c of [[41, 41, 41, 41], [100, 100, 100, 100]]) { [S.pet.care.fullness, S.pet.care.playfulness, S.pet.care.cleanliness, S.pet.care.energy] = c; assert.ok(!guilt.test(L.petMoodLine(S.pet))); }
});

test('open eyes can blink; drawings without open eyes are untouched', () => {
  for (let st = 1; st <= 5; st++) {
    assert.ok(L.mochiSvg(st, 'idle', 'mint').includes('class="mochi-eyes"'), 'idle ' + st);
    assert.ok(!L.mochiSvg(st, 'sleep', 'mint').includes('mochi-eyes'), 'sleep ' + st);
  }
  assert.ok(L.mochiSvg(2, 'curious', 'rose').includes('class="mochi-eyes"'));
});
