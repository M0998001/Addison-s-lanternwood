// P0-02, P0-03, P1-06 and progression rules, checked against saves captured from the v1 build.
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { load, FakeStorage } = require('./load');
const G = load();
const fx = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', `legacy_${n}.json`), 'utf8')).raw;
const LEGACY = { fresh: fx('fresh'), early: fx('early'), rich: fx('rich') };
const clone = x => JSON.parse(JSON.stringify(x));
const lesson = (subj, lvl, right, id) => ({ id: id || G.newLessonId(), subj, lvl, marks: Array.from({ length: 10 }, (_, i) => i < right) });

// ---------- migration ----------
test('v1 fixtures migrate to v2 with every item intact', () => {
  for (const [name, raw] of Object.entries(LEGACY)) {
    const v1 = JSON.parse(raw);
    const { state, issues, fromVersion } = G.loadFromRaw(raw);
    assert.strictEqual(fromVersion, 1, name); assert.strictEqual(state.v, 2);
    assert.deepStrictEqual(clone(issues), [], `${name}: ${issues}`);
    for (const k of ['name', 'coins', 'tickets', 'totalCoins', 'prog', 'history', 'inv', 'stickers', 'trophies', 'village', 'gallery', 'bestGame'])
      assert.deepStrictEqual(clone(state[k]), v1[k], `${name}.${k}`);
    for (const k of Object.keys(v1.owned)) assert.deepStrictEqual(clone(state.owned[k]), v1.owned[k], `${name}.owned.${k}`);
    assert.deepStrictEqual(clone(state.owned.toys), ['pinecone']); assert.deepStrictEqual(clone(state.owned.furniture), []);
    for (const k of ['name', 'color', 'hearts', 'fedCount']) assert.deepStrictEqual(state.pet[k], v1.pet[k], `${name}.pet.${k}`);
    for (const [slot, id] of Object.entries(v1.pet.wear)) if (id) assert.strictEqual(state.pet.wear[slot], id);
    for (const [k, v] of Object.entries(v1.settings)) assert.deepStrictEqual(clone(state.settings[k]), v, `${name}.settings.${k}`);
    assert.strictEqual(state.settings.teach, 'first'); assert.deepStrictEqual(clone(state.skills), {});
  }
});
test('rich fixture: history capped at 300 gives reconstructed, labelled totals', () => {
  const { state } = G.loadFromRaw(LEGACY.rich);
  const v1 = JSON.parse(LEGACY.rich);
  assert.strictEqual(v1.history.length, 300);
  assert.strictEqual(state.stats.lessons, 300);
  assert.strictEqual(state.stats.correct, v1.history.reduce((s, h) => s + h.score, 0));
  assert.strictEqual(state.stats.reconstructed, true); assert.strictEqual(state.stats.capped, true);
  assert.strictEqual(state.gallery.length, 2); assert.match(state.gallery[0], /^data:image\/jpeg;base64,/);
});
test('newer-than-supported saves are refused, not downgraded', () => {
  assert.throws(() => G.migrate({ v: 99, prog: {} }), /newer/);
});

