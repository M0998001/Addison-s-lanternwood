// ---------- PLAYROOM GAMES: rules only (no DOM) ----------
// Forest Dash (side-scrolling jumps) and Bubble Magic (aim-and-match). Drawing and input live in playroom.js.
// Modes: Sprout (gentle, nothing lost), Explorer, Guardian. Challenge grows with the chosen mode, never with Mochi's form.
const PLAY_MODES = [['sprout', '🌱', 'Sprout'], ['explorer', '🧭', 'Explorer'], ['guardian', '🛡️', 'Guardian']];
const PLAY_GAMES = [
  { id: 'forestdash', e: '🏃', name: "Mochi's Forest Dash", art: 'game_forestdash', blurb: 'Jump logs, bounce on mushrooms, grab stars!' },
  { id: 'bubblemagic', e: '🫧', name: 'Bubble Magic', art: 'game_bubblemagic', blurb: 'Match 3 bubbles to free the forest babies!' },
  { id: 'cafe', e: '☕', name: "Mochi's Café", art: 'game_cafe', blurb: 'Cook what the forest babies order!' },
  { id: 'treasure', e: '🔍', name: 'Treasure Hunt', art: 'game_treasure', blurb: 'Find the hidden treasures!' },
  { id: 'music', e: '🎵', name: 'Music Party', art: 'game_music', blurb: 'Play back Mochi\'s songs!' },
];
const PLAY_GAME_IDS = PLAY_GAMES.map(g => g.id), PLAY_MODE_IDS = PLAY_MODES.map(m => m[0]);
// A mode opens after finishing the one before it once, in that game. Sprout is always open and free.
function modeOpen(state, game, mode) {
  const i = PLAY_MODE_IDS.indexOf(mode); if (i < 0 || !PLAY_GAME_IDS.includes(game)) return false;
  if (i === 0) return true;
  const rec = state.pet.games && state.pet.games[game]; return !!(rec && rec[PLAY_MODE_IDS[i - 1]] && rec[PLAY_MODE_IDS[i - 1]].done > 0);
}
// Personal records, kept on this device. score: higher is better; time/shots: lower is better (0 = none yet).
function recordPlay(state, game, mode, { score = 0, time = 0, shots = 0, layout = 0 } = {}) {
  if (!PLAY_GAME_IDS.includes(game) || !PLAY_MODE_IDS.includes(mode)) return null;
  const g = state.pet.games || (state.pet.games = {}), byGame = g[game] || (g[game] = {}), r = byGame[mode] || (byGame[mode] = { done: 0, best: 0, time: 0, shots: 0 });
  const was = Object.assign({}, r), newMode = r.done === 0;
  r.done = Math.min(1e6, r.done + 1);
  if (score > r.best) r.best = Math.min(1e6, score | 0);
  if (time > 0 && (!r.time || time < r.time)) r.time = Math.min(1e7, Math.round(time));
  if (shots > 0 && (!r.shots || shots < r.shots)) r.shots = Math.min(1e6, shots | 0);
  return { bestScore: r.best > was.best, bestTime: r.time !== was.time && time > 0, bestShots: r.shots !== was.shots && shots > 0, firstClear: newMode, unlocked: newMode && PLAY_MODE_IDS.indexOf(mode) < 2 ? PLAY_MODE_IDS[PLAY_MODE_IDS.indexOf(mode) + 1] : null };
}

