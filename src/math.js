// ---------- MATH ----------
const COUNT_EMOJI = ['🍎','⭐','🐞','🌸','🐟','🍓','🦋','🍄','🐸','🌙','🎈','🐢','🍪','🐝','🌼'];
function emojiGroup(n, e) { return `<div class="egroup">${Array(n).fill(`<span>${e}</span>`).join('')}</div>`; }
function tenBlocks(tens, ones) {
  let h = '<div class="blocks">';
  for (let i = 0; i < tens; i++) h += '<div class="rod">' + '<i></i>'.repeat(10) + '</div>';
  h += '<div class="units">' + '<i></i>'.repeat(ones) + '</div></div>';
  return h;
}
function clockSVG(h, m) {
  const ma = m * 6, ha = (h % 12) * 30 + m * 0.5;
  let ticks = '';
  for (let i = 1; i <= 12; i++) { const a = i * 30 * Math.PI / 180; ticks += `<text x="${60 + 42 * Math.sin(a)}" y="${64 - 42 * Math.cos(a)}" font-size="12" text-anchor="middle" fill="#3b2f4a" font-family="ui-rounded,sans-serif" font-weight="700">${i}</text>`; }
  for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180; const r1 = i % 5 ? 52 : 49; ticks += `<line x1="${60 + r1 * Math.sin(a)}" y1="${60 - r1 * Math.cos(a)}" x2="${60 + 54 * Math.sin(a)}" y2="${60 - 54 * Math.cos(a)}" stroke="#3b2f4a" stroke-width="${i % 5 ? 0.6 : 1.5}"/>`; }
  return `<svg class="clock" viewBox="0 0 120 120"><circle cx="60" cy="60" r="57" fill="#fffaf0" stroke="#7a5c8e" stroke-width="4"/>${ticks}
  <line x1="60" y1="60" x2="${60 + 26 * Math.sin(ha * Math.PI / 180)}" y2="${60 - 26 * Math.cos(ha * Math.PI / 180)}" stroke="#2d2440" stroke-width="5" stroke-linecap="round"/>
  <line x1="60" y1="60" x2="${60 + 40 * Math.sin(ma * Math.PI / 180)}" y2="${60 - 40 * Math.cos(ma * Math.PI / 180)}" stroke="#d0644b" stroke-width="3" stroke-linecap="round"/>
  <circle cx="60" cy="60" r="3.5" fill="#2d2440"/></svg>`;
}
const COINS = { penny: { v: 1, c: '#c47a45', r: 17, t: '1¢' }, nickel: { v: 5, c: '#b9bcc2', r: 20, t: '5¢' }, dime: { v: 10, c: '#d3d6db', r: 15, t: '10¢' }, quarter: { v: 25, c: '#c9ccd2', r: 23, t: '25¢' } };
function coinRow(list) {
  return '<div class="coins">' + list.map(k => { const c = COINS[k]; return `<svg width="${(c.r * 2 + 4) * 1.9}" height="${(c.r * 2 + 4) * 1.9}" viewBox="0 0 ${c.r * 2 + 4} ${c.r * 2 + 4}"><circle cx="${c.r + 2}" cy="${c.r + 2}" r="${c.r}" fill="${c.c}" stroke="#6b5b4b" stroke-width="2"/><text x="${c.r + 2}" y="${c.r + 7}" text-anchor="middle" font-size="${c.r * 0.7}" font-weight="700" fill="#3b2f2a" font-family="sans-serif">${c.t}</text></svg>`; }).join('') + '</div>';
}
function fractionSVG(parts, shaded, shape = 'rect') {
  if (shape === 'circle') {
    let s = '<svg class="frac" viewBox="0 0 120 120">';
    for (let i = 0; i < parts; i++) {
      const a1 = (i / parts) * 2 * Math.PI - Math.PI / 2, a2 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
      const x1 = 60 + 52 * Math.cos(a1), y1 = 60 + 52 * Math.sin(a1), x2 = 60 + 52 * Math.cos(a2), y2 = 60 + 52 * Math.sin(a2);
      s += `<path d="M60 60 L${x1} ${y1} A52 52 0 ${parts === 1 ? 1 : 0} 1 ${x2} ${y2} Z" fill="${i < shaded ? '#e58fb0' : '#fffaf0'}" stroke="#5a4870" stroke-width="2.5"/>`;
    }
    return s + '</svg>';
  }
  const w = 200 / parts; let s = '<svg class="frac" viewBox="0 0 204 64">';
  for (let i = 0; i < parts; i++) s += `<rect x="${2 + i * w}" y="2" width="${w}" height="60" fill="${i < shaded ? '#7fc4b8' : '#fffaf0'}" stroke="#5a4870" stroke-width="2.5"/>`;
  return s + '</svg>';
}
function arraySVG(rows, cols, e) { return `<div class="arr" style="grid-template-columns:repeat(${cols},auto)">${Array(rows * cols).fill(`<span>${e}</span>`).join('')}</div>`; }
function rectGrid(w, h, showGrid = true) {
  const u = Math.min(24, 220 / Math.max(w, h));
  let s = `<svg class="area" viewBox="0 0 ${w * u + 40} ${h * u + 30}"><g transform="translate(20,6)">`;
  if (showGrid) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) s += `<rect x="${i * u}" y="${j * u}" width="${u}" height="${u}" fill="#d9eef0" stroke="#7aa9b0"/>`;
  else s += `<rect x="0" y="0" width="${w * u}" height="${h * u}" fill="#d9eef0" stroke="#5a4870" stroke-width="2"/>`;
  s += `<text x="${w * u / 2}" y="${h * u + 18}" text-anchor="middle" font-size="13" font-family="ui-rounded,sans-serif" fill="#3b2f4a">${w}</text><text x="-12" y="${h * u / 2 + 4}" text-anchor="middle" font-size="13" font-family="ui-rounded,sans-serif" fill="#3b2f4a">${h}</text>`;
  return s + '</g></svg>';
}
const NAMES = ['Mia', 'Leo', 'Ava', 'Sam', 'Ivy', 'Max', 'Zoe', 'Ben', 'Lily', 'Owen', 'Nora', 'Eli', 'Ruby', 'Finn', 'June', 'Theo'];
const THINGS = [['apples', '🍎'], ['shells', '🐚'], ['stickers', '⭐'], ['acorns', '🌰'], ['cookies', '🍪'], ['marbles', '🔮'], ['flowers', '🌸'], ['books', '📚'], ['leaves', '🍂'], ['pencils', '✏️'], ['buttons', '🔘'], ['berries', '🫐']];