// ---------- persistence ----------
test('fresh device starts fresh; first save writes v2 and keeps an untouched v1 copy', () => {
  const st = new FakeStorage({ [G.KEYS.save]: LEGACY.early });
  const store = G.createStore(st);
  const r = store.load(); assert.strictEqual(r.status, 'migrated');
  assert.strictEqual(st.getItem(G.KEYS.preMigration), LEGACY.early);
  assert.ok(store.save(r.state).ok);
  assert.strictEqual(JSON.parse(st.getItem(G.KEYS.save)).v, 2);
  assert.strictEqual(st.getItem(G.KEYS.lastGood), LEGACY.early);
  assert.strictEqual(G.createStore(new FakeStorage()).load().status, 'fresh');
});
test('failed write (quota/denied) is reported and the last valid save is untouched', () => {
  const st = new FakeStorage(); const store = G.createStore(st);
  const s = G.freshState(); s.coins = 10; assert.ok(store.save(s).ok);
  const before = st.getItem(G.KEYS.save);
  st.failSet = k => k === G.KEYS.save;
  s.coins = 99; const r = store.save(s);
  assert.strictEqual(r.ok, false); assert.strictEqual(r.error, 'quota');
  assert.strictEqual(st.getItem(G.KEYS.save), before);
  st.failSet = null; assert.ok(store.save(s).ok);
});
test('quota pressure: optional copies are dropped to make room', () => {
  const st = new FakeStorage(); const store = G.createStore(st);
  const s = G.freshState(); store.save(s); s.coins = 1; store.save(s);
  st.setItem(G.KEYS.preImport, 'x'.repeat(5000));
  st.quotaBytes = JSON.stringify(s).length * 2 + 200;
  s.coins = 2; const r = store.save(s);
  assert.ok(r.ok); assert.strictEqual(st.getItem(G.KEYS.preImport), null);
});
test('write that does not read back (interrupted/garbled) is detected', () => {
  const st = new FakeStorage(); const store = G.createStore(st);
  st.corruptOnSet = k => k === G.KEYS.save;
  const r = store.save(G.freshState()); assert.strictEqual(r.ok, false); assert.strictEqual(r.error, 'verify');
});
test('corrupt primary save: previous good copy is restored and the bad copy quarantined', () => {
  const st = new FakeStorage(); const store = G.createStore(st);
  const s = G.freshState(); s.coins = 5; store.save(s); s.coins = 6; store.save(s);
  const truncated = st.getItem(G.KEYS.save).slice(0, 40);
  st.setItem(G.KEYS.save, truncated);
  const r = G.createStore(st).load();
  assert.strictEqual(r.status, 'recovered'); assert.strictEqual(r.state.coins, 5);
  const q = [...st.m.keys()].filter(k => k.startsWith(G.KEYS.corruptPrefix));
  assert.strictEqual(q.length, 1); assert.strictEqual(st.getItem(q[0]), truncated);
});
test('corrupt save with no good copy: kept in quarantine, never silently overwritten', () => {
  const st = new FakeStorage({ [G.KEYS.save]: '{"v":1,"coins":' });
  const r = G.createStore(st).load();
  assert.strictEqual(r.status, 'corrupt'); assert.ok(r.message);
  const q = [...st.m.keys()].filter(k => k.startsWith(G.KEYS.corruptPrefix));
  assert.strictEqual(st.getItem(q[0]), '{"v":1,"coins":');
  // loading again does not create duplicate quarantine copies
  G.createStore(st).load(); assert.strictEqual([...st.m.keys()].filter(k => k.startsWith(G.KEYS.corruptPrefix)).length, 1);
});
test('storage completely unavailable is reported', () => {
  const st = new FakeStorage(); st.failGet = true;
  assert.strictEqual(G.createStore(st).load().status, 'nostorage');
});
test('invalid state is never written', () => {
  const st = new FakeStorage(); const store = G.createStore(st);
  assert.strictEqual(store.save({ nope: true }).ok, false); assert.strictEqual(st.getItem(G.KEYS.save), null);
});

// ---------- unfinished lessons ----------
test('unfinished lesson snapshot round-trips and is validated before resuming', () => {
  const st = new FakeStorage(); const store = G.createStore(st); const s = G.freshState();
  G.R.seed(7); const qs = G.buildLesson(G.SUBJECTS[1].levels[0].gens()); G.R.seed();
  const L = { id: 'Labc', subj: 'math', lvl: 1, qs, i: 4, marks: [true, false, true, true, true], answered: true, typed: '' };
  store.saveLesson(L); const back = store.loadLesson();
  assert.deepStrictEqual(back, JSON.parse(JSON.stringify(L)));
  assert.ok(G.validLessonSnapshot(back, s));
  assert.ok(!G.validLessonSnapshot(Object.assign({}, back, { lvl: 5 }), s), 'locked level');
  assert.ok(!G.validLessonSnapshot(Object.assign({}, back, { qs: qs.slice(0, 9) }), s), 'short lesson');
  assert.ok(!G.validLessonSnapshot(Object.assign({}, back, { i: 11 }), s));
  s.rewarded.push('Labc'); assert.ok(!G.validLessonSnapshot(back, s), 'already rewarded');
  st.setItem(G.KEYS.lesson, '{broken'); assert.strictEqual(store.loadLesson(), null);
});