// ================= Forest Dash =================
// World units: 1 unit ≈ Mochi's width. Ground at y = 0, up is positive. Mochi runs right by himself.
const DASH = { g: 30, jump: 11, bounce: 15, w: 0.8, h: 0.9, step: 1 / 120 };
const DASH_MODES = {
  sprout: { speed: 4, length: 240, gaps: false, bump: 'soft', highLogs: false },
  explorer: { speed: 5, length: 320, gaps: true, bump: 'checkpoint', highLogs: false },
  guardian: { speed: 6, length: 400, gaps: true, bump: 'checkpoint', highLogs: true },
};
// Three courses: each has its own scenery and its own mix of pieces.
const DASH_LAYOUTS = [
  { id: 'sunny', name: 'Sunny Path', sky: ['#bfe6ff', '#e8f7d4'], ground: '#8fcf7a', mix: { log: 4, logs2: 2, stars: 3, stump: 1, mushroom: 1, gap: 1 } },
  { id: 'hollow', name: 'Mushroom Hollow', sky: ['#e6d6ff', '#fbe3f0'], ground: '#a6c98a', mix: { mushroom: 4, stump: 2, log: 2, stars: 2, steps: 1, gap: 1 } },
  { id: 'creek', name: 'Starry Creek', sky: ['#c9d7ff', '#ffe9c9'], ground: '#9fcf95', mix: { gap: 3, steps: 2, stump: 2, log: 2, stars: 2, mushroom: 1 } },
];
// Builds a course from (layout, mode, seed). Pieces are spaced so every one can be cleared with a single jump.
function makeCourse(layoutIx, mode, seed = 1) {
  const L = DASH_LAYOUTS[layoutIx % DASH_LAYOUTS.length], M = DASH_MODES[mode] || DASH_MODES.sprout;
  let s = (seed * 9301 + 49297 + layoutIx * 7919) % 233280; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const pick = mix => { const ks = Object.keys(mix).filter(k => k !== 'gap' || M.gaps); const tot = ks.reduce((n, k) => n + mix[k], 0); let r = rnd() * tot; for (const k of ks) { r -= mix[k]; if (r < 0) return k; } return ks[0]; };
  const jumpLen = M.speed * 2 * DASH.jump / DASH.g; // ground-to-ground jump distance
  const solids = [], logs = [], mush = [], gaps = [], stars = [], cps = [];
  let x = 8, nextCp = 50;
  const star = (sx, sy) => stars.push({ x: +sx.toFixed(2), y: +sy.toFixed(2) });
  while (x < M.length - 12) {
    if (x >= nextCp) { cps.push(+x.toFixed(2)); nextCp += 50; x += 3; continue; }
    const k = pick(L.mix);
    if (k === 'log' || k === 'logs2') {
      const h = M.highLogs && rnd() < 0.35 ? 1.1 : 0.7;
      logs.push({ x, w: 0.8, h }); star(x + 0.4, h + 1.0);
      if (k === 'logs2') { x += jumpLen + 1.6; logs.push({ x, w: 0.8, h: 0.7 }); star(x + 0.4, 1.7); }
      x += jumpLen + 2.5;
    } else if (k === 'mushroom') {
      mush.push({ x, w: 1.1, h: 0.5 });
      const air = 2 * DASH.bounce / DASH.g, far = M.speed * air; // high arc of stars above the bounce
      for (let i = 1; i <= 4; i++) { const t = air * i / 5; star(x + 0.5 + M.speed * t, 0.5 + DASH.bounce * t - DASH.g * t * t / 2); }
      x += far + 3;
    } else if (k === 'stump' || k === 'steps') {
      const w = (k === 'steps' ? jumpLen + 1.2 : 2) + rnd() * 1.5; solids.push({ x, w, h: 1.0 }); star(x + w / 2, 1.6);
      if (k === 'steps') { solids.push({ x: x + w, w: 2.2, h: 1.7 }); star(x + w + 1.1, 2.4); x += w + 2.2; } // a stair: hop up, then up again
      else x += w;
      x += jumpLen + 2;
    } else if (k === 'gap') {
      const w = Math.min(jumpLen * 0.55, 1.2 + rnd() * 0.6); gaps.push({ x, w }); star(x + w / 2, 1.6);
      x += w + jumpLen + 2;
    } else { // a row of stars on the ground, or a little arc to hop for
      const arc = rnd() < 0.5; for (let i = 0; i < 4; i++) star(x + i * 0.9, arc ? 0.6 + Math.sin(i / 3 * Math.PI) * 1.4 : 0.6);
      x += 5;
    }
  }
  return { layout: layoutIx % DASH_LAYOUTS.length, mode, seed, speed: M.speed, length: M.length, finish: M.length - 6, solids, logs, mush, gaps, stars, checkpoints: cps, jumpLen };
}
function dashStart(course) {
  return { x: 2, y: 0, vy: 0, grounded: true, t: 0, got: new Set(), bumps: 0, falls: 0, cp: 2, stun: 0, done: false, wantJump: 0, coyote: 0, events: [] };
}
const onGap = (c, x) => c.gaps.some(g => x + DASH.w * 0.75 > g.x && x + DASH.w * 0.25 < g.x + g.w);
// Height of solid ground under Mochi (logs and stumps can be stood on). -Infinity over a gap.
function supportAt(c, x, y) {
  let top = onGap(c, x) ? -Infinity : 0;
  for (const o of c.solids.concat(c.logs)) if (x + DASH.w > o.x + 0.05 && x < o.x + o.w - 0.05 && y >= o.h - 0.3) top = Math.max(top, o.h);
  return top;
}
// One fixed physics step. input.jump is true on the step the jump was pressed (or held, buffered briefly).
function dashStep(c, st, input = {}, dt = DASH.step) {
  st.events.length = 0; if (st.done) return st;
  st.t += dt;
  if (input.jump) st.wantJump = 0.12; else st.wantJump = Math.max(0, st.wantJump - dt); // jump buffer: a press just before landing counts
  if (st.stun > 0) { st.stun -= dt; }
  const sp = st.stun > 0 ? 0 : c.speed;
  const nx = st.x + sp * dt;
  // run into a log or stump side?
  const front = c.solids.concat(c.logs).find(o => nx + DASH.w > o.x && st.x + DASH.w <= o.x + 0.02 && st.y < o.h);
  if (front && st.y < front.h - 0.4) bump(c, st, front);
  else { st.x = nx; if (front) { st.y = front.h; st.vy = Math.max(0, st.vy); } } // nearly on top: a friendly step up instead of a bump
  // mushrooms bounce Mochi up whether he lands on them or walks into them (never a bump)
  const m = c.mush.find(o => st.x + DASH.w > o.x && st.x < o.x + o.w && st.y <= o.h + 0.05 && st.vy <= 0.5);
  if (m) { st.vy = DASH.bounce; st.y = Math.max(st.y, m.h); st.grounded = false; st.events.push('boing'); }
  if (st.grounded) st.coyote = 0.08; else st.coyote = Math.max(0, st.coyote - dt);
  if (st.wantJump > 0 && (st.grounded || st.coyote > 0) && st.vy <= 0.5) { st.vy = DASH.jump; st.grounded = false; st.wantJump = 0; st.coyote = 0; st.events.push('jump'); }
  st.vy -= DASH.g * dt; const ny = st.y + st.vy * dt;
  const sup = supportAt(c, st.x, st.y);
  if (ny <= sup && st.vy <= 0) { st.y = sup; st.vy = 0; st.grounded = true; }
  else { st.y = ny; st.grounded = false; }
  if (st.y < -3) { st.falls++; respawn(st); st.events.push('fall'); }
  for (let i = 0; i < c.stars.length; i++) { const s = c.stars[i]; if (!st.got.has(i) && Math.abs(st.x + DASH.w / 2 - s.x) < 0.6 && Math.abs(st.y + DASH.h / 2 - s.y) < 0.7) { st.got.add(i); st.events.push('star'); } }
  for (const cp of c.checkpoints) if (st.x >= cp && st.cp < cp) { st.cp = cp; st.events.push('checkpoint'); }
  if (st.x >= c.finish) { st.done = true; st.events.push('finish'); }
  return st;
}
function bump(c, st, o) {
  st.bumps++; st.events.push('bump');
  if (DASH_MODES[c.mode].bump === 'soft') { st.x = Math.max(0, o.x - DASH.w - 0.6); st.stun = 0.45; st.vy = 4; st.grounded = false; }
  else respawn(st);
}
function respawn(st) { st.x = st.cp; st.y = 0; st.vy = 0; st.grounded = true; st.stun = 0.6; }
// Stars at the end: 1 for finishing, +1 for most stars, +1 for no bumps or falls.
function dashRating(c, st) { return 1 + (st.got.size >= Math.ceil(c.stars.length * 0.7) ? 1 : 0) + (st.bumps + st.falls === 0 ? 1 : 0); }
// How far before an obstacle of height h (above Mochi's feet) a jump should start, at speed v.
function dashJumpLead(h, v) { const need = Math.max(0, h - 0.2), disc = DASH.jump ** 2 - 2 * DASH.g * need; const t = disc > 0 ? (DASH.jump - Math.sqrt(disc)) / DASH.g : DASH.jump / DASH.g; return v * t + 0.25; }
// Next thing in Mochi's way (for the tutorial hint and for automated play-throughs).
function dashThreat(c, st) {
  const ahead = [...c.logs.filter(o => o.h > st.y + 0.3).map(o => ({ x: o.x, k: 'log' })), ...c.solids.filter(o => o.h > st.y + 0.3).map(o => ({ x: o.x, k: 'stump' })), ...c.gaps.map(g => ({ x: g.x, k: 'gap' }))]
    .filter(o => o.x + 0.3 > st.x + DASH.w).sort((a, b) => a.x - b.x)[0];
  if (!ahead) return null;
  const o = ahead.k === 'gap' ? null : c.logs.concat(c.solids).find(z => z.x === ahead.x);
  return { k: ahead.k, d: ahead.x - (st.x + DASH.w), h: o ? o.h : 0 };
}

