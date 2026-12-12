// ---------- PLAY-05: every owned toy plays differently (rules only, no DOM) ----------
// Quick play stays short (about a minute) and has nothing to lose. Toys are never charged again and add no new rewards:
// finishing is one normal 'play' care action (its friendship XP is already limited to once a day by CARE_ACTIONS).
// Coordinates are percent of the 5:3 room scene (x 0–100 left to right, y 0–100 top to bottom).
const TOY_PLAY = {
  pinecone: { title: 'Pinecone catch', how: 'The pinecones roll and hop around. Tap each one to catch it!' },
  ball: { title: 'Bouncy ball hoops', how: 'Tap where to throw. The ball bounces off the walls. Get it through the star hoop!' },
  wand: { title: 'Bubble wand', how: 'Tap a big bubble and it splits in two. Pop all the little ones!' },
  teddy: { title: "Teddy's tea party", how: 'Tap a treat, then tap the friend who wants it.' },
  puzzle: { title: 'Puzzle box', how: 'Tap a tile to turn it. Turn them all to finish the picture!' },
  kite: { title: 'Kite flying', how: 'Tap high or low in the sky to steer the kite. Catch the stars and go around the clouds!' },
  drum: { title: 'Drum beats', how: 'Copy Mochi\'s beat: tap each box to pick Boom, Tap or quiet. Then press Play!' },
  train: { title: 'Train tracks', how: 'Tap an empty spot to pick a track piece. Join the tracks, then press Go!' },
  carousel: { title: 'Carousel ride', how: 'Mochi rides the glowing horse. Tap Grab when Mochi is under the golden ring!' },
};
const TOY_IDS = Object.keys(TOY_PLAY);
const toyRng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// Bounces a moving value between lo and hi (a triangle wave), so positions are a pure function of time.
function toyReflect(v, lo, hi) { const w = hi - lo, m = ((v - lo) % (2 * w) + 2 * w) % (2 * w); return lo + (m <= w ? m : 2 * w - m); }

// ---- Pinecone: moving targets ----
function makeCatch(seed = 1, n = 5) {
  const r = toyRng(seed * 3 + 1);
  return { kind: 'pinecone', got: 0, n, items: Array.from({ length: n }, (_, k) => ({ x0: 15 + r() * 70, y0: 35 + r() * 45, vx: (r() < .5 ? -1 : 1) * (5 + r() * 6), vy: (r() < .5 ? -1 : 1) * (3 + r() * 4), done: false })) };
}
const catchPos = (it, t) => ({ x: toyReflect(it.x0 + it.vx * t, 10, 90), y: toyReflect(it.y0 + it.vy * t, 30, 86) });
function catchTap(s, k) { const it = s.items[k]; if (!it || it.done) return 'again'; it.done = true; s.got++; return s.got >= s.n ? 'done' : 'got'; }

// ---- Ball: aim and bounce ----
const BALL_FROM = { x: 50, y: 86 }, BALL_WALL = { l: 4, r: 96, top: 6, floor: 94 };
const BALL_LEVELS = [
  { hoop: { x: 50, y: 20 }, clouds: [] },
  { hoop: { x: 18, y: 26 }, clouds: [{ x: 33, y: 55, r: 9 }] },
  { hoop: { x: 82, y: 24 }, clouds: [{ x: 66, y: 54, r: 9 }, { x: 40, y: 34, r: 7 }] },
];
const BALL_HOOP_R = 8;
function makeBall() { return { kind: 'ball', level: 0, throws: 0, n: BALL_LEVELS.length, aim: { x: 50, y: 20 } }; }
// Distance from point p to segment a–b, and the fraction along it.
function segDist(a, b, p) { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)); return { d: Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y), t }; }
// The ball flies straight toward the aim point and bounces off the walls and ceiling (up to 3 bounces), until it
// goes through the hoop, bumps a cloud, or drops to the floor. Returns the points it passes and how it ended.
function ballPath(level, aim) {
  const L = BALL_LEVELS[level], W = BALL_WALL; let p = { x: BALL_FROM.x, y: BALL_FROM.y };
  let dx = aim.x - p.x, dy = aim.y - p.y; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
  if (dy > -0.15) { dy = -0.15; const n = Math.hypot(dx, dy); dx /= n; dy /= n; } // always thrown upward
  const pts = [{ x: p.x, y: p.y }];
  for (let bounce = 0; bounce <= 3; bounce++) {
    // distance to the next wall
    const tx = dx > 0 ? (W.r - p.x) / dx : dx < 0 ? (W.l - p.x) / dx : Infinity, ty = dy < 0 ? (W.top - p.y) / dy : dy > 0 ? (W.floor - p.y) / dy : Infinity;
    const t = Math.min(tx, ty), q = { x: p.x + dx * t, y: p.y + dy * t };
    // what does this stretch hit first?
    let first = null;
    const h = segDist(p, q, L.hoop); if (h.d < BALL_HOOP_R) first = { end: 'hoop', t: h.t };
    for (const c of L.clouds) { const s = segDist(p, q, c); if (s.d < c.r && (!first || s.t < first.t)) first = { end: 'cloud', t: s.t }; }
    if (first) { pts.push({ x: p.x + (q.x - p.x) * first.t, y: p.y + (q.y - p.y) * first.t }); return { pts, end: first.end }; }
    pts.push(q); p = q;
    if (t === ty && dy > 0) return { pts, end: 'floor' };
    if (t === tx) dx = -dx; else dy = -dy;
  }
  // out of bounces: it drops down to the floor
  pts.push({ x: p.x, y: W.floor }); return { pts, end: 'floor' };
}
function ballThrow(s, aim) { s.throws++; const r = ballPath(s.level, aim); if (r.end === 'hoop') { s.level++; r.result = s.level >= s.n ? 'done' : 'hoop'; } else r.result = r.end; return r; }