// ---------- rewards & progression ----------
test('pass 8/10 unlocks next level and pays 10 + 2×level; fail pays 3; perfect adds 15', () => {
  const s = G.freshState();
  let r = G.applyLessonResult(s, lesson('math', 1, 8));
  assert.deepStrictEqual([r.coins, r.passed, r.unlocked, r.perfect], [12, true, true, false]);
  assert.deepStrictEqual([s.coins, s.tickets, s.prog.math.unlocked, s.prog.math.best[1]], [12, 1, 2, 8]);
  r = G.applyLessonResult(s, lesson('math', 2, 7));
  assert.deepStrictEqual([r.coins, r.passed, r.unlocked], [3, false, false]); assert.strictEqual(s.prog.math.unlocked, 2);
  r = G.applyLessonResult(s, lesson('math', 2, 10));
  assert.deepStrictEqual([r.coins, r.perfect, r.unlocked], [14 + 15, true, true]);
  assert.strictEqual(s.tickets, 3); assert.strictEqual(s.coins, 12 + 3 + 29); assert.strictEqual(s.totalCoins, s.coins);
});
test('repeating an old level never relocks or lowers the best score', () => {
  const s = G.freshState(); G.applyLessonResult(s, lesson('art', 1, 10));
  G.applyLessonResult(s, lesson('art', 1, 2));
  assert.strictEqual(s.prog.art.best[1], 10); assert.strictEqual(s.prog.art.unlocked, 2);
});
test('level 10 pass does not unlock an 11th level', () => {
  const s = G.freshState(); s.prog.history.unlocked = 10;
  const r = G.applyLessonResult(s, lesson('history', 10, 9));
  assert.strictEqual(r.unlocked, false); assert.strictEqual(s.prog.history.unlocked, 10);
});
test('manual unlock (parent) lets a higher level pay and record normally', () => {
  const s = G.freshState(); s.prog.reading.unlocked = 6;
  const r = G.applyLessonResult(s, lesson('reading', 6, 8));
  assert.strictEqual(r.unlocked, true); assert.strictEqual(s.prog.reading.unlocked, 7);
});
test('the same lesson is rewarded once, however many times it finishes', () => {
  const s = G.freshState(); const l = lesson('science', 1, 9, 'Lsame');
  G.applyLessonResult(s, l); const after = clone(s);
  const r = G.applyLessonResult(s, l);
  assert.strictEqual(r.duplicate, true); assert.deepStrictEqual(clone(s), after);
});
test('balances never go negative', () => {
  const s = G.freshState(); s.coins = 40;
  assert.strictEqual(G.spendCoins(s, 50), false); assert.strictEqual(s.coins, 40);
  assert.strictEqual(G.spendCoins(s, -5), false);
  assert.strictEqual(G.spendCoins(s, 40), true); assert.strictEqual(s.coins, 0);
  assert.strictEqual(G.spendTicket(s), false); assert.strictEqual(s.tickets, 0);
});
test('lifetime totals keep counting past 300 lessons while history stays bounded', () => {
  const s = G.freshState();
  for (let i = 0; i < 450; i++) G.applyLessonResult(s, lesson(G.SUBJECT_KEYS[i % 6], 1, i % 3 === 0 ? 10 : 7, 'life' + i));
  assert.strictEqual(s.history.length, 300); assert.strictEqual(s.stats.lessons, 450);
  assert.strictEqual(s.stats.questions, 4500); assert.strictEqual(s.stats.correct, 150 * 10 + 300 * 7);
  assert.strictEqual(s.stats.perfect, 150); assert.strictEqual(s.stats.bySubj.math.lessons, 75);
  assert.strictEqual(s.rewarded.length, 50);
  const { state } = G.normalize(JSON.parse(JSON.stringify(s)));
  assert.strictEqual(state.stats.lessons, 450, 'totals survive a save/load');
  // migrated legacy totals keep growing too
  const { state: rich } = G.loadFromRaw(LEGACY.rich);
  G.applyLessonResult(rich, lesson('math', 1, 8));
  assert.strictEqual(rich.stats.lessons, 301); assert.strictEqual(rich.history.length, 300);
});
test('trophies use lifetime totals, not the capped history', () => {
  const s = G.freshState(); s.stats.lessons = 60; s.stats.perfect = 1;
  const ids = G.TROPHIES.filter(t => t.test(s)).map(t => t.id);
  assert.ok(ids.includes('fifty') && ids.includes('perfect') && ids.includes('first'));
});