// ================= Bubble Magic =================
// A hex board of 8 columns; odd rows are shifted half a bubble right. 1 unit = one bubble's width.
// Cells: null (empty) or { t: 0-4 (kind), c: critter name or undefined, s: true for a stone, r: true for a rainbow }.
const BUB = { cols: 8, rowH: Math.sqrt(3) / 2, lose: 11, kinds: [['star', '★', '#f7c948'], ['heart', '♥', '#f08aa8'], ['leaf', '♣', '#7cc77a'], ['drop', '●', '#6fb7ef'], ['moon', '▲', '#b48ef0']] };
const BUB_CRITTERS = [['bunny', '🐰'], ['hedgehog', '🦔'], ['fox', '🦊'], ['owl', '🦉'], ['squirrel', '🐿️']];
const BUB_MODES = {
  sprout: { kinds: 4, rows: 5, shots: 0, drop: 0, stones: 0, assist: 'full' },
  explorer: { kinds: 5, rows: 6, shots: 45, drop: 0, stones: 2, assist: 'short' },
  guardian: { kinds: 5, rows: 7, shots: 40, drop: 9, stones: 4, assist: 'none' },
};
const BUB_LAYOUTS = [
  { id: 'meadow', name: 'Clover Meadow' }, // full rows in friendly stripes
  { id: 'pond', name: 'Lily Pond' },       // a V-shaped pond, critters near the bottom
  { id: 'tree', name: 'Hollow Tree' },     // three hanging branches
];
function bubRng(seed) { let s = (seed * 16807 + 12345) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; }
function makeBoard(layoutIx, mode, seed = 1) {
  const M = BUB_MODES[mode] || BUB_MODES.sprout, L = layoutIx % BUB_LAYOUTS.length, rnd = bubRng(seed + L * 101);
  const rows = []; for (let r = 0; r < BUB.lose + 2; r++) rows.push(Array(BUB.cols).fill(null));
  const kind = () => Math.floor(rnd() * M.kinds);
  const want = (r, c) => L === 0 ? true : L === 1 ? Math.abs(c - 3.5) <= 4 - r * 0.6 || r === 0 : (r === 0 || [1, 4, 6].includes(c) || ([1, 4, 6].includes(c - 1) && r % 2 === 1 && r < 3));
  for (let r = 0; r < M.rows; r++) for (let c = 0; c < BUB.cols; c++) if (want(r, c)) {
    // stripes of two make easy matches; a little randomness keeps each game different
    const t = L === 0 ? (Math.floor(c / 2) + Math.floor(r / 2)) % M.kinds : kind();
    rows[r][c] = { t: rnd() < 0.25 ? kind() : t };
  }
  // critters sit in the lowest filled bubbles of separate columns, so a shot can always reach them
  const lows = []; for (let c = 0; c < BUB.cols; c++) { let r = -1; for (let k = 0; k < M.rows; k++) if (rows[k][c]) r = k; if (r >= 1) lows.push([r, c]); }
  const nCrit = Math.min(3 + (mode === 'sprout' ? 0 : 1), lows.length);
  const crit = []; while (crit.length < nCrit && lows.length) crit.push(lows.splice(Math.floor(rnd() * lows.length), 1)[0]);
  crit.forEach(([r, c], i) => { rows[r][c].c = BUB_CRITTERS[(i + seed) % BUB_CRITTERS.length][0]; });
  // stones: in upper rows, never on a critter
  let n = 0; for (let guard = 0; n < M.stones && guard < 200; guard++) { const r = 1 + Math.floor(rnd() * 2), c = Math.floor(rnd() * BUB.cols); const b = rows[r][c]; if (b && !b.c && !b.s) { rows[r][c] = { t: -1, s: true }; n++; } }
  const bd = { layout: L, mode, rows, parity: 0, shots: 0, rescued: [], critters: nCrit, combo: 0, rainbow: false };
  return bd;
}
const bubOdd = (bd, r) => (r + bd.parity) % 2 === 1;
const bubCenter = (bd, r, c) => ({ x: c + 0.5 + (bubOdd(bd, r) ? 0.5 : 0), y: r * BUB.rowH + 0.5 });
const BUB_W = BUB.cols + 0.5;
function bubNeighbors(bd, r, c) {
  const o = bubOdd(bd, r), d = o ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
  return d.map(([dr, dc]) => [r + dr, c + dc]).filter(([rr, cc]) => rr >= 0 && rr < bd.rows.length && cc >= 0 && cc < BUB.cols);
}
// Where a shot fired from the launcher at `angle` (radians from straight up, + is right) ends up.
// Returns the path (with wall bounces) and the empty cell it sticks to.
const BUB_LAUNCH = () => ({ x: BUB_W / 2, y: BUB.lose * BUB.rowH + 1.6 });
function traceShot(bd, angle, maxBounces = 6) {
  angle = Math.max(-1.35, Math.min(1.35, angle));
  let { x, y } = BUB_LAUNCH(), dx = Math.sin(angle), dy = -Math.cos(angle); const path = [{ x, y }]; let bounces = 0;
  for (let i = 0; i < 4000; i++) {
    x += dx * 0.05; y += dy * 0.05;
    if (x < 0.5 || x > BUB_W - 0.5) { x = x < 0.5 ? 1 - x : 2 * (BUB_W - 0.5) - x; dx = -dx; path.push({ x, y }); if (++bounces > maxBounces) break; }
    let touch = y <= 0.5;
    if (!touch) for (let r = 0; r < bd.rows.length && !touch; r++) for (let c = 0; c < BUB.cols; c++) if (bd.rows[r][c]) { const p = bubCenter(bd, r, c); if ((p.x - x) ** 2 + (p.y - y) ** 2 < 0.8 * 0.8) { touch = true; break; } }
    if (touch) { path.push({ x, y }); return { path, cell: snapCell(bd, x, y) }; }
  }
  path.push({ x, y }); return { path, cell: snapCell(bd, x, y) };
}
function snapCell(bd, x, y) {
  let best = null, bd2 = Infinity;
  for (let r = 0; r < bd.rows.length; r++) for (let c = 0; c < BUB.cols; c++) {
    if (bd.rows[r][c]) continue;
    const attached = r === 0 || bubNeighbors(bd, r, c).some(([rr, cc]) => bd.rows[rr][cc]);
    if (!attached) continue;
    const p = bubCenter(bd, r, c), d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd2) { bd2 = d; best = [r, c]; }
  }
  return best;
}
// Put a bubble of kind t (or a rainbow) at cell and resolve: matches of 3+, then anything no longer hanging from the top drops.
function placeBubble(bd, cell, t, rainbow = false) {
  const out = { popped: [], dropped: [], rescued: [], fizzled: false, lost: false, won: false };
  if (!cell) return out;
  const [r, c] = cell; bd.shots++;
  if (r >= BUB.lose) { // below the line
    if (bd.mode === 'sprout') { out.fizzled = true; return finish(); } // Sprout: it just fizzles, nothing lost
    bd.rows[r][c] = { t }; out.lost = true; return finish();
  }
  if (rainbow) { // a rainbow joins the kind most common around it
    const cnt = {}; for (const [rr, cc] of bubNeighbors(bd, r, c)) { const b = bd.rows[rr][cc]; if (b && !b.s) cnt[b.t] = (cnt[b.t] || 0) + 1; }
    const k = Object.keys(cnt).sort((a, b2) => cnt[b2] - cnt[a])[0]; t = k === undefined ? t : +k;
  }
  bd.rows[r][c] = { t };
  const group = [], seen = new Set([r + ',' + c]), q = [[r, c]];
  while (q.length) { const [qr, qc] = q.pop(); group.push([qr, qc]); for (const [nr, nc] of bubNeighbors(bd, qr, qc)) { const b = bd.rows[nr][nc], k = nr + ',' + nc; if (b && !b.s && b.t === t && !seen.has(k)) { seen.add(k); q.push([nr, nc]); } } }
  if (group.length >= 3) {
    for (const [gr, gc] of group) { const b = bd.rows[gr][gc]; if (b.c) out.rescued.push(b.c); out.popped.push([gr, gc]); bd.rows[gr][gc] = null; }
    // floating bubbles fall (stones too)
    const hang = new Set(), q2 = []; for (let cc = 0; cc < BUB.cols; cc++) if (bd.rows[0][cc]) { hang.add('0,' + cc); q2.push([0, cc]); }
    while (q2.length) { const [qr, qc] = q2.pop(); for (const [nr, nc] of bubNeighbors(bd, qr, qc)) { const k = nr + ',' + nc; if (bd.rows[nr][nc] && !hang.has(k)) { hang.add(k); q2.push([nr, nc]); } } }
    for (let rr = 0; rr < bd.rows.length; rr++) for (let cc = 0; cc < BUB.cols; cc++) if (bd.rows[rr][cc] && !hang.has(rr + ',' + cc)) { const b = bd.rows[rr][cc]; if (b.c) out.rescued.push(b.c); out.dropped.push([rr, cc]); bd.rows[rr][cc] = null; }
    if (out.popped.length + out.dropped.length >= 6) bd.rainbow = true; // a big move earns a rainbow bubble
  }
  bd.rescued.push(...out.rescued);
  return finish();
  function finish() {
    const M = BUB_MODES[bd.mode];
    if (!out.lost && M.drop && bd.shots % M.drop === 0) { // Guardian: the branches creep down a row
      bd.rows.pop(); bd.rows.unshift(Array(BUB.cols).fill(null)); bd.parity ^= 1;
      for (let cc = 0; cc < BUB.cols; cc++) bd.rows[0][cc] = { t: Math.floor(((bd.shots * 7 + cc * 3) % 10) / 2) % M.kinds };
      out.lowered = true;
    }
    if (bd.rows.slice(BUB.lose).some(row => row.some(Boolean)) && bd.mode !== 'sprout') out.lost = true;
    if (bd.mode === 'sprout') for (let rr = BUB.lose; rr < bd.rows.length; rr++) bd.rows[rr].fill(null);
    out.won = bd.rescued.length >= bd.critters;
    if (!out.won && M.shots && bd.shots >= M.shots) out.lost = true;
    return out;
  }
}
// The next bubble is always a kind still on the board, so every board stays solvable.
function nextKind(bd, rnd = Math.random) {
  const kinds = [...new Set(bd.rows.flat().filter(b => b && !b.s).map(b => b.t))];
  if (!kinds.length) return 0;
  // gently favor kinds next to a critter, so play keeps moving toward rescues
  const near = []; bd.rows.forEach((row, r) => row.forEach((b, c) => { if (b && b.c) for (const [nr, nc] of bubNeighbors(bd, r, c)) { const n = bd.rows[nr][nc]; if (n && !n.s) near.push(n.t); } if (b && b.c) near.push(b.t); }));
  return near.length && rnd() < 0.5 ? near[Math.floor(rnd() * near.length)] : kinds[Math.floor(rnd() * kinds.length)];
}
const bubClone = bd => Object.assign({}, bd, { rows: bd.rows.map(row => row.map(b => b && Object.assign({}, b))), rescued: bd.rescued.slice() });
// Aim help (Sprout): the angle that does the most good with kind t. Also used by the automated play-through tests.
function bestAim(bd, t, steps = 61) {
  let best = { score: -1, angle: 0 };
  for (let i = 0; i < steps; i++) {
    const a = -1.3 + 2.6 * i / (steps - 1), sh = traceShot(bd, a); if (!sh.cell) continue;
    const b2 = bubClone(bd), res = placeBubble(b2, sh.cell, t);
    const score = res.rescued.length * 100 + res.popped.length * 3 + res.dropped.length * 5 - (res.fizzled ? 50 : 0) - sh.cell[0] * 0.5
      + bubNeighbors(bd, sh.cell[0], sh.cell[1]).filter(([r, c]) => bd.rows[r][c] && bd.rows[r][c].t === t).length * 4;
    if (score > best.score) best = { score, angle: a, cell: sh.cell };
  }
  return best;
}