// ---- Bubble wand: big bubbles split in two; small ones pop ----
function makeWand(seed = 1, big = 4) {
  const r = toyRng(seed * 5 + 2), items = [];
  for (let k = 0; k < big; k++) items.push({ big: true, x0: 18 + k * 21 + r() * 6, y0: 70 - r() * 30, vx: (r() < .5 ? -1 : 1) * (2 + r() * 3), vy: -(4 + r() * 3), t0: 0, done: false });
  return { kind: 'wand', items, popped: 0, n: big * 2 };
}
const wandPos = (b, t) => ({ x: toyReflect(b.x0 + b.vx * (t - b.t0), 10, 90), y: toyReflect(b.y0 + b.vy * (t - b.t0), 22, 82) });
function wandTap(s, k, t) {
  const b = s.items[k]; if (!b || b.done) return 'again';
  b.done = true;
  if (b.big) { const p = wandPos(b, t); for (const side of [-1, 1]) s.items.push({ big: false, x0: p.x, y0: p.y, vx: side * (5 + (k % 3)), vy: side === 1 ? -4 : 4, t0: t, done: false }); return 'split'; }
  s.popped++; return s.popped >= s.n ? 'done' : 'pop';
}

// ---- Teddy: pretend tea party ----
const TEA_GUESTS = [['teddy', '🧸', 'Teddy'], ['bunny', '🐰', 'Bunny'], ['owl', '🦉', 'Owlet']];
const TEA_TREATS = [['tea', '🫖', 'tea'], ['cake', '🍰', 'cake'], ['cookie', '🍪', 'a cookie'], ['berry', '🍓', 'strawberries'], ['cupcake', '🧁', 'a cupcake']];
function makeTea(seed = 1, rounds = 2) {
  const r = toyRng(seed * 7 + 3), ids = TEA_TREATS.map(t => t[0]);
  const wants = Array.from({ length: rounds }, () => { const pool = ids.slice(); return TEA_GUESTS.map(() => pool.splice(Math.floor(r() * pool.length), 1)[0]); });
  return { kind: 'teddy', round: 0, rounds, wants, served: [false, false, false], pick: null };
}
function teaServe(s, guest, treat) {
  if (s.round >= s.rounds || s.served[guest] === undefined || s.served[guest]) return 'again';
  if (s.wants[s.round][guest] !== treat) return 'nope';
  s.served[guest] = true; s.pick = null;
  if (s.served.every(Boolean)) { s.round++; if (s.round >= s.rounds) return 'done'; s.served = [false, false, false]; return 'round'; }
  return 'yum';
}

