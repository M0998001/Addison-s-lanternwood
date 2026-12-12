// Release 2.0 (Work Order 02): day keys (BUG-02), save compatibility (SAFE-01) and time reporting (POL-01).
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { load, FakeStorage } = require('./load');
const G = load();
const clone = x => JSON.parse(JSON.stringify(x));
const fixture = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', n), 'utf8')).raw;
const V190 = fixture('v190_rich.json');
const reload = s => G.loadFromRaw(JSON.stringify(s));

// ---------- BUG-02: one day-key convention ----------
test('today() is the local date, unpadded, on single- and two-digit days (no UTC drift)', () => {
  assert.strictEqual(G.today(new Date(2027, 0, 3, 0, 0, 1)), '2027-1-3');
  assert.strictEqual(G.today(new Date(2027, 0, 3, 23, 59, 59)), '2027-1-3');
  assert.strictEqual(G.today(new Date(2026, 11, 3, 12)), '2026-12-3');
  assert.strictEqual(G.today(new Date(2026, 11, 13, 12)), '2026-12-13');
});
test('normDay accepts padded and unpadded keys and rejects nonsense', () => {
  assert.strictEqual(G.normDay('2027-01-03'), '2027-1-3');
  assert.strictEqual(G.normDay('2027-1-3'), '2027-1-3');
  assert.strictEqual(G.normDay('2026-12-13'), '2026-12-13');
  for (const bad of ['2026-13-1', '2026-0-4', '2026-1-32', '26-1-3', '2026/1/3', '', null, 7]) assert.strictEqual(G.normDay(bad), null, String(bad));
});
for (const [label, date] of [['Jan 3', new Date(2027, 0, 3, 10)], ['Dec 3', new Date(2026, 11, 3, 10)], ['Dec 13', new Date(2026, 11, 13, 10)]]) {
  test(`pet daily XP caps survive a reload on ${label}`, () => {
    const s = G.freshState(), day = G.today(date);
    for (let i = 0; i < 6; i++) G.careAction(s, 'cuddle', { day });
    const xp = s.pet.xp, counts = clone(s.pet.daily.counts);
    const { state, issues } = reload(s);
    assert.deepStrictEqual(clone(issues), []);
    assert.strictEqual(state.pet.daily.day, day); assert.deepStrictEqual(clone(state.pet.daily.counts), counts);
    G.careAction(state, 'cuddle', { day }); // already past the XP-times for cuddles today: no new XP after reload
    assert.strictEqual(state.pet.xp, xp);
  });
}
test('midnight: a new local day starts fresh caps, the old day is kept only as history', () => {
  const s = G.freshState(), d1 = G.today(new Date(2027, 0, 3, 23, 59, 59)), d2 = G.today(new Date(2027, 0, 4, 0, 0, 1));
  for (let i = 0; i < 6; i++) G.careAction(s, 'cuddle', { day: d1 });
  const xp = s.pet.xp; const r = G.careAction(s, 'cuddle', { day: d2 });
  assert.ok(r.xp > 0); assert.strictEqual(s.pet.xp, xp + r.xp); assert.strictEqual(s.pet.daily.day, '2027-1-4');
});
test('padded keys from any source migrate to the canonical form; duplicates merge without inflating', () => {
  const s = clone(G.freshState());
  s.pet.daily = { day: '2027-01-03', xp: 12, counts: { cuddle: 3 } };
  s.pet.scrapbook = { meet: '2027-01-03' };
  s.daily = { '2027-01-03': { learn: 100, play: 50, other: 5, lessons: 1, q: 10, first: 8, hinted: 0 }, '2027-1-3': { learn: 100, play: 60, other: 5, lessons: 1, q: 10, first: 8, hinted: 0 } };
  s.time = { day: '2027-01-03', sec: 400 };
  const { state, issues } = G.normalize(s);
  assert.deepStrictEqual(clone(issues), []);
  assert.strictEqual(state.pet.daily.day, '2027-1-3'); assert.strictEqual(state.pet.daily.xp, 12);
  assert.strictEqual(state.pet.scrapbook.meet, '2027-1-3'); assert.strictEqual(state.time.day, '2027-1-3');
  assert.deepStrictEqual(Object.keys(state.daily), ['2027-1-3']);
  assert.strictEqual(state.daily['2027-1-3'].learn, 100); assert.strictEqual(state.daily['2027-1-3'].play, 60); // max, never summed
});

// ---------- SAFE-01: v1.9.0 rich save round-trips ----------
test('v1.9.0 rich save loads with no issues and keeps every field (its lost pet day now survives)', () => {
  const v = JSON.parse(V190), { state, issues, fromVersion } = G.loadFromRaw(V190);
  assert.strictEqual(fromVersion, 2); assert.deepStrictEqual(clone(issues), []);
  for (const k of ['name', 'coins', 'tickets', 'totalCoins', 'prog', 'history', 'inv', 'owned', 'stickers', 'village', 'bestGame', 'skills', 'time'])
    assert.deepStrictEqual(clone(state[k]), v[k], k);
  for (const k of Object.keys(v.pet)) assert.deepStrictEqual(clone(state.pet[k]), v.pet[k], 'pet.' + k);
  for (const [day, d] of Object.entries(v.daily)) for (const [f, n] of Object.entries(d)) assert.strictEqual(state.daily[day][f], n, `${day}.${f}`);
  assert.strictEqual(state.daily['2026-12-3'].petcare, 0); assert.strictEqual(state.daily['2026-12-3'].petplay, 0);
});
test('save → load → save is stable (idempotent) for v1.9.0, legacy and fresh saves', () => {
  const raws = [V190, fixture('legacy_rich.json'), fixture('legacy_early.json'), JSON.stringify(G.freshState())];
  for (const raw of raws) {
    const once = G.loadFromRaw(raw).state, twice = G.loadFromRaw(JSON.stringify(once));
    assert.deepStrictEqual(clone(twice.issues), []); assert.deepStrictEqual(clone(twice.state), clone(once));
  }
});
test('store round-trip of the v1.9.0 save writes and reads back the same state', () => {
  const storage = new FakeStorage({ [G.KEYS.save]: V190 }), store = G.createStore(storage);
  const first = store.load(); assert.strictEqual(first.status, 'ok');
  assert.ok(store.save(first.state).ok); const again = G.createStore(storage).load();
  assert.deepStrictEqual(clone(again.state), clone(first.state));
});

// ---------- POL-01: reporting keeps Mochi care and Mochi play apart from ticket games ----------
test('weekly summary and CSV report Mochi care and Mochi play separately from game time', () => {
  const s = G.freshState(), now = new Date(2027, 0, 3, 12).getTime(), d = G.dayEntry(s, G.today(new Date(now)));
  d.play = 600; d.petcare = 300; d.petplay = 240; d.other = 60;
  const w = G.weekSummary(s, now);
  assert.strictEqual(w.playMin, 10); assert.strictEqual(w.petCareMin, 5); assert.strictEqual(w.petPlayMin, 4); assert.strictEqual(w.otherMin, 1);
  const csv = G.reportCSV(s, now); assert.match(csv, /Mochi care minutes/); assert.match(csv, /2027-1-3,0,10,1,5,4,/);
});