// ================= Mochi's Café =================
// Forest babies order a dish; Addison works through the recipe's steps: gather, slice, pour, stir, bake, decorate, serve.
// No timers and no failing: a wrong tap just gets a gentle "not that one". Harder modes add amounts to count and fractions.
const CAFE_STEPS = { // per recipe: the stages after gathering (serve is always last)
  smoothie: [['slice', 'banana'], ['pour', 'milk'], ['stir']],
  berrybowl: [['decorate', 'blueberry']],
  oatmeal: [['pour', 'milk'], ['stir'], ['decorate', 'honey']],
  chocobanana: [['slice', 'banana'], ['decorate', 'chocolate']],
  honeyapple: [['slice', 'apple'], ['decorate', 'honey']],
  sunsalad: [['slice', 'carrot'], ['stir']],
  parfait: [['decorate', 'blueberry'], ['decorate', 'honey']],
  cheeseplate: [['slice', 'apple'], ['slice', 'cheese']],
  muffin: [['stir'], ['bake'], ['decorate', 'carrot']],
  cocoa: [['pour', 'milk'], ['stir']],
};
const CAFE_LAYOUTS = [
  { id: 'morning', name: 'Morning Café', menu: ['smoothie', 'oatmeal', 'berrybowl', 'honeyapple', 'cocoa'] },
  { id: 'picnic', name: 'Picnic Stand', menu: ['sunsalad', 'cheeseplate', 'chocobanana', 'berrybowl', 'honeyapple'] },
  { id: 'bakery', name: 'Starlight Bakery', menu: ['muffin', 'cocoa', 'parfait', 'oatmeal', 'smoothie'] },
];
const CAFE_MODES = {
  sprout: { orders: 3, amount: [1, 1], fills: [1], cuts: [2], dots: [3], stir: 3, glow: true },
  explorer: { orders: 4, amount: [1, 3], fills: [1, 0.5], cuts: [2, 3, 4], dots: [3, 4, 5], stir: 3, glow: true },
  guardian: { orders: 5, amount: [1, 4], fills: [0.25, 0.5, 0.75, 1], cuts: [3, 4, 6], dots: [4, 5, 6], stir: 4, glow: false },
};
const FRACTION_NAMES = { 0.25: 'a quarter', 0.5: 'half', 0.75: 'three quarters', 1: 'all the way' };
function makeCafeDay(layoutIx, mode, seed = 1) {
  const L = CAFE_LAYOUTS[layoutIx % CAFE_LAYOUTS.length], M = CAFE_MODES[mode] || CAFE_MODES.sprout, rnd = bubRng(seed * 3 + layoutIx);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const orders = [], who = BUB_CRITTERS.map(c => c[0]);
  let lastRecipe = null;
  for (let i = 0; i < M.orders; i++) {
    let rid; do { rid = pick(L.menu); } while (rid === lastRecipe); lastRecipe = rid;
    const r = RECIPES.find(x => x.id === rid), items = {};
    for (const id of r.needs) items[id] = M.amount[0] + Math.floor(rnd() * (M.amount[1] - M.amount[0] + 1));
    const steps = [{ k: 'gather' }].concat(CAFE_STEPS[rid].map(([k, item]) => k === 'slice' ? { k, item, n: pick(M.cuts) } : k === 'pour' ? { k, item, fill: pick(M.fills) } : k === 'stir' ? { k, n: M.stir } : k === 'decorate' ? { k, item, n: pick(M.dots) } : { k }), [{ k: 'serve' }]);
    orders.push({ who: who[(i + seed) % who.length], recipe: rid, items, steps });
  }
  return { layout: layoutIx % CAFE_LAYOUTS.length, mode, orders, at: 0, step: 0, got: {}, progress: 0, mistakes: 0, served: 0 };
}
const cafeOrder = d => d.orders[d.at], cafeStep = d => cafeOrder(d) && cafeOrder(d).steps[d.step];
// Put an ingredient in the bowl. 'ok' (still gathering), 'done' (all gathered), 'wrong' (not in this recipe), 'enough' (already have them all).
function cafeGather(d, id) {
  const o = cafeOrder(d), st = cafeStep(d); if (!o || !st || st.k !== 'gather') return null;
  if (!o.items[id]) { d.mistakes++; return 'wrong'; }
  if ((d.got[id] || 0) >= o.items[id]) return 'enough';
  d.got[id] = (d.got[id] || 0) + 1;
  return Object.entries(o.items).every(([k, n]) => (d.got[k] || 0) >= n) ? 'done' : 'ok';
}
// Pouring is right within a sixteenth of the line.
const cafePourOk = (target, level) => Math.abs(level - target) <= 1 / 16 + 1e-9;
// One tap (cut, stir turn or topping); returns true when that step is finished.
function cafeTap(d) { const st = cafeStep(d); if (!st || !['slice', 'stir', 'decorate'].includes(st.k)) return false; d.progress = Math.min(cafeNeed(st), d.progress + 1); return d.progress >= cafeNeed(st); }
const cafeNeed = st => st.k === 'slice' ? st.n - 1 : st.n; // n pieces need n-1 cuts
// Move to the next step (or the next customer). Returns 'step', 'order' or 'day'.
function cafeNext(d) {
  const o = cafeOrder(d); d.progress = 0;
  if (d.step < o.steps.length - 1) { d.step++; return 'step'; }
  d.served++; d.at++; d.step = 0; d.got = {};
  return d.at >= d.orders.length ? 'day' : 'order';
}
const cafeRating = d => d.mistakes <= 2 ? 3 : d.mistakes <= 6 ? 2 : 1;

