// ---------- Utilities ----------
// Random source is swappable so tests can run seeded, reproducible lessons.
function mulberry32(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = {
  rand: Math.random,
  seed(n) { R.rand = n === undefined ? Math.random : mulberry32(n); },
  int(a, b) { return a + Math.floor(R.rand() * (b - a + 1)); },
  pick(arr) { return arr[Math.floor(R.rand() * arr.length)]; },
  shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  sample(arr, n) { return R.shuffle(arr).slice(0, n); },
  chance(p) { return R.rand() < p; },
  // pick n items from arr excluding any equal to items in `not`
  others(arr, not, n) { const ex = new Set([].concat(not).map(String)); return R.sample(arr.filter(x => !ex.has(String(x))), n); }
};

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// Build a multiple-choice question.
// correct: string|number; wrongs: array; opts: {say, visual, style, explain, labels}
function MC(prompt, correct, wrongs, opts = {}) {
  const seen = new Set([String(correct)]);
  const w = [];
  for (const x of wrongs) { const k = String(x); if (!seen.has(k)) { seen.add(k); w.push(x); } }
  const n = opts.n || 4;
  const all = R.shuffle([correct].concat(w.slice(0, n - 1)));
  return {
    type: 'mc', prompt, say: opts.say || stripTags(prompt), visual: opts.visual || '',
    choices: all.map(v => { const c = { value: String(v), label: opts.label ? opts.label(v) : esc(v) }; if (opts.sayChoice) c.say = String(opts.sayChoice(v)); return c; }),
    answer: String(correct), style: opts.style || 'word', explain: opts.explain || '', autoSay: !!opts.autoSay,
    readChoices: opts.readChoices !== false, ...tagFields(opts)
  };
}
// Optional teaching data: skill id (for mastery tracking) and hint (for the 💡 Hint button)
function tagFields(opts) { const t = {}; if (opts.skill) t.skill = opts.skill; if (opts.hint) t.hint = opts.hint; return t; }
// Marks a question type whose choices must NOT be read aloud: hearing them would give the answer away
// (e.g. "find the word you hear") or the choices sound the same (spelling choices, homophones).
const noRead = f => (...a) => { const q = f(...a); if (q) q.readChoices = false; return q; };
// What the "Read the answers" button says for one choice.
const SYMBOL_WORDS = { '<': 'less than', '>': 'greater than', '=': 'equal to', '.': 'period', '?': 'question mark', '!': 'exclamation point' };
function choiceSpeech(c) {
  if (c.say) return c.say;
  if (SYMBOL_WORDS[c.value]) return SYMBOL_WORDS[c.value];
  const t = stripTags(c.label).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, '').replace(/\s+/g, ' ').trim();
  return t || c.value;
}
// Numeric answer typed on a number pad
function NUM(prompt, answer, opts = {}) {
  return { type: 'num', prompt, say: opts.say || stripTags(prompt), visual: opts.visual || '', answer: String(answer), explain: opts.explain || '', ...tagFields(opts) };
}
function stripTags(s) { return String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }

// Near-number distractors
function nearNums(ans, count = 3, min = 0, spread = 3) {
  const out = new Set();
  let guard = 0;
  while (out.size < count && guard++ < 200) {
    const d = R.int(-spread, spread);
    const v = ans + d;
    if (d !== 0 && v >= min) out.add(v);
  }
  let k = 1; while (out.size < count) { out.add(ans + spread + k++); }
  return [...out];
}

// Generic fact bank question: [prompt, correct, [wrongs], emoji?]
function fromFact(f, extra = {}) {
  const [prompt, correct, wrongs, emoji] = f;
  return MC(prompt, correct, R.shuffle(wrongs), Object.assign({ visual: emoji ? `<div class="bigemoji">${emoji}</div>` : '' }, extra));
}

