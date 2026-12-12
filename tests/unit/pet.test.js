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
    for (const k of Object.keys(v1.owned)) assert.deepStrictEqual(clone(state.owned[k]), v1.owned[k]); assert.deepStrictEqual(clone(state.village), v1.village); assert.strictEqual(state.gallery.length, v1.gallery.length);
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

// ---------- Phase 1 ----------
test('boutique: rejects unknown items, too few coins and buying something permanent twice; food stacks', () => {
  const s = G.freshState(); s.coins = 300;
  assert.deepStrictEqual(clone(G.buyMochiItem(s, 'acc', 'nope')), { ok: false, error: 'unknown' });
  assert.deepStrictEqual(clone(G.buyMochiItem(s, 'spaceship', 'ball')), { ok: false, error: 'unknown' });
  assert.ok(G.buyMochiItem(s, 'acc', 'rbow').ok); assert.strictEqual(s.coins, 250);
  assert.deepStrictEqual(clone(G.buyMochiItem(s, 'acc', 'rbow')), { ok: false, error: 'owned' }); assert.strictEqual(s.coins, 250);
  assert.deepStrictEqual(clone(G.buyMochiItem(s, 'toy', 'pinecone')), { ok: false, error: 'owned' }, 'the free toy is already yours');
  assert.ok(G.buyMochiItem(s, 'food', 'pancake').ok); assert.ok(G.buyMochiItem(s, 'food', 'pancake').ok); assert.strictEqual(s.inv.food.pancake, 2);
  assert.deepStrictEqual(clone(G.buyMochiItem(s, 'furniture', 'playhouse')), { ok: false, error: 'coins' }); assert.strictEqual(s.coins, 210);
  assert.ok(s.coins >= 0);
});
test('every boutique price matches the handoff, and old items keep their IDs and prices', () => {
  const price = (list, id) => list.find(x => x.id === id).price;
  assert.deepStrictEqual(clone(['blueberry', 'apple', 'melon', 'pancake', 'icecream', 'magiccake'].map(id => price(G.PET_FOOD, id))), [10, 10, 15, 20, 25, 30]);
  assert.deepStrictEqual(clone(['rbow', 'sscarf', 'rglasses', 'fcrown', 'mhat', 'rcrown', 'fwings', 'wizard'].map(id => price(G.PET_ACC, id))), [50, 60, 75, 100, 120, 200, 250, 300]);
  assert.deepStrictEqual(clone(['ball', 'wand', 'teddy', 'puzzle', 'kite', 'drum', 'train', 'carousel'].map(id => price(G.MOCHI_TOYS, id))), [40, 45, 60, 80, 90, 100, 150, 350]);
  assert.deepStrictEqual(clone(['plant', 'mirror', 'lamp', 'bed', 'bookshelf', 'sofa', 'fountain', 'playhouse'].map(id => price(G.MOCHI_FURNITURE, id))), [40, 60, 75, 100, 100, 150, 250, 500]);
  assert.deepStrictEqual(clone(['sparkletrail', 'flowertrail', 'stardust', 'firefly', 'moonglow', 'snowsparkle', 'rainbowaura', 'crystalaura'].map(id => price(G.PET_ACC, id))), [150, 150, 175, 180, 200, 200, 250, 400]);
  assert.deepStrictEqual(clone(G.PET_FOOD.slice(0, 5).map(f => [f.id, f.price])), [['berry', 10], ['carrot', 10], ['rice', 15], ['cookie', 15], ['cupcake', 25]]);
  assert.deepStrictEqual(clone(G.PET_ACC.slice(0, 14).map(a => a.id)), ['bow', 'cap', 'flower', 'tophat', 'grad', 'crown', 'glasses', 'shades', 'scarf', 'medal', 'bfly', 'bug', 'chick', 'moth']);
  for (const list of [G.PET_FOOD, G.PET_ACC, G.MOCHI_TOYS, G.MOCHI_FURNITURE]) assert.strictEqual(new Set(list.map(x => x.id)).size, list.length, 'unique IDs');
  for (const a of G.PET_ACC) assert.ok(G.PET_SLOTS.includes(a.slot), a.id);
});
test('wardrobe: each slot on its own, only owned things, old items still equip', () => {
  const s = G.freshState(); s.owned.acc = ['crown', 'fwings', 'sparkletrail', 'glasses'];
  assert.ok(G.wearItem(s, 'crown')); assert.ok(G.wearItem(s, 'fwings')); assert.ok(G.wearItem(s, 'sparkletrail')); assert.ok(G.wearItem(s, 'glasses'));
  assert.deepStrictEqual(clone(s.pet.wear), { head: 'crown', wings: 'fwings', aura: 'sparkletrail', face: 'glasses' });
  assert.ok(!G.wearItem(s, 'rcrown'), 'not owned'); assert.ok(G.takeOff(s, 'wings')); assert.strictEqual(s.pet.wear.wings, null);
  assert.ok(G.wearItem(s, 'crown')); assert.strictEqual(s.pet.wear.head, null, 'tap again to take off');
  const back = G.loadFromRaw(JSON.stringify(s)).state; assert.strictEqual(back.pet.wear.aura, 'sparkletrail');
});
test('furniture: placed only if owned, one spot each, moved or put away without losing it', () => {
  const s = G.freshState(); s.owned.furniture = ['plant', 'sofa'];
  assert.ok(!G.placeFurniture(s, 'floorL', 'fountain')); assert.ok(!G.placeFurniture(s, 'ceiling', 'plant'));
  assert.ok(G.placeFurniture(s, 'floorL', 'plant')); assert.ok(G.placeFurniture(s, 'floorR', 'plant'));
  assert.deepStrictEqual(clone(s.pet.room), { floorR: 'plant' }, 'moving, not copying');
  assert.ok(G.placeFurniture(s, 'floorR', null)); assert.deepStrictEqual(clone(s.pet.room), {}); assert.deepStrictEqual(clone(s.owned.furniture), ['plant', 'sofa']);
  G.placeFurniture(s, 'wallL', 'sofa'); const back = G.loadFromRaw(JSON.stringify(s)).state; assert.deepStrictEqual(clone(back.pet.room), { wallL: 'sofa' });
  const bad = clone(s); bad.pet.room = { wallL: 'fountain', floorL: 'sofa' }; assert.deepStrictEqual(clone(G.normalize(bad).state.pet.room), { floorL: 'sofa' });
});
test('art: every form and mood exists, recolors only Mochi, and stays plain SVG', () => {
  for (let st = 1; st <= 5; st++) for (const m of ['idle', 'happy', 'curious', 'sleep', 'eat', 'play', 'cuddle']) {
    const svg = G.mochiSvg(st, m, 'mint'); assert.ok(svg.startsWith('<svg class="mochi-body"'), `${st}-${m}`); assert.ok(!/script|on\w+=|href/i.test(svg));
  }
  const peach = G.mochiSvg(1, 'idle', 'peach'), pc = G.PET_COLORS.find(c => c.id === 'peach');
  assert.ok(peach.includes(pc.c) && peach.includes(pc.d) && !peach.includes('#a8e1c5'));
  assert.strictEqual(G.mochiSvg(1, 'dance', 'mint'), G.mochiSvg(1, 'idle', 'mint'), 'unknown mood falls back to idle');
  for (const [id, svg] of Object.entries(G.MOCHI_WEAR_SVG)) { assert.ok(G.PET_ACC.some(a => a.id === id), id); assert.ok(!/script|on\w+=|href|</.test(svg.replace(/<\/?(g|path|ellipse|circle|rect)\b[^>]*>/g, '')), id); }
  assert.strictEqual(G.formStage(G.PET_FORMS[2]), 3);
});
test('evolution celebration happens once per new form, and old saves with welcome XP get theirs', () => {
  const s = G.freshState(); assert.strictEqual(G.pendingCelebration(s.pet), null);
  G.addPetXp(s, 400); assert.strictEqual(G.pendingCelebration(s.pet).id, 'forest');
  s.pet.seenForm = 1; assert.strictEqual(G.pendingCelebration(s.pet), null);
  const old = G.loadFromRaw(LEGACY.rich).state; assert.strictEqual(G.pendingCelebration(old.pet).id, 'enchanted');
});

