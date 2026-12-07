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
// Adds an explanation to a generator's questions when it has none: withWhy(gen, q => 'why…')
const withWhy = (f, why) => (...a) => { const q = f(...a); if (q && !q.explain) q.explain = why(q, stripTags(q.prompt)); return q; };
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
// Tap-to-build: tap tiles in the right order (letters → word, words → sentence, steps → routine).
function ORDER(prompt, items, opts = {}) {
  items = items.map(String); let idx = items.map((_, k) => k);
  for (let t = 0; t < 20; t++) { idx = R.shuffle(idx); if (idx.some((v, k) => items[v] !== items[k])) break; }
  return { type: 'order', prompt, say: opts.say || stripTags(prompt), visual: opts.visual || '', tiles: idx.map(k => items[k]), answer: items.join('|'), sep: opts.sep === undefined ? ' ' : opts.sep, style: opts.style || 'word', explain: opts.explain || '', ...tagFields(opts) };
}
// Set-the-clock: turn the hands with − / + buttons. step is how far the minute hand moves per tap.
function CLOCK(prompt, h, m, opts = {}) {
  const step = opts.step || 30; let sh, sm;
  do { sh = R.int(1, 12); sm = R.int(0, 60 / step - 1) * step; } while (sh === h && sm === m);
  return { type: 'clock', prompt, say: opts.say || stripTags(prompt), visual: '', answer: fmtTime(h, m), start: fmtTime(sh, sm), step, explain: opts.explain || '', ...tagFields(opts) };
}
function fmtTime(h, m) { return `${h}:${String(m).padStart(2, '0')}`; }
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
  const q = MC(prompt, correct, R.shuffle(wrongs), Object.assign({ visual: emoji ? `<div class="bigemoji">${emoji}</div>` : '', explain: typeof factWhy === 'function' ? factWhy(prompt) : '' }, extra));
  q.fromFact = true; return q;
}

// Classification generator: groups = {name: [items...]}; ask "Which one is a ___?"
function classifyQ(groups, askFmt, opts = {}) {
  const names = Object.keys(groups);
  const g = R.pick(names);
  const correct = R.pick(groups[g]);
  const pool = names.filter(n => n !== g).flatMap(n => groups[n]);
  const wrongs = R.sample(pool, 3);
  const nm = String(correct).replace(/^\S+\s+/, m => /\p{Extended_Pictographic}/u.test(m) ? '' : m);
  const why = opts.why ? opts.why(nm, g) : `${nm[0].toUpperCase() + nm.slice(1)} is ${/^(a|an) /.test(g) ? '' : (/^[aeiou]/.test(g) ? 'an ' : 'a ')}${g}. ${typeof GROUP_WHY === 'object' && GROUP_WHY[g] ? GROUP_WHY[g] : ''}`.trim();
  const q = MC(askFmt(g), correct, wrongs, Object.assign({ style: 'emoji', label: v => labelItem(v), explain: why }, opts));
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
  const nm = m ? m[2] : String(item);
  const why = `${nm[0].toUpperCase() + nm.slice(1)}: ${g}. ${typeof GROUP_WHY === 'object' && GROUP_WHY[g] ? GROUP_WHY[g] : ''}`.trim();
  return MC(itemFmt(item, nm), g, wrongs, Object.assign({ visual: vis, explain: why }, opts));
}

