// Mochi handoff P0: no decay, positive care, permanent friendship XP, safe migration.
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { load, FakeStorage } = require('./load');
const G = load();
const fx = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', `legacy_${n}.json`), 'utf8')).raw;
const LEGACY = { fresh: fx('fresh'), early: fx('early'), rich: fx('rich') };
const clone = x => JSON.parse(JSON.stringify(x));
const lesson = (subj, lvl, right, id) => ({ id: id || G.newLessonId(), subj, lvl, marks: Array.from({ length: 10 }, (_, i) => i < right) });
const DAY = '2026-12-11';

test('old saves keep everything and get the one-time welcome XP exactly once', () => {
  for (const [name, raw] of Object.entries(LEGACY)) {
    const v1 = JSON.parse(raw);
    const { state, issues } = G.loadFromRaw(raw);
    assert.deepStrictEqual(clone(issues), [], `${name}: ${issues}`);
    for (const k of ['name', 'color', 'fedCount']) assert.deepStrictEqual(state.pet[k], v1.pet[k], `${name}.pet.${k}`);
    for (const [slot, id] of Object.entries(v1.pet.wear)) if (id) assert.strictEqual(state.pet.wear[slot], id);
    assert.deepStrictEqual(clone(state.inv.food), v1.inv.food); assert.strictEqual(state.coins, v1.coins); assert.strictEqual(state.tickets, v1.tickets);
    assert.deepStrictEqual(clone(state.owned), v1.owned); assert.deepStrictEqual(clone(state.village), v1.village); assert.strictEqual(state.gallery.length, v1.gallery.length);
    const expect = Math.min(1400, 15 * state.stats.lessons) + Math.min(100, 5 * v1.pet.fedCount);
    assert.strictEqual(state.pet.xp, expect, name);
    assert.deepStrictEqual(clone(state.pet.care), { fullness: 75, playfulness: 60, cleanliness: 85, energy: 90 });
    // reload, migrate again, export/import: no new XP
    const again = G.loadFromRaw(JSON.stringify(state)).state;
    assert.strictEqual(again.pet.xp, expect);
    const b = G.parseBackup(G.backupCode(again, 'test')); assert.ok(b.ok, b.errors);
    assert.strictEqual(G.applyImport(again, b.state).pet.xp, expect);
  }
  assert.strictEqual(G.loadFromRaw(LEGACY.rich).state.pet.xp, 1400 + Math.min(100, 5 * JSON.parse(LEGACY.rich).pet.fedCount));
});

test('a fresh pet starts at 0 XP with the starting meters', () => {
  const s = G.freshState();
  assert.strictEqual(s.pet.xp, 0); assert.strictEqual(s.pet.mochiV, 1);
  assert.deepStrictEqual(clone(G.normalize(clone(s)).state.pet.care), { fullness: 75, playfulness: 60, cleanliness: 85, energy: 90 });
});

test('the store keeps an untouched copy before the Mochi update, written once', () => {
  const st = new FakeStorage(); st.setItem(G.KEYS.save, LEGACY.rich);
  const store = G.createStore(st), r = store.load();
  assert.strictEqual(st.getItem(G.KEYS.preMochi), LEGACY.rich);
  store.save(r.state); const r2 = G.createStore(st).load();
  assert.strictEqual(st.getItem(G.KEYS.preMochi), LEGACY.rich);
  assert.strictEqual(r2.state.pet.xp, r.state.pet.xp, 'reload gives no new XP');
});

test('time away changes nothing: 8 hours, overnight, 30 days', () => {
  const s = G.freshState(); s.pet.xp = 250; s.pet.care = { fullness: 41, playfulness: 100, cleanliness: 55, energy: 70 };
  for (const hrs of [8, 16, 24 * 30]) {
    const old = clone(s); old.pet.lastTick = Date.now() - hrs * 36e5; old.updated = Date.now() - hrs * 36e5;
    const back = G.loadFromRaw(JSON.stringify(old)).state;
    assert.strictEqual(back.pet.xp, 250); assert.deepStrictEqual(clone(back.pet.care), clone(s.pet.care));
  }
});

test('care works with no coins, tickets or food; meters stay between 40 and 100', () => {
  const s = G.freshState(); s.coins = 0; s.tickets = 0; s.inv.food = {};
  for (const a of ['cuddle', 'feed', 'wash', 'brush', 'play', 'rest']) assert.ok(G.careAction(s, a, { day: DAY }).ok, a);
  for (let k = 0; k < 40; k++) G.careAction(s, 'play', { day: DAY });
  assert.strictEqual(s.pet.care.energy, 40, 'energy floor'); assert.strictEqual(s.pet.care.playfulness, 100, 'max');
  assert.strictEqual(s.coins, 0); assert.strictEqual(s.tickets, 0);
  for (const k of G.CARE_KEYS) assert.ok(s.pet.care[k] >= 40 && s.pet.care[k] <= 100);
  assert.ok(G.petMoodLine(s.pet).length > 0 && !/sad|lonely|miss|hungry|neglect/i.test(G.petMoodLine({ name: 'Mochi', care: { fullness: 40, playfulness: 40, cleanliness: 40, energy: 40 } })));
});