// ---- Puzzle box: turn the tiles ----
const PUZZLE_PICS = [['🦊', 'a fox'], ['🌻', 'a sunflower'], ['🐢', 'a turtle'], ['🍄', 'a mushroom'], ['🐳', 'a whale']];
function makePuzzle(seed = 1, count = 3) {
  const r = toyRng(seed * 11 + 4), pics = PUZZLE_PICS.slice(), list = [];
  for (let k = 0; k < count; k++) {
    const pic = pics.splice(Math.floor(r() * pics.length), 1)[0], rot = [0, 0, 0, 0].map(() => Math.floor(r() * 4));
    while (rot.filter(x => x).length < 2 + (k > 0 ? 1 : 0)) rot[Math.floor(r() * 4)] = 1 + Math.floor(r() * 3);
    list.push({ pic, rot });
  }
  return { kind: 'puzzle', ix: 0, list, turns: 0 };
}
function puzzleTurn(s, tile) {
  const p = s.list[s.ix]; if (!p || p.rot[tile] === undefined) return 'again';
  p.rot[tile] = (p.rot[tile] + 1) % 4; s.turns++;
  if (p.rot.every(x => x === 0)) { s.ix++; return s.ix >= s.list.length ? 'done' : 'solved'; }
  return 'turn';
}

// ---- Kite: steer around clouds, catch stars ----
const KITE = { x: 24, speed: 14, climb: 40, top: 14, bottom: 86, hit: 7, need: 6 };
function makeKite(seed = 1) {
  const r = toyRng(seed * 13 + 5), objs = []; let at = 1.2;
  for (let k = 0; k < 40; k++) {
    const star = k % 3 !== 1, y = KITE.top + 4 + r() * (KITE.bottom - KITE.top - 8);
    objs.push({ kind: star ? 'star' : 'cloud', y, at, done: false });
    if (!star) objs.push({ kind: 'star', y: y < 50 ? y + 30 : y - 30, at: at + 0.15, done: false }); // a star to steer to, away from each cloud
    at += 1.3 + r() * 0.9;
  }
  return { kind: 'kite', t: 0, y: 50, goal: 50, stars: 0, bumps: 0, wobble: 0, objs, n: KITE.need };
}
const kiteObjX = (o, t) => 110 - KITE.speed * (t - o.at);
function kiteStep(s, dt) {
  s.t += dt; s.wobble = Math.max(0, s.wobble - dt);
  const d = s.goal - s.y, step = KITE.climb * dt; s.y += Math.abs(d) <= step ? d : Math.sign(d) * step;
  const events = [];
  for (const o of s.objs) {
    if (o.done) continue; const x = kiteObjX(o, s.t); if (x < KITE.x - 10 || x > KITE.x + 10) continue;
    if (Math.abs(x - KITE.x) < KITE.hit && Math.abs(o.y - s.y) < (o.kind === 'cloud' ? 10 : 9)) {
      o.done = true;
      if (o.kind === 'star') { s.stars++; events.push(s.stars >= s.n ? 'done' : 'star'); }
      else { s.bumps++; s.wobble = 0.8; events.push('bump'); }
    }
  }
  // never runs out: a fresh sky once every object has gone by
  if (s.objs.every(o => o.done || kiteObjX(o, s.t) < -10)) { const more = makeKite(Math.floor(s.t * 7) + 3).objs; more.forEach(o => { o.at += s.t; }); s.objs = more; }
  return events;
}
const kiteSteer = (s, y) => { s.goal = Math.max(KITE.top, Math.min(KITE.bottom, y)); };

// ---- Drum: copy the beat ----
const DRUM_SOUNDS = ['rest', 'boom', 'tap'];
const DRUM_BEATS = [['boom', 'rest', 'boom', 'rest'], ['boom', 'tap', 'tap', 'rest'], ['tap', 'boom', 'tap', 'boom'], ['boom', 'boom', 'tap', 'rest'], ['tap', 'tap', 'boom', 'rest'], ['boom', 'rest', 'tap', 'tap']];
function makeDrum(seed = 1, rounds = 3) { const r = toyRng(seed * 17 + 6), pool = DRUM_BEATS.slice(); return { kind: 'drum', round: 0, rounds, beats: Array.from({ length: rounds }, () => pool.splice(Math.floor(r() * pool.length), 1)[0]), mine: ['rest', 'rest', 'rest', 'rest'], tries: 0 }; }
function drumSet(s, step) { if (s.round >= s.rounds || s.mine[step] === undefined) return null; s.mine[step] = DRUM_SOUNDS[(DRUM_SOUNDS.indexOf(s.mine[step]) + 1) % 3]; return s.mine[step]; }
// Which steps differ from Mochi's beat (empty when it matches).
const drumWrong = s => s.mine.map((v, i) => v === s.beats[s.round][i] ? -1 : i).filter(i => i >= 0);
function drumCheck(s) { if (s.round >= s.rounds) return 'again'; s.tries++; if (drumWrong(s).length) return 'nope'; s.round++; s.mine = ['rest', 'rest', 'rest', 'rest']; return s.round >= s.rounds ? 'done' : 'round'; }