// A question is valid when it can be answered exactly one way. Returns null when valid, else a reason.
function validQuestion(q) {
  if (!q || typeof q !== 'object') return 'not an object';
  if (typeof q.prompt !== 'string' || (!stripTags(q.prompt) && !q.visual)) return 'empty prompt';
  if (typeof q.answer !== 'string' || q.answer === '') return 'no answer';
  const text = q.prompt + ' ' + (q.say || '') + ' ' + q.answer;
  if (/\bundefined\b|\bNaN\b|\bnull\b|\[object/.test(text)) return 'broken text';
  if (q.type === 'num') return /^\d{1,4}$/.test(q.answer) ? null : 'numeric answer not a whole number';
  if (q.type === 'order') {
    if (!Array.isArray(q.tiles) || q.tiles.length < 2 || q.tiles.length > 8 || q.tiles.some(t => typeof t !== 'string' || !t || /\bundefined\b|\bNaN\b/.test(t))) return 'bad tiles';
    const parts = q.answer.split('|');
    if (parts.slice().sort().join('|') !== q.tiles.slice().sort().join('|')) return 'tiles do not make the answer';
    return q.tiles.join('|') === q.answer ? 'tiles already in order' : null;
  }
  if (q.type === 'clock') {
    const ok = t => /^(1[0-2]|[1-9]):[0-5]\d$/.test(t) && +t.split(':')[1] % q.step === 0;
    if (![5, 15, 30].includes(q.step) || !ok(q.answer) || !ok(q.start) || q.start === q.answer) return 'bad clock';
    return null;
  }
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
  const fill = (pool, tries, poolIdx) => {
    const total = pool.reduce((s, g) => s + (g.w || 1), 0);
    for (let guard = 0; qs.length < n && guard < tries; guard++) {
      let r = R.rand() * total, gen = pool[0];
      for (const g of pool) { r -= (g.w || 1); if (r <= 0) { gen = g; break; } }
      const gi = pool.indexOf(gen);
      let q; try { q = gen.f(); } catch (e) { rejected.push('generator error: ' + e.message); continue; }
      if (!q) continue;
      const bad = validQuestion(q); if (bad) { rejected.push(bad); continue; }
      if (!q.explain && typeof mathExplain === 'function') q.explain = mathExplain(q);
      const key = lessonKey(q); if (keys.has(key)) continue;
      q.gi = gi; q.pool = poolIdx; // which generator made it, for "Try one like it"
      keys.add(key); qs.push(q);
    }
  };
  fill(gens, 600, 0);
  fallbacks.forEach((fb, k) => { if (qs.length < n) fill(fb, 300, k + 1); });
  if (qs.length < n) { const err = new Error(`Only ${qs.length} of ${n} questions could be made`); err.code = 'LESSON_INCOMPLETE'; err.rejected = rejected.slice(0, 10); throw err; }
  return qs;
}
const W = (f, w = 1) => ({ f, w });

// "Try one like it": a fresh question from the same generator as q (different from q), as multiple choice.
function likeQ(q, gens) {
  const g = gens && gens[q.gi];
  for (let t = 0; g && t < 40; t++) {
    let p; try { p = g.f(); } catch (e) { continue; }
    if (!p || (p.type !== 'mc' && p.type !== 'num')) continue;
    if (p.type === 'num') p = Object.assign(MC(p.prompt, +p.answer, nearNums(+p.answer, 5, 0, 3), { style: 'num', say: p.say, visual: p.visual, explain: p.explain, skill: p.skill, hint: p.hint }), { gi: q.gi });
    if (validQuestion(p) !== null || (p.prompt === q.prompt && p.answer === q.answer && p.visual === q.visual)) continue;
    if (!p.explain && typeof mathExplain === 'function') p.explain = mathExplain(p);
    p.practice = true; return p;
  }
  return null;
}
// 💡 Hint for any multiple-choice question: rules out one wrong answer (needs 3+ choices).
function hintRemoves(q) { const wrong = q.choices.map((c, k) => k).filter(k => q.choices[k].value !== q.answer); return q.choices.length >= 3 ? R.pick(wrong) : -1; }

// ---- Voices ----
// Ranks the device's speech voices so the most natural one is used automatically. Apple's downloadable
// "Premium"/"Enhanced" voices and Edge's "Natural" voices sound far better than the defaults; Apple's
// novelty and older Eloquence voices (Zarvox, Fred, Grandma…) are never picked.
const NOVELTY_VOICES = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandma|Grandpa|Rocko|Shelley|Flo|Eddy|Reed|Sandy|Deranged|Hysterical|Pipe Organ)\b/i;
const NICE_VOICES = /\b(Ava|Zoe|Samantha|Allison|Evan|Nicky|Susan|Joelle|Serena|Karen|Moira|Aria|Jenny|Ana|Libby|Sonia|Google US English)\b/i;
function voiceQuality(v) {
  const id = `${v.name} ${v.voiceURI || ''}`;
  if (/premium/i.test(id)) return 'premium';
  if (/enhanced|neural|natural/i.test(id)) return 'enhanced';
  return 'standard';
}
function voiceScore(v, online = true) {
  if (!v || !/^en/i.test(v.lang || '') || NOVELTY_VOICES.test(v.name || '')) return -1;
  if (v.localService === false && !online) return -1;
  let s = { premium: 100, enhanced: 80, standard: 0 }[voiceQuality(v)];
  if (/^en[-_]US/i.test(v.lang)) s += 20; else if (/^en[-_](GB|AU|IE|CA|NZ)/i.test(v.lang)) s += 10;
  if (NICE_VOICES.test(v.name)) s += 15;
  if (/compact/i.test(v.voiceURI || '')) s -= 10;
  return s;
}
const rankVoices = (voices, online = true) => voices.filter(v => voiceScore(v, online) >= 0).sort((a, b) => voiceScore(b, online) - voiceScore(a, online));