function addQ(maxSum, opts = {}) {
  const a = R.int(opts.minA || 0, maxSum), b = R.int(opts.minB || 0, maxSum - a);
  const ans = a + b, t = { skill: ans <= 10 ? 'math.add10' : 'math.add20', hint: { kind: 'add', a, b } };
  if (opts.num) return NUM(`${a} + ${b} = ?`, ans, { say: `What is ${a} plus ${b}?`, ...t });
  return MC(`${a} + ${b} = ?`, ans, nearNums(ans, 5, 0, 3), { style: 'num', say: `What is ${a} plus ${b}?`, ...t });
}
function subQ(max, opts = {}) {
  const a = R.int(opts.minA || 1, max), b = R.int(0, a);
  const ans = a - b, t = { skill: a <= 10 ? 'math.sub10' : 'math.sub20', hint: { kind: 'sub', a, b } };
  if (opts.num) return NUM(`${a} − ${b} = ?`, ans, { say: `What is ${a} minus ${b}?`, ...t });
  return MC(`${a} − ${b} = ?`, ans, nearNums(ans, 5, 0, 3), { style: 'num', say: `What is ${a} minus ${b}?`, ...t });
}
function wordAdd(max) {
  const n = R.pick(NAMES), [t, e] = R.pick(THINGS), a = R.int(2, Math.floor(max * 0.6)), b = R.int(1, max - a);
  const p = `${n} has ${a} ${t}. ${n} gets ${b} more. How many ${t} now?`;
  return MC(p, a + b, nearNums(a + b, 5, 0, 3), { style: 'num', explain: `${n} had ${a} and got ${b} more: ${a} + ${b} = ${a + b}.`, visual: max <= 20 ? `<div class="bigemoji">${e}</div>` : '', ...(a + b <= 20 ? { skill: a + b <= 10 ? 'math.add10' : 'math.add20', hint: { kind: 'add', a, b } } : {}) });
}
function wordSub(max) {
  const n = R.pick(NAMES), [t, e] = R.pick(THINGS), a = R.int(3, max), b = R.int(1, a - 1);
  const v = R.pick(['gives away', 'eats', 'loses', 'shares']);
  const verb = (t === 'cookies' || t === 'apples' || t === 'berries') ? v : R.pick(['gives away', 'loses', 'shares']);
  const p = `${n} has ${a} ${t}. ${n} ${verb} ${b}. How many ${t} are left?`;
  return MC(p, a - b, nearNums(a - b, 5, 0, 3), { style: 'num', visual: `<div class="bigemoji">${e}</div>`, ...(a <= 20 ? { skill: a <= 10 ? 'math.sub10' : 'math.sub20', hint: { kind: 'sub', a, b } } : {}) });
}