// ---- Train: build a working track ----
// Pieces join two sides: n(orth) e(ast) s(outh) w(est). The train enters at the west of `from`, leaves at the east of `to`.
const TRACK_PIECES = { h: 'ew', v: 'ns', ne: 'ne', nw: 'nw', se: 'es', sw: 'sw' };
const TRACK_ORDER = ['h', 'v', 'ne', 'nw', 'se', 'sw'];
const TRAIN_LEVELS = [
  { cols: 4, rows: 3, from: 1, to: 1, cells: { '0,1': 'h', '1,1': null, '2,1': 'h', '3,1': null } },
  { cols: 4, rows: 3, from: 0, to: 2, cells: { '0,0': 'h', '1,0': null, '1,1': 'v', '1,2': null, '2,2': 'h', '3,2': 'h' } },
  { cols: 5, rows: 3, from: 2, to: 0, cells: { '0,2': 'h', '1,2': null, '1,1': 'v', '1,0': null, '2,0': 'h', '3,0': null, '4,0': 'h' } },
];
function makeTrain() { return { kind: 'train', level: 0, n: TRAIN_LEVELS.length, grid: trainGrid(0), runs: 0 }; }
function trainGrid(level) { const L = TRAIN_LEVELS[level], g = {}; for (const [k, v] of Object.entries(L.cells)) g[k] = v ? { p: v, fixed: true } : { p: null, fixed: false }; return g; }
function trainCycle(s, key) { const c = s.grid[key]; if (!c || c.fixed) return null; c.p = TRACK_ORDER[(TRACK_ORDER.indexOf(c.p) + 1) % TRACK_ORDER.length]; return c.p; }
const TRACK_STEP = { n: [0, -1, 's'], s: [0, 1, 'n'], e: [1, 0, 'w'], w: [-1, 0, 'e'] };
// Follows the track from the start. ok: it reaches the far station. path: the cells passed; stop: where it ran out.
function trainRun(s) {
  const L = TRAIN_LEVELS[s.level]; let x = 0, y = L.from, side = 'w'; const path = [];
  for (let guard = 0; guard < 40; guard++) {
    const key = x + ',' + y, c = s.grid[key];
    if (!c || !c.p || !TRACK_PIECES[c.p].includes(side)) return { ok: false, path, stop: key };
    path.push(key); const out = TRACK_PIECES[c.p].replace(side, '');
    if (out === 'e' && x === L.cols - 1) return { ok: y === L.to, path, stop: y === L.to ? null : key };
    const [dx, dy, back] = TRACK_STEP[out]; x += dx; y += dy; side = back;
    if (x < 0 || y < 0 || y >= L.rows || x >= L.cols) return { ok: false, path, stop: key };
  }
  return { ok: false, path, stop: null };
}
function trainGo(s) { s.runs++; const r = trainRun(s); if (r.ok) { s.level++; r.result = s.level >= s.n ? 'done' : 'next'; if (s.level < s.n) s.grid = trainGrid(s.level); } else r.result = 'stuck'; return r; }

// ---- Carousel: grab the golden ring ----
// Mochi's horse goes round (angle in degrees; 0 = under the ring at the top). A grab within the window catches it.
const CAROUSEL = { window: 26, speeds: [55, 70, 85], need: 3 };
function makeCarousel() { return { kind: 'carousel', t: 0, angle: 180, rings: 0, n: CAROUSEL.need, grabs: 0 }; }
function carouselStep(s, dt) { s.t += dt; s.angle = (s.angle + CAROUSEL.speeds[Math.min(s.rings, CAROUSEL.speeds.length - 1)] * dt) % 360; }
const carouselOff = s => { const a = ((s.angle % 360) + 360) % 360; return a > 180 ? a - 360 : a; }; // -180..180, negative = still coming
function carouselGrab(s) { s.grabs++; const off = carouselOff(s); if (Math.abs(off) <= CAROUSEL.window) { s.rings++; s.angle = (s.angle + 120) % 360; return s.rings >= s.n ? 'done' : 'ring'; } return off < 0 ? 'early' : 'late'; }

function makeToy(id, seed = 1) {
  return ({ pinecone: () => makeCatch(seed), ball: makeBall, wand: () => makeWand(seed), teddy: () => makeTea(seed), puzzle: () => makePuzzle(seed), kite: () => makeKite(seed), drum: () => makeDrum(seed), train: makeTrain, carousel: makeCarousel }[id] || (() => null))();
}