// ---------- Phase 2 ----------
test('abilities unlock at the first level-5 pass, including old saves', () => {
  const s = G.freshState(); assert.deepStrictEqual(clone(G.abilitiesEarned(s)), []);
  G.applyLessonResult(s, lesson('math', 5, 7, 'x')); assert.deepStrictEqual(clone(G.abilitiesEarned(s)), []);
  G.applyLessonResult(s, lesson('math', 5, 8, 'y')); assert.deepStrictEqual(clone(G.abilitiesEarned(s)), ['math']);
  const old = G.loadFromRaw(LEGACY.rich).state; const v1 = JSON.parse(LEGACY.rich);
  const expect = Object.keys(v1.prog).filter(k => (v1.prog[k].best[5] || 0) >= 8);
  assert.deepStrictEqual(clone(G.abilitiesEarned(old)), clone(G.SUBJECT_KEYS.filter(k => expect.includes(k))));
  for (const k of G.SUBJECT_KEYS) assert.ok(G.MOCHI_ABILITIES[k]);
});
test('scrapbook: each milestone recorded once with its date; photos can be removed without losing it', () => {
  const s = G.freshState(); s.pet.xp = 1500; s.stats.perfect = 1; s.prog.art.best = { 5: 9, 10: 8 }; s.owned.acc = ['bow']; G.wearItem(s, 'bow');
  const first = G.syncScrapbook(s, '2026-12-11', { met: true });
  assert.deepStrictEqual(clone(first).sort(), ['ability:art', 'form:enchanted', 'form:forest', 'mastery:art', 'meet', 'outfit', 'perfect'].sort());
  assert.deepStrictEqual(clone(G.syncScrapbook(s, '2026-12-12', { met: true })), [], 'never twice');
  assert.strictEqual(s.pet.scrapbook.meet, '2026-12-11');
  for (const id of Object.keys(s.pet.scrapbook)) assert.ok(G.milestoneInfo(id, 'Mochi').caption.length > 5, id);
  const tiny = 'data:image/jpeg;base64,' + 'A'.repeat(200);
  assert.ok(G.addPhoto(s, tiny)); assert.ok(!G.addPhoto(s, 'data:image/png;base64,AAAA')); assert.ok(!G.addPhoto(s, 'javascript:alert(1)'));
  assert.ok(!G.addPhoto(s, 'data:image/jpeg;base64,' + 'A'.repeat(130000)), 'too big');
  for (let k = 0; k < 20; k++) G.addPhoto(s, tiny);
  assert.strictEqual(s.pet.photos.length, G.PHOTO_MAX);
  s.pet.photos = []; const back = G.loadFromRaw(JSON.stringify(s)).state;
  assert.strictEqual(Object.keys(back.pet.scrapbook).length, 7);
  const bad = clone(s); bad.pet.scrapbook = { meet: '2026-12-11', 'hacked<script>': '2026-1-1', perfect: 'yesterday' }; bad.pet.photos = ['data:text/html,hi'];
  const n = G.normalize(bad).state; assert.deepStrictEqual(clone(n.pet.scrapbook), { meet: '2026-12-11' }); assert.deepStrictEqual(clone(n.pet.photos), []);
});
test('garden: grows by watering, never by time; picking frees the spot', () => {
  const s = G.freshState();
  assert.ok(!G.plantFlower(s, 0, 'weed')); assert.ok(!G.plantFlower(s, 9, 'tulip'));
  assert.ok(G.plantFlower(s, 0, 'tulip')); assert.ok(!G.plantFlower(s, 0, 'rose'), 'spot taken');
  assert.strictEqual(G.gardenStage(s.pet.garden[0]), 'seed');
  const later = G.loadFromRaw(JSON.stringify(Object.assign(clone(s), { updated: Date.now() - 30 * 864e5 }))).state;
  assert.strictEqual(G.gardenStage(later.pet.garden[0]), 'seed', 'time away changes nothing');
  assert.ok(!G.pickFlower(s, 0));
  for (const st of ['sprout', 'bud', 'bloom']) { assert.ok(G.waterFlower(s, 0)); assert.strictEqual(G.gardenStage(s.pet.garden[0]), st); }
  assert.ok(!G.waterFlower(s, 0)); assert.ok(G.pickFlower(s, 0)); assert.strictEqual(s.pet.garden[0], null); assert.strictEqual(s.pet.picked, 1);
});