const MATH = [
  { title: 'Counting Lanterns', desc: 'Count, compare and order numbers to 20', gens: () => [
    W(() => { const n = R.int(3, 15), e = R.pick(COUNT_EMOJI); return MC('How many do you see?', n, nearNums(n, 5, 1, 2), { visual: emojiGroup(n, e), style: 'num', explain: `Touch each one as you count: there are ${n}.` }); }, 3),
    W(() => { const n = R.int(1, 19); return MC(`What number comes right after ${n}?`, n + 1, [n - 1, n + 2, n], { style: 'num', explain: `Count up: ${n}, ${n + 1}. After means one more.` }); }),
    W(() => { const n = R.int(2, 20); return MC(`What number comes right before ${n}?`, n - 1, [n + 1, n - 2, n], { style: 'num', explain: `Count up: ${n - 1}, ${n}. Before means one less.` }); }),
    W(() => orderNumsQ(0, 20, 3)),
    W(() => { const a = R.int(0, 20); let b = R.int(0, 20); while (b === a) b = R.int(0, 20); return MC('Which number is bigger?', Math.max(a, b), [Math.min(a, b)], { style: 'num', n: 2, explain: `${Math.max(a, b)} comes later when you count, so it is bigger.` }); }, 2),
    W(() => { const a = R.int(0, 20); let b = R.int(0, 20); while (b === a) b = R.int(0, 20); return MC('Which number is smaller?', Math.min(a, b), [Math.max(a, b)], { style: 'num', n: 2, explain: `${Math.min(a, b)} comes first when you count, so it is smaller.` }); }),
    W(() => { const n = R.int(1, 5), m = n + R.int(1, 4), e1 = R.pick(COUNT_EMOJI); return MC('Which group has MORE?', 'B', ['A'], { n: 2, explain: `Group B has ${m} and group A has ${n}. ${m} is more.`, visual: `<div class="twogroups"><div><b>A</b>${emojiGroup(n, e1)}</div><div><b>B</b>${emojiGroup(m, e1)}</div></div>` }); }),
  ]},
  { title: 'Adding & Taking Away', desc: 'Add and subtract within 10', gens: () => [
    W(() => addQ(10), 3), W(() => subQ(10), 3),
    W(() => { const a = R.int(1, 5), b = R.int(1, 5), e = R.pick(COUNT_EMOJI); return MC(`${a} + ${b} = ?`, a + b, nearNums(a + b, 5, 1, 2), { style: 'num', visual: `<div class="twogroups">${emojiGroup(a, e)}<b class="op">+</b>${emojiGroup(b, e)}</div>`, say: `What is ${a} plus ${b}?`, skill: 'math.add10', hint: { kind: 'add', a, b } }); }, 2),
    W(() => wordAdd(10)), W(() => wordSub(10)),
    W(() => { const t = 10, a = R.int(0, 10); return MC(`${a} + ? = 10`, t - a, nearNums(t - a, 5, 0, 2), { style: 'num', say: `${a} plus what number makes 10?`, skill: 'math.missing', hint: { kind: 'missing', a, total: t } }); }),
  ]},
  { title: 'Number Friends to 20', desc: 'Add & subtract within 20, missing numbers', gens: () => [
    W(() => addQ(20, { minA: 3 }), 2), W(() => subQ(20, { minA: 8 }), 2),
    W(() => addQ(20, { minA: 5, num: true })), W(() => subQ(20, { minA: 10, num: true })),
    W(() => { const s = R.int(6, 20), a = R.int(1, s - 1); return MC(`${a} + ? = ${s}`, s - a, nearNums(s - a, 5, 0, 2), { style: 'num', say: `${a} plus what number equals ${s}?`, skill: 'math.missing', hint: { kind: 'missing', a, total: s } }); }, 2),
    W(() => wordAdd(20)), W(() => wordSub(20)), W(() => numberLineQ(20), 2),
    W(() => { const d = R.int(1, 9); return MC(`10 + ${d} = ?`, 10 + d, [d, 10 + d + 1, 10 + d - 1], { style: 'num', say: `What is 10 plus ${d}?`, skill: 'math.add20', hint: { kind: 'add', a: 10, b: d } }); }),
  ]},
  { title: 'Tens & Ones', desc: 'Place value to 120, skip counting', gens: () => [
    W(() => { const t = R.int(1, 9), o = R.int(0, 9); return MC('What number do the blocks show?', t * 10 + o, [o * 10 + t, t * 10 + o + 10, t + o].filter(x => x !== t * 10 + o), { style: 'num', visual: tenBlocks(t, o), explain: `Each long rod is 10. ${t} tens and ${o} ones make ${t * 10 + o}.` }); }, 3),
    W(() => { const n = R.int(11, 99), t = Math.floor(n / 10), o = n % 10; return MC(`How many TENS are in ${n}?`, t, [o, t + 1, n].filter(x => x !== t), { style: 'num', explain: `In ${n}, the ${t} is in the tens place: ${t} tens and ${o} ones.` }); }, 2),
    W(() => { const by = R.pick([2, 5, 10]), s = by * R.int(1, 6); const seq = [s, s + by, s + 2 * by]; return MC(`What comes next? ${seq.join(', ')}, ___`, s + 3 * by, [s + 3 * by + 1, s + 2 * by + 1, s + 4 * by], { style: 'num', say: `Skip counting: ${seq.join(', ')}. What comes next?`, explain: `Each number is ${by} more: ${s + 2 * by} + ${by} = ${s + 3 * by}.` }); }, 2),
    W(() => { const a = R.int(20, 120); let b = R.int(20, 120); while (b === a) b = R.int(20, 120); const sym = a > b ? '>' : '<'; return MC(`${a} ___ ${b}`, sym, [sym === '>' ? '<' : '>', '='], { n: 3, say: `Which sign goes between ${a} and ${b}? Greater than, less than, or equal?`, explain: 'The open mouth eats the bigger number!' }); }, 2),
    W(() => orderNumsQ(20, 120, 4)),
    W(() => { const n = R.int(10, 110); const t = R.pick([10, 1]); const ans = n + t; return MC(`What is ${t === 10 ? 'ten' : 'one'} more than ${n}?`, ans, [n + (t === 10 ? 1 : 10), n - t, n + t + 1], { style: 'num', explain: t === 10 ? `Ten more makes the tens digit go up by one: ${ans}.` : `One more is the next number: ${ans}.` }); }),
  ]},
  { title: 'Clocks & Bigger Sums', desc: 'Add within 100, tell time to the half hour', gens: () => [
    W(() => { const a = R.int(1, 8) * 10 + R.int(0, 9), b = R.int(1, 9); const ans = a + b; if (a % 10 + b >= 10) return null; return MC(`${a} + ${b} = ?`, ans, nearNums(ans, 5, 0, 10).concat([ans + 10, ans - 10]), { style: 'num', say: `What is ${a} plus ${b}?` }); }, 2),
    W(() => { const a = R.int(1, 8) * 10 + R.int(0, 9), b = R.int(1, 9 - Math.floor(a / 10)) * 10; return NUM(`${a} + ${b} = ?`, a + b, { say: `What is ${a} plus ${b}?` }); }, 2),
    W(() => { const a = R.int(3, 9) * 10, b = R.int(1, a / 10 - 1) * 10; return MC(`${a} − ${b} = ?`, a - b, [a - b + 10, a - b - 10, a + b], { style: 'num', say: `What is ${a} minus ${b}?` }); }),
    W(() => { const h = R.int(1, 12), m = R.pick([0, 30]); const other = [fmtTime(h, m === 0 ? 30 : 0), fmtTime(h % 12 + 1, m), fmtTime(m === 30 ? (h % 12 + 1) : h, m === 30 ? 30 : 0)]; return MC('What time is it?', fmtTime(h, m), other.concat([fmtTime((h + 5) % 12 + 1, m)]), { visual: clockSVG(h, m), explain: 'The short hand shows the hour. The long hand shows the minutes.' }); }, 3),
    W(() => wordAdd(50)), W(() => setClockQ(30), 2),
  ]},
  { title: 'Coins & Regrouping', desc: '2-digit add/subtract, money, even & odd', gens: () => [
    W(() => { const a = R.int(15, 69), b = R.int(12, 99 - a); return NUM(`${a} + ${b} = ?`, a + b, { say: `What is ${a} plus ${b}?` }); }, 2),
    W(() => { const a = R.int(30, 99), b = R.int(11, a - 5); return MC(`${a} − ${b} = ?`, a - b, [a - b + 10, a - b - 10, a - b + 1, a - b - 1].filter(x => x >= 0), { style: 'num', say: `What is ${a} minus ${b}?` }); }, 2),
    W(() => { const kinds = Object.keys(COINS); const list = []; const n = R.int(2, 5); for (let i = 0; i < n; i++) list.push(R.pick(kinds)); list.sort((x, y) => COINS[y].v - COINS[x].v); const tot = list.reduce((s, k) => s + COINS[k].v, 0); return MC('How much money is this?', tot + '¢', nearNums(tot, 5, 1, 6).map(x => x + '¢'), { visual: coinRow(list), explain: 'Penny 1¢, nickel 5¢, dime 10¢, quarter 25¢. Count the big ones first!' }); }, 3),
    W(() => { const k = R.pick(Object.keys(COINS)); return MC('What is this coin worth?', COINS[k].v + '¢', Object.keys(COINS).filter(x => x !== k).map(x => COINS[x].v + '¢'), { visual: coinRow([k]).replace(COINS[k].t, '?'), say: `This is a ${k}. How much is it worth?`, explain: `A ${k} is worth ${COINS[k].v}¢. Penny 1¢, nickel 5¢, dime 10¢, quarter 25¢.` }); }),
    W(() => { const n = R.int(2, 50); return MC(`Is ${n} even or odd?`, n % 2 ? 'odd' : 'even', [n % 2 ? 'even' : 'odd'], { n: 2, explain: 'Even numbers end in 0, 2, 4, 6, or 8.' }); }, 2),
  ]},
  { title: 'Hundreds Hill', desc: 'Place value to 1000, time to 5 minutes', gens: () => [
    W(() => { const n = R.int(100, 999); const d = R.pick(['hundreds', 'tens', 'ones']); const ds = String(n); const v = d === 'hundreds' ? ds[0] : d === 'tens' ? ds[1] : ds[2]; return MC(`In ${n}, which digit is in the ${d.toUpperCase()} place?`, v, ds.split('').concat(['0', '5']), { style: 'num', explain: `From the left: ${ds[0]} hundreds, ${ds[1]} tens, ${ds[2]} ones.` }); }, 2),
    W(() => { const h = R.int(1, 9), t = R.int(0, 9), o = R.int(0, 9); const n = h * 100 + t * 10 + o; return MC(`${h} hundreds + ${t} tens + ${o} ones = ?`, n, [h * 100 + o * 10 + t, t * 100 + h * 10 + o, n + 100].filter(x => x !== n), { style: 'num', explain: `${h * 100} + ${t * 10} + ${o} = ${n}.` }); }, 2),
    W(() => { const a = R.int(100, 800), b = R.int(10, 199); return NUM(`${a} + ${b} = ?`, a + b, { say: `What is ${a} plus ${b}?` }); }),
    W(() => { const a = R.int(200, 900), b = R.pick([100, 10, 200, 50]); return MC(`${a} − ${b} = ?`, a - b, [a - b + 10, a - b - 10, a + b, a - b + 100], { style: 'num', say: `What is ${a} minus ${b}?` }); }),
    W(() => { const h = R.int(1, 12), m = R.int(0, 11) * 5; return MC('What time is it?', fmtTime(h, m), [fmtTime(h, (m + 15) % 60), fmtTime(h % 12 + 1, m), fmtTime(m / 5 || 12, h * 5 % 60)], { visual: clockSVG(h, m), explain: 'Count by 5s for each number the long hand passes.' }); }, 3),
    W(() => setClockQ(5), 2), W(() => orderNumsQ(100, 999, 3)),
    W(() => { const s = R.int(1, 5) * 100; return MC(`What comes next? ${s}, ${s + 100}, ${s + 200}, ___`, s + 300, [s + 210, s + 400, s + 30], { style: 'num', explain: `Each number is 100 more: ${s + 200} + 100 = ${s + 300}.` }); }),
  ]},
  { title: 'Groups & Parts', desc: 'Begin multiplying; halves, thirds, fourths', gens: () => [
    W(() => { const r = R.int(2, 5), c = R.int(2, 5), e = R.pick(COUNT_EMOJI); return MC(`${r} rows of ${c}. How many in all?`, r * c, nearNums(r * c, 5, 2, 3).concat([r + c]), { style: 'num', visual: arraySVG(r, c, e), explain: `${r} groups of ${c} is ${r} × ${c} = ${r * c}.` }); }, 3),
    W(() => { const a = R.pick([2, 5, 10]), b = R.int(1, 10); return MC(`${a} × ${b} = ?`, a * b, nearNums(a * b, 5, 0, a > 2 ? 5 : 2).concat([a + b]), { style: 'num', say: `What is ${a} times ${b}?` }); }, 3),
    W(() => { const p = R.pick([2, 3, 4]), s = R.int(1, p - 1) || 1; const names = { 2: 'half', 3: 'third', 4: 'fourth' }; const correct = `${s}/${p}`; return MC('What part is colored?', correct, [`${p - s}/${p}`, `${s}/${p + 1}`, `1/${s + p}`, `${p}/${s}`].filter(x => x !== correct), { visual: fractionSVG(p, s, R.pick(['rect', 'circle'])), say: 'What fraction of the shape is colored?', explain: `There are ${p} equal parts and ${s} ${s > 1 ? 'are' : 'is'} colored: ${s}/${p}.` }); }, 2),
    W(() => { const p = R.pick([2, 3, 4]); const nm = { 2: 'halves', 3: 'thirds', 4: 'fourths' }; return MC(`A pizza is cut into ${nm[p]}. How many equal pieces?`, p, [2, 3, 4, 6].filter(x => x !== p), { style: 'num', visual: '<div class="bigemoji">🍕</div>', explain: `Halves means 2 equal parts, thirds means 3, fourths means 4.` }); }),
  ]},
  { title: 'Times Tables', desc: 'Multiply & divide within 100, rounding', gens: () => [
    W(() => { const a = R.int(2, 10), b = R.int(2, 10); return NUM(`${a} × ${b} = ?`, a * b, { say: `What is ${a} times ${b}?` }); }, 3),
    W(() => { const a = R.int(2, 9), b = R.int(2, 9); return MC(`${a} × ${b} = ?`, a * b, [a * (b + 1), (a - 1) * b, a + b, a * b + 2], { style: 'num', say: `What is ${a} times ${b}?` }); }, 2),
    W(() => { const a = R.int(2, 6), b = R.int(2, 9), [t, e] = R.pick(THINGS); return MC(`${a * b} ${t} are shared by ${a} friends equally. How many does each friend get?`, b, nearNums(b, 5, 1, 2), { style: 'num', visual: `<div class="bigemoji">${e}</div>`, explain: `${a * b} ÷ ${a} = ${b}` }); }, 2),
    W(() => { const n = R.int(11, 99); const to = 10; const ans = Math.round(n / to) * to; if (n % 10 === 5) return null; return MC(`Round ${n} to the nearest ten.`, ans, [ans + 10, ans - 10, n].filter(x => x !== ans && x >= 0), { style: 'num', explain: '5 or more? Round up. 4 or less? Round down.' }); }, 2),
  ]},
  { title: 'Lantern Master', desc: 'Two-step problems, area, perimeter, fractions', gens: () => [
    W(() => { const w = R.int(2, 7), h = R.int(2, 6); return MC('What is the AREA? (count the squares)', w * h, [w + h, 2 * (w + h), w * h + w].filter(x => x !== w * h), { style: 'num', visual: rectGrid(w, h), explain: `Area = ${w} × ${h} = ${w * h} squares.` }); }, 2),
    W(() => { const w = R.int(2, 9), h = R.int(2, 8); return MC('What is the PERIMETER (distance all the way around)?', 2 * (w + h), [w * h, w + h, 2 * w + h].filter(x => x !== 2 * (w + h)), { style: 'num', visual: rectGrid(w, h, false), explain: `${w} + ${h} + ${w} + ${h} = ${2 * (w + h)}` }); }, 2),
    W(() => { const n = R.pick(NAMES), b = R.int(3, 6), p = R.int(2, 6), g = R.int(1, b * p - 1); return MC(`${n} buys ${b} packs with ${p} stickers each, then gives away ${g}. How many stickers are left?`, b * p - g, nearNums(b * p - g, 5, 0, 4).concat([b * p]), { style: 'num', explain: `${b} × ${p} = ${b * p}, then ${b * p} − ${g} = ${b * p - g}.` }); }, 2),
    W(() => { const d = R.int(2, 9), q = R.int(2, 10); return NUM(`${d * q} ÷ ${d} = ?`, q, { say: `What is ${d * q} divided by ${d}?` }); }, 2),
    W(() => { const den = R.pick([3, 4, 6, 8]); const a = R.int(1, den - 1); let b = R.int(1, den - 1); while (b === a) b = R.int(1, den - 1); return MC(`Which is bigger: ${a}/${den} or ${b}/${den}?`, `${Math.max(a, b)}/${den}`, [`${Math.min(a, b)}/${den}`], { n: 2, explain: 'Same size pieces: more pieces is bigger.' }); }),
    W(() => { const a = R.int(2, 10), b = R.int(2, 10); return NUM(`${a} × ${b} = ?`, a * b, { say: `What is ${a} times ${b}?` }); }),
  ]},
];