// Classification generator: groups = {name: [items...]}; ask "Which one is a ___?"
function classifyQ(groups, askFmt, opts = {}) {
  const names = Object.keys(groups);
  const g = R.pick(names);
  const correct = R.pick(groups[g]);
  const pool = names.filter(n => n !== g).flatMap(n => groups[n]);
  const wrongs = R.sample(pool, 3);
  const q = MC(askFmt(g), correct, wrongs, Object.assign({ style: 'emoji', label: v => labelItem(v) }, opts));
  return q;
}
// Items may be "🍎 apple" — show emoji big with word
function labelItem(v) {
  const s = String(v); const m = s.match(/^(\S+)\s+(.+)$/);
  if (m && /\p{Extended_Pictographic}/u.test(m[1])) return `<span class="ce">${m[1]}</span><span class="cw">${esc(m[2])}</span>`;
  return esc(s);
}
// Sort "which group does X belong to"
function groupOfQ(groups, itemFmt, opts = {}) {
  const names = Object.keys(groups);
  const g = R.pick(names);
  const item = R.pick(groups[g]);
  const wrongs = R.others(names, g, 3);
  const m = String(item).match(/^(\S+)\s+(.+)$/);
  const vis = m ? `<div class="bigemoji">${m[1]}</div><div class="caption">${esc(m[2])}</div>` : '';
  return MC(itemFmt(item, m ? m[2] : item), g, wrongs, Object.assign({ visual: vis }, opts));
}

// A question is valid when it can be answered exactly one way. Returns null when valid, else a reason.
function validQuestion(q) {
  if (!q || typeof q !== 'object') return 'not an object';
  if (typeof q.prompt !== 'string' || (!stripTags(q.prompt) && !q.visual)) return 'empty prompt';
  if (typeof q.answer !== 'string' || q.answer === '') return 'no answer';
  const text = q.prompt + ' ' + (q.say || '') + ' ' + q.answer;
  if (/\bundefined\b|\bNaN\b|\bnull\b|\[object/.test(text)) return 'broken text';
  if (q.type === 'num') return /^\d{1,4}$/.test(q.answer) ? null : 'numeric answer not a whole number';
  if (q.type !== 'mc') return 'unknown type';
  if (!Array.isArray(q.choices) || q.choices.length < 2 || q.choices.length > 4) return 'needs 2-4 choices';
  const vals = q.choices.map(c => c && c.value), labels = q.choices.map(c => c && c.label);
  if (vals.some(v => typeof v !== 'string' || v === '') || labels.some(l => typeof l !== 'string' || l === '')) return 'empty choice';
  if (new Set(vals).size !== vals.length) return 'duplicate choice values';
  if (new Set(labels).size !== labels.length) return 'duplicate choice labels';
  if (vals.filter(v => v === q.answer).length !== 1) return 'answer not exactly once in choices';
  if (labels.some(l => /\bundefined\b|\bNaN\b|\[object/.test(l))) return 'broken choice';
  return null;
}
const lessonKey = q => q.prompt + '|' + q.visual + '|' + q.answer;

// Build a lesson of exactly n distinct, valid questions.
// gens: weighted generators for the level. fallbacks: generator lists from easier levels of the same
// subject, used only if the level's own pool runs dry. Throws if n questions still cannot be made.
function buildLesson(gens, n = 10, fallbacks = []) {
  const qs = []; const keys = new Set(); const rejected = [];
  const fill = (pool, tries) => {
    const total = pool.reduce((s, g) => s + (g.w || 1), 0);
    for (let guard = 0; qs.length < n && guard < tries; guard++) {
      let r = R.rand() * total, gen = pool[0];
      for (const g of pool) { r -= (g.w || 1); if (r <= 0) { gen = g; break; } }
      let q; try { q = gen.f(); } catch (e) { rejected.push('generator error: ' + e.message); continue; }
      if (!q) continue;
      const bad = validQuestion(q); if (bad) { rejected.push(bad); continue; }
      const key = lessonKey(q); if (keys.has(key)) continue;
      keys.add(key); qs.push(q);
    }
  };
  fill(gens, 600);
  for (const fb of fallbacks) { if (qs.length >= n) break; fill(fb, 300); }
  if (qs.length < n) { const err = new Error(`Only ${qs.length} of ${n} questions could be made`); err.code = 'LESSON_INCOMPLETE'; err.rejected = rejected.slice(0, 10); throw err; }
  return qs;
}
const W = (f, w = 1) => ({ f, w });
