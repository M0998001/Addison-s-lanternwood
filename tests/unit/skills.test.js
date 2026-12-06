// Phase 2: skill mastery, spaced review, recommendations, daily log, hints and practice questions.
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');
const G = load();
const clone = x => JSON.parse(JSON.stringify(x));
const DAY = 864e5, T0 = new Date(2026, 11, 6, 12).getTime();
const out = (skill, ok, hinted = false) => ({ skill, ok, hinted });

test('mastery needs 8 of the last 10 first-try answers without hints', () => {
  const s = G.freshState();
  G.recordSkillOutcomes(s, 'math', 2, Array(7).fill(out('math.add10', true)), T0);
  assert.strictEqual(s.skills['math.add10'].mastered, 0, 'not enough answers yet');
  const newly = G.recordSkillOutcomes(s, 'math', 2, [out('math.add10', true)], T0);
  assert.deepStrictEqual(clone(newly), ['math.add10']);
  const k = s.skills['math.add10'];
  assert.strictEqual(k.due, T0 + 1 * DAY, 'first review after 1 day');
  // hinted answers don't count toward mastery
  const h = G.freshState();
  G.recordSkillOutcomes(h, 'math', 2, Array(10).fill(out('math.add10', true, true)), T0);
  assert.strictEqual(h.skills['math.add10'].mastered, 0); assert.strictEqual(h.skills['math.add10'].hinted, 10);
});
test('questions without a fine skill count toward their level', () => {
  const s = G.freshState();
  G.recordSkillOutcomes(s, 'reading', 4, [out(undefined, true)], T0);
  assert.ok(s.skills['reading.L4']); assert.match(G.skillInfo('reading.L4').name, /Reading 4/);
});
test('reviews: good → longer gap (1, 3, 7 days, then 21); poor → back to 1 day; never un-mastered', () => {
  const s = G.freshState();
  G.recordSkillOutcomes(s, 'math', 2, Array(10).fill(out('math.add10', true)), T0);
  const k = s.skills['math.add10'];
  let t = k.due;
  G.recordSkillOutcomes(s, 'math', 2, Array(3).fill(out('math.add10', true)), t);
  assert.strictEqual(k.stage, 1); assert.strictEqual(k.due, t + 3 * DAY);
  t = k.due; G.recordSkillOutcomes(s, 'math', 2, Array(3).fill(out('math.add10', true)), t);
  assert.strictEqual(k.due, t + 7 * DAY);
  t = k.due; G.recordSkillOutcomes(s, 'math', 2, Array(3).fill(out('math.add10', true)), t);
  assert.strictEqual(k.due, t + 21 * DAY, 'occasional review after the last interval');
  t = k.due; G.recordSkillOutcomes(s, 'math', 2, [out('math.add10', false), out('math.add10', false)], t);
  assert.strictEqual(k.stage, 0); assert.strictEqual(k.due, t + 1 * DAY); assert.ok(k.mastered > 0, 'still mastered');
  // answering before a review is due doesn't move the schedule
  const due = k.due; G.recordSkillOutcomes(s, 'math', 2, [out('math.add10', true)], due - DAY / 2);
  assert.strictEqual(k.due, due);
});
test('custom review intervals are used', () => {
  const s = G.freshState(); s.settings.reviewDays = [2, 5, 14];
  G.recordSkillOutcomes(s, 'math', 2, Array(10).fill(out('math.add10', true)), T0);
  assert.strictEqual(s.skills['math.add10'].due, T0 + 2 * DAY);
});
test('recommendation order: assignment, then weakest skill, then due review; only unlocked levels', () => {
  const s = G.freshState(); s.prog.math.unlocked = 3;
  assert.strictEqual(G.recommendation(s, T0), null);
  G.recordSkillOutcomes(s, 'math', 2, Array(10).fill(out('math.add10', true)), T0);
  let r = G.recommendation(s, T0 + 2 * DAY); assert.strictEqual(r.kind, 'review'); assert.strictEqual(r.lvl, 2);
  G.recordSkillOutcomes(s, 'math', 3, [true, false, false, false, false, true].map(ok => out('math.add20', ok)), T0);
  r = G.recommendation(s, T0 + 2 * DAY); assert.strictEqual(r.kind, 'practice'); assert.strictEqual(r.skill, 'math.add20');
  s.assignment = { subj: 'history', lvl: 5, set: T0, doneDay: null };
  r = G.recommendation(s, T0); assert.strictEqual(r.kind, 'assigned'); assert.strictEqual(r.lvl, 1, 'capped to unlocked level');
  s.assignment.doneDay = G.today(new Date(T0)); assert.notStrictEqual(G.recommendation(s, T0).kind, 'assigned');
  s.assignment = null; s.settings.reviewOn = false; assert.strictEqual(G.recommendation(s, T0 + 2 * DAY), null);
  // a skill whose level is locked is never suggested
  const t = G.freshState(); G.recordSkillOutcomes(t, 'math', 3, Array(6).fill(out('math.add20', false)), T0);
  assert.strictEqual(G.recommendation(t, T0), null);
});
test('daily log separates learning/games/other, keeps 120 days, and sums a week', () => {
  const s = G.freshState();
  for (let i = 0; i < 130; i++) { const d = G.dayEntry(s, G.today(new Date(T0 - i * DAY))); d.learn = 600; d.play = 120; }
  assert.strictEqual(Object.keys(s.daily).length, 120);
  assert.ok(s.daily[G.today(new Date(T0))], 'newest kept');
  G.logLesson(s, [out('math.add10', true), out('math.add10', true, true), out('math.add10', false)], T0);
  const w = G.weekSummary(s, T0);
  assert.strictEqual(w.days.length, 7); assert.strictEqual(w.learnMin, 70); assert.strictEqual(w.playMin, 14);
  assert.strictEqual(w.lessons, 1); assert.strictEqual(w.first, 1); assert.strictEqual(w.hinted, 1);
  assert.strictEqual(s.stats.firstQ, 3); assert.strictEqual(s.stats.firstOk, 1);
  assert.match(G.reportCSV(s, T0), /Learning minutes/);
});
test('new save fields survive a save/load and backups; bad values are rejected on import', () => {
  const s = G.freshState(); s.prog.math.unlocked = 3;
  G.recordSkillOutcomes(s, 'math', 2, Array(10).fill(out('math.add10', true)), T0);
  G.logLesson(s, [out('math.add10', true)], T0);
  s.assignment = { subj: 'math', lvl: 3, set: T0, doneDay: null }; s.seenTeach = ['add10']; s.settings.gameLimit = 20; s.settings.relaxedGames = true; s.settings.calm = true; s.settings.teach = 'always';
  const back = G.normalize(clone(s)); assert.deepStrictEqual(clone(back.issues), []);
  for (const k of ['skills', 'daily', 'assignment', 'seenTeach']) assert.deepStrictEqual(clone(back.state[k]), clone(s[k]), k);
  const r = G.parseBackup(G.backupCode(s)); assert.ok(r.ok, r.errors); assert.deepStrictEqual(clone(r.state.skills), clone(s.skills));
  const bad = [b => b.state.skills = { 'Bad Id!': {} }, b => b.state.skills['math.add10'].recent = 'xyz', b => b.state.daily = { 'not-a-day': {} }, b => b.state.assignment = { subj: 'hack', lvl: 1 },
    b => b.state.settings.reviewDays = [7, 3], b => b.state.settings.teach = 'sometimes', b => b.state.settings.gameLimit = -5, b => b.state.seenTeach = [123]];
  for (const f of bad) { const b = G.exportBackup(s); f(b); assert.strictEqual(G.parseBackup(JSON.stringify(b)).ok, false, f.toString()); }
});
test('hinted questions are valid and "try one like it" makes valid, similar practice questions', () => {
  const lv2 = G.SUBJECTS.find(s => s.key === 'math').levels[1], lv3 = G.SUBJECTS.find(s => s.key === 'math').levels[2];
  let hinted = 0;
  for (let k = 0; k < 400; k++) {
    G.R.seed(k);
    for (const q of G.buildLesson((k % 2 ? lv2 : lv3).gens())) {
      if (!q.hint) continue; hinted++;
      assert.ok(G.SKILL_INFO[q.skill], q.skill);
      const p = G.similarQ(q);
      assert.strictEqual(G.validQuestion(p), null, p.prompt); assert.strictEqual(p.practice, true);
      assert.strictEqual(p.hint.kind, q.hint.kind); assert.strictEqual(p.skill, q.skill);
      const h = p.hint, ans = h.kind === 'add' ? h.a + h.b : h.kind === 'sub' ? h.a - h.b : h.total - h.a;
      assert.strictEqual(String(ans), p.answer, 'hint pictures match the answer');
    }
  }
  assert.ok(hinted > 2000, `only ${hinted} hinted questions`); G.R.seed();
});