// ---------- Teaching visuals (Phase 2 pilot: adding & taking away) ----------
// Lanterns laid out in rows of ten, split into fives (like a ten frame) so she can see 5s and 10s.
function miniLantern(fill, cls, i) {
  return `<span class="ml ${cls}" data-i="${i}"><svg viewBox="0 0 28 36" aria-hidden="true"><line x1="14" y1="0" x2="14" y2="4" stroke="#7a5c3e" stroke-width="1.5"/><rect x="9" y="3" width="10" height="3" rx="1" fill="#4a3d5c"/><path d="M5 10 Q14 3 23 10 Q27 19 23 28 Q14 34 5 28 Q1 19 5 10Z" fill="${fill}" stroke="#4a3d5c" stroke-width="1.5"/><rect x="10" y="29" width="8" height="3" rx="1" fill="#4a3d5c"/></svg><b class="mln"></b></span>`;
}
// kind 'add': a gold + b purple. 'sub': a lanterns, the last b are blown out. 'missing': a gold + empty spots up to total.
function lanternFrame(hint) {
  const items = [];
  if (hint.kind === 'add') { for (let i = 0; i < hint.a; i++) items.push(['#f4b942', 'gold']); for (let i = 0; i < hint.b; i++) items.push(['#9b72cf', 'purple']); }
  else if (hint.kind === 'sub') { for (let i = 0; i < hint.a; i++) items.push(i < hint.a - hint.b ? ['#f4b942', 'gold'] : ['#d8d2e0', 'gone']); }
  else { for (let i = 0; i < hint.total; i++) items.push(i < hint.a ? ['#f4b942', 'gold'] : ['transparent', 'empty']); }
  let html = '<div class="lframe" aria-hidden="true">';
  for (let r = 0; r < items.length; r += 10) {
    html += '<div class="lrow">' + items.slice(r, r + 10).map(([f, c], j) => (j === 5 ? '<span class="lgap"></span>' : '') + miniLantern(f, c, r + j + 1)).join('') + '</div>';
  }
  return html + '</div>';
}
function hintText(h) {
  if (h.kind === 'add') { const big = Math.max(h.a, h.b), small = Math.min(h.a, h.b); return h.a + h.b > 10 ? `${h.a} gold and ${h.b} purple. Start at the bigger number, ${big}, and count on ${small} more!` : `Count all the lanterns: ${h.a} gold and ${h.b} purple.`; }
  if (h.kind === 'sub') return `Start with ${h.a} lanterns. ${h.b} blew out. Count the ones still glowing.`;
  return `You have ${h.a} lanterns. How many more to make ${h.total}? Count the empty spots.`;
}
// A practice question just like q (same kind and size), for "Try one like it". Never counts toward the score.
function similarQ(q, tries = 0) {
  const h = q.hint, big = /20$/.test(q.skill || '') || (h.total || h.a + (h.b || 0)) > 10, max = big ? 20 : 10;
  let nq;
  if (h.kind === 'add') { const a = R.int(big ? 4 : 1, max - 2), b = R.int(1, max - a); nq = { a, b, ans: a + b, p: `${a} + ${b} = ?`, say: `What is ${a} plus ${b}?` }; }
  else if (h.kind === 'sub') { const a = R.int(big ? 11 : 3, max), b = R.int(1, a - 1); nq = { a, b, ans: a - b, p: `${a} − ${b} = ?`, say: `What is ${a} minus ${b}?` }; }
  else { const total = R.int(big ? 11 : 5, max), a = R.int(1, total - 1); nq = { a, total, ans: total - a, p: `${a} + ? = ${total}`, say: `${a} plus what number makes ${total}?` }; }
  const hint = h.kind === 'missing' ? { kind: 'missing', a: nq.a, total: nq.total } : { kind: h.kind, a: nq.a, b: nq.b };
  const out = MC(nq.p, nq.ans, nearNums(nq.ans, 5, 0, 2), { style: 'num', say: nq.say, skill: q.skill, hint, n: 3 });
  out.practice = true;
  if ((out.prompt === q.prompt) && tries < 5) return similarQ(q, tries + 1);
  return out;
}

