// ---------- Utilities ----------
const R = {
  int(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  sample(arr, n) { return R.shuffle(arr).slice(0, n); },
  chance(p) { return Math.random() < p; },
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
    choices: all.map(v => ({ value: String(v), label: opts.label ? opts.label(v) : esc(v) })),
    answer: String(correct), style: opts.style || 'word', explain: opts.explain || '', autoSay: !!opts.autoSay
  };
}
// Numeric answer typed on a number pad
function NUM(prompt, answer, opts = {}) {
  return { type: 'num', prompt, say: opts.say || stripTags(prompt), visual: opts.visual || '', answer: String(answer), explain: opts.explain || '' };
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

// Build a lesson: take generators [{w: weight, f: fn}] and produce n unique questions
function buildLesson(gens, n = 10) {
  const qs = []; const keys = new Set(); let guard = 0;
  const total = gens.reduce((s, g) => s + (g.w || 1), 0);
  while (qs.length < n && guard++ < 400) {
    let r = Math.random() * total, gen = gens[0];
    for (const g of gens) { r -= (g.w || 1); if (r <= 0) { gen = g; break; } }
    let q; try { q = gen.f(); } catch (e) { console.error(e); continue; }
    if (!q) continue;
    const key = q.prompt + '|' + q.visual + '|' + q.answer;
    if (keys.has(key)) continue;
    keys.add(key); qs.push(q);
  }
  return qs;
}
const W = (f, w = 1) => ({ f, w });