// ================= Treasure Hunt =================
// Real hidden objects in illustrated scenes: small things tucked in random places, some partly behind leaves or grass.
// Scene coordinates: x and y from 0 to 1 over a 3:2 picture. Distances use the picture's shape (x counts 1.5×).
const HUNT_ITEMS = [['key', '🔑', 'golden key'], ['acorn', '🌰', 'acorn'], ['feather', '🪶', 'feather'], ['shell', '🐚', 'seashell'],
  ['teacup', '☕', 'teacup'], ['crown', '👑', 'little crown'], ['mitten', '🧤', 'mitten'], ['bell', '🔔', 'bell']];
const HUNT_SCENES = [
  { id: 'meadow', name: 'Sunny Meadow', zone: [0.05, 0.38, 0.95, 0.93], sky: ['#cdeeff', '#bfe3a8'] },
  { id: 'attic', name: 'Cozy Attic', zone: [0.05, 0.2, 0.95, 0.93], sky: ['#f3dcc0', '#d9b88f'] },
  { id: 'pond', name: 'Lily Pond', zone: [0.05, 0.33, 0.95, 0.93], sky: ['#d6ecff', '#9fd4c4'] },
];
const HUNT_MODES = {
  sprout: { find: 4, size: 0.1, cover: 0, decoys: 0, list: 'picture', hint: true },
  explorer: { find: 6, size: 0.08, cover: 0.35, decoys: 2, list: 'picture', hint: true },
  guardian: { find: 7, size: 0.065, cover: 0.45, decoys: 1, list: 'shape', hint: false },
};
const huntDist = (a, b) => Math.hypot((a.x - b.x) * 1.5, a.y - b.y);
function makeHunt(layoutIx, mode, seed = 1) {
  const S0 = HUNT_SCENES[layoutIx % HUNT_SCENES.length], M = HUNT_MODES[mode] || HUNT_MODES.sprout, rnd = bubRng(seed * 7 + layoutIx * 31);
  const ids = HUNT_ITEMS.map(i => i[0]);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const list = ids.slice(0, M.find), decoys = ids.slice(M.find, M.find + M.decoys), items = [];
  const [x0, y0, x1, y1] = S0.zone, minD = M.size * 1.9;
  for (const id of list.concat(decoys)) {
    let p = null;
    for (let tries = 0; tries < 400 && !p; tries++) {
      const c = { x: x0 + M.size / 2 + rnd() * (x1 - x0 - M.size), y: y0 + M.size + rnd() * (y1 - y0 - M.size * 1.5) };
      if (items.every(o => huntDist(o, c) >= minD)) p = c;
    }
    if (!p) continue; // the zone is full (never happens with these sizes; checked by tests)
    const side = Math.floor(rnd() * 3); // 0: grass from below, 1: leaves from the left, 2: from the right
    items.push({ id, x: +p.x.toFixed(4), y: +p.y.toFixed(4), s: M.size, target: list.includes(id), found: false, cover: M.cover ? { side, k: M.cover * (0.7 + rnd() * 0.3) } : null });
  }
  return { scene: layoutIx % HUNT_SCENES.length, mode, list, items, found: [], misses: 0 };
}
// A tap at (x, y). r is the tap radius in picture units (at least the item's own size, so small things stay tappable).
function huntTap(h, x, y, r = 0) {
  let best = null, bd = Infinity;
  for (const it of h.items) { const d = huntDist(it, { x, y }); if (d <= Math.max(r, it.s * 0.75) && d < bd) { bd = d; best = it; } }
  if (best && best.found) return { k: 'again', id: best.id }; // already found: no harm in tapping it again
  if (!best) { h.misses++; return { k: 'miss' }; }
  if (!best.target) { h.misses++; return { k: 'decoy', id: best.id }; }
  best.found = true; h.found.push(best.id);
  return { k: 'found', id: best.id, done: h.found.length >= h.list.length };
}
const huntHint = h => h.items.find(i => i.target && !i.found) || null;
const huntRating = h => h.misses <= 2 ? 3 : h.misses <= 6 ? 2 : 1;