// ---------- Phase 3 ----------
const passLevels = (s, n) => { let k = 0; for (const subj of G.SUBJECT_KEYS) for (let l = 1; l <= 10 && k < n; l++, k++) s.prog[subj].best[l] = 8; };
test('companions join at a subject\'s level-10 pass (old saves too) and only earned ones can visit', () => {
  const s = G.freshState(); assert.deepStrictEqual(clone(G.companionsEarned(s)), []);
  assert.ok(!G.setCompanion(s, 'ember'));
  s.prog.math.best[10] = 7; assert.strictEqual(G.companionsEarned(s).length, 0, 'needs a passing score');
  s.prog.math.best[10] = 9; assert.deepStrictEqual(clone(G.companionsEarned(s).map(c => c.id)), ['ember']);
  assert.ok(G.setCompanion(s, 'ember')); assert.ok(G.setCompanion(s, null)); assert.strictEqual(s.pet.companion, null);
  assert.strictEqual(new Set(G.MOCHI_COMPANIONS.map(c => c.subj)).size, 6);
  const v1 = JSON.parse(LEGACY.rich), old = G.loadFromRaw(LEGACY.rich).state;
  assert.strictEqual(G.companionsEarned(old).length, Object.values(v1.prog).filter(p => (p.best[10] || 0) >= 8).length);
});
test('adventures: unlock by lanterns lit; first clear gives the find and +30 XP once; replays give nothing', () => {
  assert.deepStrictEqual(clone(G.ADVENTURES.map(a => [a.id, a.need])), [['mushroom', 1], ['caverns', 3], ['falls', 5], ['meadow', 8], ['lake', 12], ['ruins', 18], ['secretgarden', 24], ['starlight', 36]]);
  const s = G.freshState();
  assert.ok(!G.claimAdventure(s, 'mushroom').ok, 'locked at 0 lanterns'); assert.ok(!G.claimAdventure(s, 'atlantis').ok);
  passLevels(s, 36); assert.strictEqual(G.lanternsLit(s), 36);
  const coins = s.coins, tickets = s.tickets;
  for (const a of G.ADVENTURES) {
    const r = G.claimAdventure(s, a.id); assert.ok(r.ok && r.first && r.xp === 30 && r.reward && r.reward.name, a.id);
    const again = G.claimAdventure(s, a.id); assert.ok(again.ok && !again.first && again.xp === 0, `${a.id} replay`);
  }
  assert.strictEqual(s.pet.xp, 8 * 30); assert.strictEqual(s.coins, coins); assert.strictEqual(s.tickets, tickets);
  assert.ok(s.owned.furniture.includes('mushlamp') && s.owned.colors.includes('aqua') && s.owned.acc.includes('starcrown') && s.owned.acc.includes('lilycap') && s.owned.acc.includes('petalaura'));
  assert.deepStrictEqual(clone(s.pet.relics), ['gem', 'vase']);
  assert.ok(G.flowersAvailable(s).some(f => f.id === 'moonflower'));
  assert.ok(G.syncScrapbook(s, '2026-12-11').filter(id => id.startsWith('quest:')).length === 8);
  const back = G.loadFromRaw(JSON.stringify(s)).state; assert.deepStrictEqual(clone(back.pet.quests), clone(s.pet.quests));
  assert.strictEqual(G.claimAdventure(back, 'mushroom').xp, 0, 'reload does not reset claims');
});
test('adventure finds can\'t be bought, and the moonflower needs the Secret Garden', () => {
  const s = G.freshState(); s.coins = 9999;
  for (const [k, id] of [['acc', 'starcrown'], ['acc', 'lilycap'], ['acc', 'petalaura'], ['furniture', 'mushlamp']]) assert.deepStrictEqual(clone(G.buyMochiItem(s, k, id)), { ok: false, error: 'unknown' });
  assert.strictEqual(s.coins, 9999);
  assert.ok(!G.plantFlower(s, 0, 'moonflower')); s.pet.quests.push('secretgarden'); assert.ok(G.plantFlower(s, 0, 'moonflower'));
  const bad = clone(s); bad.pet.quests = ['mushroom', 'moon']; bad.pet.relics = ['gem', 'crown']; bad.pet.companion = 'dragon';
  const n = G.normalize(bad).state; assert.deepStrictEqual(clone(n.pet.quests), ['mushroom']); assert.deepStrictEqual(clone(n.pet.relics), ['gem']); assert.strictEqual(n.pet.companion, null);
});