// ---------- Explanations for math questions that don't carry their own ----------
// Shown after a wrong answer (and used by tests to make sure every question explains itself).
function mathExplain(q) {
  const p = stripTags(q.prompt), h = q.hint; let m;
  if (h && h.kind === 'add' && !/^\d+ \+ \d+ = \?$/.test(p)) return `${h.a} and ${h.b} more make ${h.a + h.b}.`;
  if (h && h.kind === 'sub' && !/^\d+ − \d+ = \?$/.test(p)) return `${h.a} take away ${h.b} leaves ${h.a - h.b}.`;
  if ((m = /^(\d+) \+ (\d+) = \?$/.exec(p))) {
    const a = +m[1], b = +m[2], s = a + b;
    if (a >= 10 && b >= 10) return `Add the tens: ${a - a % 10} + ${b - b % 10} = ${a - a % 10 + b - b % 10}. Add the ones: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}. Together that's ${s}.`;
    return `${a} + ${b} = ${s}. Start at ${Math.max(a, b)} and count on ${Math.min(a, b)}.`;
  }
  if ((m = /^(\d+) − (\d+) = \?$/.exec(p))) { const a = +m[1], b = +m[2], d = a - b; return b <= 10 ? `Start at ${a} and count back ${b}: ${d}. Check: ${d} + ${b} = ${a}.` : `${a} − ${b} = ${d}. Check: ${d} + ${b} = ${a}.`; }
  if ((m = /^(\d+) \+ \? = (\d+)$/.exec(p))) { const a = +m[1], s = +m[2]; return `${s} − ${a} = ${s - a}, so ${a} + ${s - a} = ${s}.`; }
  if ((m = /^(\d+) × (\d+) = \?$/.exec(p))) { const a = +m[1], b = +m[2]; return `${a} × ${b} means ${a} groups of ${b}, which makes ${a * b}.`; }
  if ((m = /^(\d+) ÷ (\d+) = \?$/.exec(p))) { const n = +m[1], d = +m[2]; return `${n} ÷ ${d} = ${n / d}, because ${d} × ${n / d} = ${n}.`; }
  return '';
}