test('daily care XP: per-action limits, 30 total, cuddles unlimited, new day starts fresh, reload keeps counts', () => {
  const s = G.freshState();
  for (let k = 0; k < 10; k++) G.careAction(s, 'cuddle', { day: DAY });
  assert.strictEqual(s.pet.xp, 6, 'cuddle XP only for the first 3');
  for (const a of ['feed', 'wash', 'brush', 'play', 'rest', 'feed', 'play']) G.careAction(s, a, { day: DAY });
  assert.strictEqual(s.pet.xp, 30, 'capped at 30 a day');
  const reloaded = G.loadFromRaw(JSON.stringify(s)).state;
  assert.strictEqual(G.careAction(reloaded, 'cuddle', { day: DAY }).xp, 0, 'reload does not reset the day');
  assert.strictEqual(G.careAction(reloaded, 'feed', { day: '2026-12-12' }).xp, 5, 'next day');
});

test('feeding: free snack, one item per feed, treat at a full tummy needs a yes', () => {
  const s = G.freshState(); s.inv.food = { cupcake: 2 }; s.pet.care.fullness = 100;
  let r = G.careAction(s, 'feed', { day: DAY, food: 'cupcake' });
  assert.ok(!r.ok && r.needsConfirm); assert.strictEqual(s.inv.food.cupcake, 2); assert.strictEqual(s.pet.fedCount, 0);
  r = G.careAction(s, 'feed', { day: DAY, food: 'basic' }); assert.ok(r.ok); assert.strictEqual(s.inv.food.cupcake, 2, 'free snack uses nothing');
  r = G.careAction(s, 'feed', { day: DAY, food: 'cupcake', confirmTreat: true }); assert.ok(r.ok && r.consumed === 'cupcake'); assert.strictEqual(s.inv.food.cupcake, 1);
  assert.ok(!G.careAction(s, 'feed', { day: DAY, food: 'pizza' }).ok); assert.ok(!G.careAction(s, 'feed', { day: DAY, food: 'berry' }).ok);
  assert.ok(!G.careAction(s, 'dance', { day: DAY }).ok);
  assert.strictEqual(s.pet.fedCount, 2);
});

test('levels and forms at the thresholds; forms can only be chosen once earned', () => {
  for (const [xp, lvl, form] of [[0, 1, 'baby'], [399, 4, 'baby'], [400, 5, 'forest'], [1399, 14, 'forest'], [1400, 15, 'enchanted'], [2899, 29, 'enchanted'], [2900, 30, 'guardian'], [4899, 49, 'guardian'], [4900, 50, 'legendary'], [99999, 50, 'legendary']]) {
    const s = G.freshState(); s.pet.xp = xp;
    assert.strictEqual(G.petLevel(xp), lvl, `level at ${xp}`); assert.strictEqual(G.currentForm(s.pet).id, form, `form at ${xp}`);
  }
  const s = G.freshState(); s.pet.xp = 1400;
  assert.strictEqual(G.setPetForm(s, 'guardian'), false); assert.strictEqual(G.setPetForm(s, 'baby'), true);
  assert.strictEqual(G.currentForm(s.pet).id, 'baby');
  G.addPetXp(s, 1500); assert.strictEqual(G.currentForm(s.pet).id, 'baby', 'keeps the earlier form she picked');
  const t = G.freshState(); t.pet.xp = 395; const up = G.addPetXp(t, 10);
  assert.strictEqual(up.newForm.id, 'forest'); assert.strictEqual(G.currentForm(t.pet).id, 'forest');
  const bad = clone(G.freshState()); bad.pet.activeForm = 'legendary';
  const n = G.normalize(bad); assert.strictEqual(n.state.pet.activeForm, null, 'an unearned form is not loaded');
});

test('lesson XP: 15 finished, +10 passed, +10 perfect, once per lesson; mastery +25 once per skill', () => {
  const s = G.freshState();
  const r1 = G.applyLessonResult(s, lesson('math', 1, 5, 'a'));
  assert.strictEqual(r1.petXp.xp, 15);
  assert.strictEqual(G.applyLessonResult(s, lesson('math', 1, 8, 'b')).petXp.xp, 25);
  assert.strictEqual(G.applyLessonResult(s, lesson('math', 1, 10, 'c')).petXp.xp, 35);
  assert.ok(G.applyLessonResult(s, lesson('math', 1, 10, 'c')).duplicate);
  assert.strictEqual(s.pet.xp, 75);
  assert.strictEqual(G.awardMasteryXp(s, ['math.add10']), 25); assert.strictEqual(G.awardMasteryXp(s, ['math.add10']), 0);
  assert.strictEqual(s.pet.xp, 100);
});

test('backup round trip keeps every Mochi field', () => {
  const s = G.freshState(); s.pet.xp = 1500; s.pet.activeForm = 'forest'; s.pet.care.energy = 55; G.careAction(s, 'play', { day: DAY }); G.awardMasteryXp(s, ['reading.L1']);
  const b = G.parseBackup(G.backupCode(s, 'test')); assert.ok(b.ok, b.errors);
  const back = G.applyImport(G.freshState(), b.state).pet;
  for (const k of ['xp', 'activeForm', 'care', 'daily', 'masteryXp', 'mochiV']) assert.deepStrictEqual(clone(back[k]), clone(s.pet[k]), k);
});