test('new outfits: every art item has a slot box, uses its file when present and an emoji until then', () => {
  const arts = G.PET_ACC.filter(a => a.art);
  assert.ok(arts.length >= 20);
  for (const a of arts) {
    assert.ok(G.WEAR_BOX[a.slot], a.id); assert.ok(a.boutique && a.price >= 50 && a.price <= 400, a.id); assert.ok(a.e, a.id);
    assert.ok(!G.wearArt(a, []), 'no file yet → fallback');
    assert.ok(G.wearArt(a, ['wear_' + a.id]));
    assert.match(G.wearImageSvg(a), new RegExp(`^<image href="art/wear_${a.id}\\.webp" x="-?\\d+" y="-?\\d+" width="\\d+" height="\\d+"`));
  }
  const s = G.freshState(); s.coins = 600;
  assert.ok(G.buyMochiItem(s, 'acc', 'sunhat').ok && G.buyMochiItem(s, 'acc', 'bflywings').ok && G.buyMochiItem(s, 'acc', 'heartaura').ok);
  for (const id of ['sunhat', 'bflywings', 'heartaura']) assert.ok(G.wearItem(s, id));
  assert.deepStrictEqual(clone(s.pet.wear), { head: 'sunhat', wings: 'bflywings', aura: 'heartaura' });
});

