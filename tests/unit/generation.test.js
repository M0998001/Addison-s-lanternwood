// P1-05: every level must always produce exactly ten distinct, valid questions.
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');
const G = load();
const PER_LEVEL = +(process.env.LESSONS_PER_LEVEL || 1000);

test(`all 60 levels: ${PER_LEVEL} seeded lessons each are complete, distinct and valid`, () => {
  assert.strictEqual(G.SUBJECTS.length, 6);
  for (const s of G.SUBJECTS) {
    assert.strictEqual(s.levels.length, 10, s.key);
    s.levels.forEach((lv, i) => {
      for (let k = 0; k < PER_LEVEL; k++) {
        G.R.seed((i + 1) * 100003 + k * 7919 + s.key.length);
        const qs = G.buildLesson(lv.gens(), 10, s.levels.slice(0, i).reverse().map(x => x.gens()));
        assert.strictEqual(qs.length, 10, `${s.key} L${i + 1} seed ${k}`);
        assert.strictEqual(new Set(qs.map(G.lessonKey)).size, 10, `${s.key} L${i + 1} duplicates`);
        for (const q of qs) assert.strictEqual(G.validQuestion(q), null, `${s.key} L${i + 1}: ${G.validQuestion(q)} :: ${q.prompt}`);
      }
    });
  }
  G.R.seed();
});

test('same seed gives the same lesson (reproducible)', () => {
  const lv = G.SUBJECTS[0].levels[4];
  G.R.seed(42); const a = G.buildLesson(lv.gens()).map(G.lessonKey);
  G.R.seed(42); const b = G.buildLesson(lv.gens()).map(G.lessonKey);
  assert.deepStrictEqual(a, b); G.R.seed();
});

test('validator rejects broken questions', () => {
  const ok = G.MC('2 + 2 = ?', 4, [3, 5, 6]);
  assert.strictEqual(G.validQuestion(ok), null);
  assert.match(G.validQuestion(Object.assign({}, ok, { answer: '9' })), /exactly once/);
  assert.match(G.validQuestion(Object.assign({}, ok, { choices: [ok.choices[0], ok.choices[0]] })), /duplicate|exactly once/);
  assert.match(G.validQuestion(Object.assign({}, ok, { choices: [ok.choices[0]] })), /2-4/);
  assert.match(G.validQuestion(Object.assign({}, ok, { prompt: 'What is undefined?' })), /broken/);
  assert.match(G.validQuestion(G.NUM('x', 'NaN')), /broken|whole/);
  assert.match(G.validQuestion(G.NUM('half of 5', '2.5')), /whole number/);
  assert.match(G.validQuestion({ type: 'drag', prompt: 'x', answer: 'y' }), /unknown type/);
});

test('depleted pool falls back to easier levels', () => {
  let n = 0; const tiny = [G.W(() => G.MC(`Tiny ${n++ % 3}?`, 'a', ['b', 'c']))];
  let m = 0; const easier = [G.W(() => G.MC(`Easy ${m++}?`, 'a', ['b']))];
  const qs = G.buildLesson(tiny, 10, [easier]);
  assert.strictEqual(qs.length, 10);
  assert.strictEqual(qs.filter(q => q.prompt.startsWith('Tiny')).length, 3);
});

test('generator failure or empty pool throws a recoverable error, never a short lesson', () => {
  const broken = [G.W(() => { throw new Error('boom'); })];
  assert.throws(() => G.buildLesson(broken, 10), e => e.code === 'LESSON_INCOMPLETE');
  const tiny = [G.W(() => G.MC('Only one?', 'a', ['b']))];
  assert.throws(() => G.buildLesson(tiny, 10), e => e.code === 'LESSON_INCOMPLETE' && /Only 1 of 10/.test(e.message));
});