// ================= Music Party =================
// Mochi plays a pattern on the instrument; Addison plays it back. Every pad has its own color, symbol and sound,
// and lights up, so the game also works with the sound off. Patterns grow each round; a slip just replays it.
const MUSIC_LAYOUTS = [
  { id: 'xylo', name: 'Xylophone Garden', kind: 'xylo', pads: [['C', 523, '#e9839b', '♥'], ['D', 587, '#f4b942', '★'], ['E', 659, '#86b47a', '♣'], ['G', 784, '#6fb7ef', '●'], ['A', 880, '#b48ef0', '▲'], ['C2', 1047, '#f08a5a', '◆']] },
  { id: 'bells', name: 'Bell Tower', kind: 'bell', pads: [['do', 659, '#f7c948', '🔔'], ['re', 740, '#f08aa8', '🌸'], ['mi', 831, '#7cc77a', '🍀'], ['sol', 988, '#6fb7ef', '💧'], ['la', 1109, '#b48ef0', '🌙'], ['do2', 1319, '#f4a261', '☀️']] },
  { id: 'drums', name: 'Drum Circle', kind: 'drum', pads: [['boom', 70, '#c9785a', '🥁'], ['tap', 200, '#86b47a', '🪵'], ['clap', 0, '#f4b942', '👏'], ['shake', -1, '#6fb7ef', '🌰'], ['tok', 400, '#e9839b', '🥥'], ['ding', 1200, '#b48ef0', '🔺']] },
];
const MUSIC_MODES = {
  sprout: { pads: 3, rounds: [2, 3, 4, 5], gap: 900 },
  explorer: { pads: 5, rounds: [3, 4, 5, 6, 7], gap: 700 },
  guardian: { pads: 6, rounds: [4, 5, 6, 7, 8, 9], gap: 520 },
};
function makeMusic(layoutIx, mode, seed = 1) {
  const L = MUSIC_LAYOUTS[layoutIx % MUSIC_LAYOUTS.length], M = MUSIC_MODES[mode] || MUSIC_MODES.sprout, rnd = bubRng(seed * 13 + layoutIx * 17);
  const pads = L.pads.slice(0, M.pads).map((p, i) => i);
  // each round's pattern starts with the last round's, plus new notes (like a song you learn bit by bit)
  const rounds = []; let seq = [];
  for (const len of M.rounds) {
    while (seq.length < len) { let k; do { k = pads[Math.floor(rnd() * pads.length)]; } while (seq.length >= 2 && seq[seq.length - 1] === k && seq[seq.length - 2] === k); seq.push(k); }
    rounds.push(seq.slice());
  }
  return { layout: layoutIx % MUSIC_LAYOUTS.length, mode, pads, rounds, round: 0, pos: 0, mistakes: 0 };
}
// One tap on pad k: 'ok' (keep going), 'round' (pattern finished), 'done' (song finished) or 'oops' (start the pattern again).
function musicTap(m, k) {
  const seq = m.rounds[m.round]; if (!seq) return null;
  if (seq[m.pos] !== k) { m.mistakes++; m.pos = 0; return 'oops'; }
  m.pos++;
  if (m.pos < seq.length) return 'ok';
  m.pos = 0; m.round++;
  return m.round >= m.rounds.length ? 'done' : 'round';
}
const musicRating = m => m.mistakes <= 1 ? 3 : m.mistakes <= 4 ? 2 : 1;
