const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./load');
const G = load();
const N = +(process.env.LESSONS_PER_LEVEL || 150);

test('every generated question has a "why" explanation', () => {
  const missing = new Set();
  for (const s of G.SUBJECTS) s.levels.forEach((lv, i) => {
    for (let k = 0; k < N; k++) {
      G.R.seed(9000 + k * 31 + i);
      for (const q of G.buildLesson(lv.gens())) if (!q.explain || q.explain.length < 8 || /undefined|NaN/.test(q.explain)) missing.add(`${s.key} L${i + 1}: ${G.stripTags(q.prompt)} → ${q.explain}`);
    }
  });
  assert.deepStrictEqual([...missing].slice(0, 10), []);
});

test('every fact-bank question has its own FACT_WHY entry', () => {
  const missing = [];
  for (const s of G.SUBJECTS) s.levels.forEach(lv => {
    for (let k = 0; k < 60; k++) { G.R.seed(k); for (const g of lv.gens()) { const q = g.f(); if (q && q.fromFact && !G.FACT_WHY[q.prompt]) missing.push(q.prompt); } }
  });
  assert.deepStrictEqual([...new Set(missing)], []);
});

test('"try one like it" works for every question type and comes from the same generator', () => {
  let made = 0;
  for (const s of G.SUBJECTS) s.levels.forEach((lv, i) => {
    for (let k = 0; k < 20; k++) {
      G.R.seed(500 + k * 7 + i);
      const fbs = s.levels.slice(0, i).reverse().map(x => x.gens());
      for (const q of G.buildLesson(lv.gens(), 10, fbs)) {
        assert.ok(Number.isInteger(q.gi), 'question has a generator index');
        const pool = q.pool ? fbs[q.pool - 1] : lv.gens();
        const p = G.likeQ(q, pool);
        if (!p) continue;
        made++;
        assert.strictEqual(G.validQuestion(p), null, `${s.key} L${i + 1}: ${p.prompt}`);
        assert.strictEqual(p.type, 'mc');
        assert.ok(p.explain, `practice has an explanation: ${p.prompt}`);
      }
    }
  });
  assert.ok(made > 900, `made ${made}`);
});

test('generic hint removes a wrong answer and only for 3+ choices', () => {
  G.R.seed(3);
  for (let k = 0; k < 200; k++) {
    const q = G.MC('Pick', 'a', ['b', 'c', 'd'].slice(0, 1 + (k % 3)));
    const r = G.hintRemoves(q);
    if (q.choices.length < 3) assert.strictEqual(r, -1);
    else assert.notStrictEqual(q.choices[r].value, q.answer);
  }
});

test('every level has Pip teaching tips', () => {
  for (const s of G.SUBJECTS) s.levels.forEach((lv, i) => {
    const t = G.LEVEL_TIPS[`${s.key}:${i + 1}`];
    assert.ok(Array.isArray(t) && t.length >= 1 && t.every(x => typeof x === 'string' && x.length > 20), `${s.key}:${i + 1}`);
  });
  assert.strictEqual(Object.keys(G.LEVEL_TIPS).length, 60);
});