// ---- New activity types ----
// A number line from lo to hi with the start marked (the jump itself is left for her to do).
function numberLineSVG(lo, hi, start) {
  const n = hi - lo, W = 340, x = v => 14 + (v - lo) * (W - 28) / n;
  let t = '';
  for (let v = lo; v <= hi; v++) t += `<line x1="${x(v)}" y1="34" x2="${x(v)}" y2="${v % 5 === 0 ? 46 : 42}" stroke="#4b3f72" stroke-width="2"/>${v % 5 === 0 || v === start ? `<text x="${x(v)}" y="62" font-size="12" text-anchor="middle" fill="#4b3f72" font-weight="${v === start ? 800 : 500}">${v}</text>` : ''}`;
  return `<svg class="numline" viewBox="0 0 ${W} 70" role="img" aria-label="Number line from ${lo} to ${hi}, starting at ${start}"><line x1="10" y1="38" x2="${W - 10}" y2="38" stroke="#4b3f72" stroke-width="3"/>${t}<circle cx="${x(start)}" cy="38" r="8" fill="#f4b740" stroke="#7a4b00" stroke-width="2"/><text x="${x(start)}" y="22" font-size="16" text-anchor="middle">🦉</text></svg>`;
}
function numberLineQ(max = 20) {
  const fwd = R.chance(0.5), j = R.int(2, 5), s = fwd ? R.int(0, max - j) : R.int(j, max), end = fwd ? s + j : s - j;
  const path = []; for (let k = 1; k <= j; k++) path.push(fwd ? s + k : s - k);
  return MC(`Pip starts at ${s} and hops ${fwd ? 'forward' : 'back'} ${j}. Where does Pip land?`, end, nearNums(end, 5, 0, 2), { style: 'num', visual: numberLineSVG(0, max, s), skill: fwd ? 'math.add20' : 'math.sub20', explain: `Hop ${fwd ? 'forward' : 'back'} one at a time: ${path.join(', ')}. Pip lands on ${end}.` });
}
function orderNumsQ(lo, hi, n = 4) {
  const nums = R.sample(Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), n).sort((a, b) => a - b);
  const up = R.chance(0.7), seq = up ? nums : nums.slice().reverse();
  return ORDER(`Put the numbers in order from ${up ? 'smallest to biggest' : 'biggest to smallest'}.`, seq, { style: 'num', sep: ', ', explain: `${seq.join(', ')}. ${up ? 'Smaller numbers come first when we count.' : 'Start with the biggest number.'}` });
}
function setClockQ(step) {
  const h = R.int(1, 12), m = R.int(0, 60 / step - 1) * step;
  const words = m === 0 ? `${h} o'clock` : m === 30 && step === 30 ? `half past ${h}` : fmtTime(h, m);
  return CLOCK(`Set the clock to <b>${fmtTime(h, m)}</b>.`, h, m, { step, say: `Set the clock to ${words}.`, explain: m === 0 ? `Short hand on the ${h}, long hand straight up on the 12.` : `Short hand just past the ${h}, long hand on the ${m / 5}: count by 5s to ${m}.` });
}