test('every outfit picture is shipped, small, and placed inside a sensible area', () => {
  const fs2 = require('fs'), p2 = require('path');
  for (const a of G.PET_ACC.filter(x => x.art)) {
    const f = p2.join(__dirname, '..', '..', 'art', `wear_${a.id}.webp`);
    assert.ok(fs2.existsSync(f), `art for ${a.id}`); assert.ok(fs2.statSync(f).size < 150000, `${a.id} under 150 KB`);
    const [x, y, w, h] = G.wearBox(a); assert.ok(w > 20 && h > 20 && x > -40 && y > -40 && x + w < 360 && y + h < 360, a.id);
  }
});

test('cooking: any order works, 2–3 different ingredients, unknown mixes are a mystery dish, recipes recorded once', () => {
  assert.strictEqual(G.cookDish(['milk', 'banana', 'strawberry']).id, 'smoothie');
  assert.strictEqual(G.cookDish(['chocolate', 'banana']).id, 'chocobanana');
  assert.strictEqual(G.cookDish(['cheese', 'carrot']).id, 'mystery');
  for (const bad of [['milk'], ['milk', 'milk'], ['a', 'b'], ['milk', 'oats', 'honey', 'apple']]) assert.strictEqual(G.cookDish(bad), null, bad.join());
  const keys = G.RECIPES.map(r => r.needs.slice().sort().join('+'));
  assert.strictEqual(new Set(keys).size, keys.length, 'no two recipes share ingredients');
  for (const r of G.RECIPES) { assert.ok(r.needs.length >= 2 && r.needs.length <= 3); assert.strictEqual(G.cookDish(r.needs.slice().reverse()).id, r.id); }
  const s = G.freshState();
  assert.ok(G.recordRecipe(s, 'cocoa')); assert.ok(!G.recordRecipe(s, 'cocoa')); assert.ok(!G.recordRecipe(s, 'mystery'));
  s.pet.cooked = 1; assert.ok(G.syncScrapbook(s, '2026-12-11').includes('cook'));
  for (const r of G.RECIPES) G.recordRecipe(s, r.id);
  assert.ok(G.syncScrapbook(s, '2026-12-12').includes('chef'));
  const back = G.loadFromRaw(JSON.stringify(s)).state; assert.strictEqual(back.pet.recipes.length, 10); assert.strictEqual(back.pet.cooked, 1);
  const bad = clone(s); bad.pet.recipes = ['cocoa', 'pizza']; assert.deepStrictEqual(clone(G.normalize(bad).state.pet.recipes), ['cocoa']);
});

test('every dish and the mixing bowl have a small transparent picture', () => {
  const fs2 = require('fs'), p2 = require('path');
  for (const n of [...G.RECIPES.map(r => 'dish_' + r.id), 'dish_mystery', 'cook_bowl']) {
    const f = p2.join(__dirname, '..', '..', 'art', `${n}.webp`); assert.ok(fs2.existsSync(f), n);
    const b = fs2.readFileSync(f); assert.ok(b.length < 150000, n);
    assert.ok(b.includes(Buffer.from('ALPH')) || b.includes(Buffer.from('VP8L')), `${n} keeps transparency`);
  }
});