// ---------- backups ----------
test('new backups omit the PIN and daily timer; file and code both round-trip', () => {
  const { state } = G.loadFromRaw(LEGACY.rich);
  const file = G.exportBackup(state, '1.1.0');
  assert.strictEqual(file.state.settings.pin, null); assert.strictEqual(file.state.time, undefined);
  assert.ok(!JSON.stringify(file).includes('"1357"'));
  for (const text of [JSON.stringify(file), G.backupCode(state, '1.1.0')]) {
    const r = G.parseBackup(text); assert.ok(r.ok, r.errors);
    for (const k of ['coins', 'tickets', 'prog', 'owned', 'inv', 'stickers', 'village', 'gallery', 'stats']) assert.deepStrictEqual(clone(r.state[k]), clone(state[k]), k);
    assert.deepStrictEqual(clone(r.state.pet), clone(state.pet));
  }
});
test('legacy v1 backup code imports, but its PIN is ignored and the device PIN kept', () => {
  const code = fx('rich_code'); assert.match(code, /^LW1:/);
  const r = G.parseBackup(code); assert.ok(r.ok, r.errors); assert.ok(r.meta.legacy);
  assert.strictEqual(r.state.settings.pin, null);
  assert.strictEqual(r.state.stats.lessons, 300);
  const device = G.freshState(); device.settings.pin = '4321'; device.time = { day: G.today(), sec: 600 };
  const next = G.applyImport(device, r.state);
  assert.strictEqual(next.settings.pin, '4321'); assert.strictEqual(next.time.sec, 600); assert.strictEqual(next.coins, JSON.parse(LEGACY.rich).coins);
});
test('raw v1 save JSON (not a code) also imports', () => {
  assert.ok(G.parseBackup(LEGACY.early).ok);
});
test('truncated, invalid and hostile backups are rejected without side effects', () => {
  const good = G.backupCode(G.loadFromRaw(LEGACY.rich).state);
  const base = JSON.parse(G.loadFromRaw(LEGACY.early).state && JSON.stringify(G.exportBackup(G.loadFromRaw(LEGACY.early).state)));
  const mut = f => { const b = clone(base); f(b.state); return JSON.stringify(b); };
  const bad = {
    empty: '', garbage: 'hello', truncatedCode: good.slice(0, good.length / 2), truncatedJson: JSON.stringify(base).slice(0, 200),
    notObject: '[1,2,3]', futureVersion: JSON.stringify(Object.assign(clone(base), { version: 9 })),
    negativeCoins: mut(s => s.coins = -100), hugeCoins: mut(s => s.coins = 1e12), floatTickets: mut(s => s.tickets = 1.5),
    unknownGame: mut(s => s.owned.games.push('hack')), badLevel: mut(s => s.prog.math.unlocked = 11), badScore: mut(s => s.prog.math.best = { 1: 99 }),
    badPlot: mut(s => s.village.plots[0] = '<img src=x onerror=alert(1)>'), shortPlots: mut(s => s.village.plots = []),
    scriptGallery: mut(s => s.gallery = ['javascript:alert(1)']), htmlName: mut(s => s.name = 'x'.repeat(200)),
    noProgress: mut(s => delete s.prog), stringHistory: mut(s => s.history = 'lots'), badSticker: mut(s => s.stickers = { '💣': 1 }),
    protoPollution: JSON.stringify(base).replace('"coins"', '"__proto__":{"polluted":1},"coins"'),
    statsCorrectTooHigh: mut(s => { s.stats.correct = s.stats.questions + 5; }),
    wearNotOwned: mut(s => { s.pet.wear = { head: 'crown' }; s.owned.acc = []; }),
    oversized: JSON.stringify(Object.assign(clone(base), { pad: 'x'.repeat(3 * 1024 * 1024) })),
  };
  for (const [name, text] of Object.entries(bad)) {
    const r = G.parseBackup(text);
    assert.strictEqual(r.ok, false, `${name} should be rejected`); assert.ok(r.errors.length, name);
  }
  assert.strictEqual(({}).polluted, undefined);
});
test('a valid backup with a PIN inside (hand-edited) still never sets the PIN', () => {
  const b = G.exportBackup(G.freshState()); b.state.settings.pin = '0000';
  const r = G.parseBackup(JSON.stringify(b)); assert.ok(r.ok); assert.strictEqual(r.state.settings.pin, null);
});
