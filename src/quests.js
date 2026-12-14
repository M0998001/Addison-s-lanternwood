// ---------- ADV-01: multi-stage adventures (rules only, no DOM) ----------
// An upgraded destination is a trail of stages, each its own little game. A fork lets Addison pick a path, and the
// two paths really play differently. Every stage leaves a clue sticker on the trail map; the last stage (the treasure
// chest) opens with those clues. Nothing can be failed: a wrong move just says "try again" and nothing is lost.
// Coordinates are percent of the 5:3 scene. Finishing still goes through claimAdventure (first clear rewarded once).
const QUESTS = {
  mushroom: {
    stages: [
      { kind: 'find', name: 'Find the mushrooms', e: '🍄' },
      { kind: 'raft', name: 'Cross the stream', e: '🛶' },
      { kind: 'fork', name: 'Pick a path', e: '🪧', paths: { left: { kind: 'trail', name: 'The hidden trail', e: '🐾' }, right: { kind: 'helper', name: 'Help Hedgehog', e: '🦔' } } },
      { kind: 'cave', name: 'Explore the cave', e: '🔦' },
      { kind: 'chest', name: 'Open the treasure', e: '🧰' },
    ],
  },
  caverns: {
    stages: [
      { kind: 'pattern', name: 'Crystal patterns', e: '🔷' },
      { kind: 'beam', name: 'Light the way', e: '🔦' },
      { kind: 'fork', name: 'Pick a tunnel', e: '🪧', paths: { left: { kind: 'echo', name: 'Crystal echoes', e: '🎵' }, right: { kind: 'sort', name: 'Sort the crystals', e: '📏' } } },
      { kind: 'door', name: 'The star doors', e: '🚪' },
      { kind: 'chest', name: 'Open the treasure', e: '🧰' },
    ],
  },
  falls: {
    stages: [
      { kind: 'stones', name: 'Rainbow stones', e: '🪨' },
      { kind: 'bridge', name: 'Fix the bridge', e: '🌉' },
      { kind: 'fork', name: 'Pick a path', e: '🪧', paths: { left: { kind: 'mix', name: 'Mix the colors', e: '🎨' }, right: { kind: 'colorhunt', name: 'Find the colors', e: '🔍' } } },
      { kind: 'mist', name: 'Peek through the mist', e: '🌫️' },
      { kind: 'chest', name: 'Open the treasure', e: '🧰' },
    ],
  },
  meadow: {
    stages: [
      { kind: 'flutter', name: 'Catch butterflies', e: '🦋' },
      { kind: 'match', name: 'Flower pairs', e: '🌼' },
      { kind: 'fork', name: 'Pick a path', e: '🪧', paths: { left: { kind: 'flowerbed', name: 'Copy the flowerbed', e: '🌷' }, right: { kind: 'shadow', name: 'Butterfly shadows', e: '🌑' } } },
      { kind: 'album', name: 'Butterfly album', e: '📒' },
      { kind: 'chest', name: 'Open the treasure', e: '🧰' },
    ],
  },
  lake: {
    stages: [
      { kind: 'fishing', name: 'Gentle fishing', e: '🎣' },
      { kind: 'lily', name: 'Lily-pad hops', e: '🪷' },
      { kind: 'fork', name: 'Pick a path', e: '🪧', paths: { left: { kind: 'reflect', name: 'Star reflections', e: '✨' }, right: { kind: 'boat', name: 'Paper boat', e: '⛵' } } },
      { kind: 'discover', name: 'Water discoveries', e: '🔍' },
      { kind: 'chest', name: 'Open the treasure', e: '🧰' },
    ],
  },
};
// ---- Butterfly Meadow and Moonlight Lake data ----
const BFLY_KINDS = [['blue', '#5aa8ff'], ['yellow', '#ffd23f'], ['pink', '#ff8fc8'], ['green', '#6fd37a']];
const MATCH_FLOWERS = ['🌻', '🌷', '🌹', '🌼', '🪻', '🌸'];
// Water facts (simple, well-known; reviewed wording for a 6-year-old).
const LAKE_FACTS = [['🐸', 'Frogs start life as tadpoles that swim with a tail.'], ['🐢', 'Turtles come up to the top of the water to breathe air.'], ['🐟', 'Fish breathe underwater with gills.'], ['🦆', 'Ducks have oily feathers that keep them dry.'], ['🪷', 'Water lilies float because their leaves are full of air.'], ['🐌', 'Some snails live under the water and eat tiny plants.']];
// Little star pictures (dots on a 3×3 grid) for the reflections.
const STAR_SHAPES = [[0, 4, 8, 2], [0, 1, 5, 8], [3, 4, 2, 7], [6, 4, 1, 2], [0, 3, 4, 7], [0, 2, 4, 7]];
const mirrorRow = dots => dots.map(d => (2 - Math.floor(d / 3)) * 3 + d % 3).sort((a, b) => a - b); // flip upside down (like water)
const mirrorCol = dots => dots.map(d => Math.floor(d / 3) * 3 + (2 - d % 3)).sort((a, b) => a - b);
const LANES = 3;
// ---- Crystal Caverns and Rainbow Falls data ----
const CRYSTALS = ['🔷', '🔶', '💜', '💚', '❤️'];
const PATTERN_SHAPES = ['ABAB', 'AABB', 'ABCABC', 'AAB', 'ABB'];
// Light-beam rooms: the light comes in from the left on row `from` and must leave on the right on row `to`.
// Mirrors ('/' or '\\') turn when tapped; `start` is how they begin, `fix` one way that works.
const BEAM_ROOMS = [
  { cols: 4, rows: 3, from: 0, to: 2, start: { '1,0': '/', '1,2': '/' }, fix: { '1,0': '\\', '1,2': '\\' } },
  { cols: 4, rows: 3, from: 2, to: 0, start: { '2,2': '\\', '2,0': '\\', '1,1': '/' }, fix: { '2,2': '/', '2,0': '/' } },
  { cols: 4, rows: 3, from: 1, to: 1, start: { '1,1': '/', '1,2': '/', '2,2': '\\', '2,1': '\\' }, fix: { '1,1': '\\', '1,2': '\\', '2,2': '/', '2,1': '/' } },
];
const RAINBOW_COLS = [['red', '🟥', 'red'], ['orange', '🟧', 'orange'], ['yellow', '🟨', 'yellow'], ['green', '🟩', 'green'], ['blue', '🟦', 'blue'], ['purple', '🟪', 'purple']];
const PAINT_MIX = { orange: ['red', 'yellow'], green: ['blue', 'yellow'], purple: ['red', 'blue'] };
const COLOR_THINGS = { red: '🍓', orange: '🍊', yellow: '🍋', green: '🐸', blue: '🐳', purple: '🍇' };
const MIST_PICS = [['🦄', 'a unicorn'], ['🐬', 'a dolphin'], ['🦜', 'a parrot'], ['🐢', 'a turtle'], ['🦋', 'a butterfly'], ['🐙', 'an octopus']];
const QUEST_CLUES = ['🍄', '🌟', '🐞', '🍀', '🌙', '🔔', '🌈', '🪶'];
const questRng = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const qReflect = (v, lo, hi) => { const w = hi - lo, m = ((v - lo) % (2 * w) + 2 * w) % (2 * w); return lo + (m <= w ? m : 2 * w - m); };
function makeQuest(id, seed = 1) {
  const Q = QUESTS[id]; if (!Q) return null;
  const r = questRng(seed * 31 + 7), pool = QUEST_CLUES.slice(), clues = [];
  for (let k = 0; k < Q.stages.length - 1; k++) clues.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  const q = { id, seed, i: 0, path: null, clues, got: [], s: null };
  q.s = makeStage(q); return q;
}
// The stage being played (the fork becomes the chosen path once picked).
function questStage(q) { const st = QUESTS[q.id].stages[q.i]; return st && st.kind === 'fork' && q.path ? st.paths[q.path] : st; }
function makeStage(q) {
  const st = questStage(q), r = questRng(q.seed * 97 + q.i * 13 + (q.path === 'right' ? 5 : 0));
  const spots = (n, x0, x1, y0, y1, gap) => { const out = []; for (let t = 0; out.length < n && t < 500; t++) { const p = { x: x0 + r() * (x1 - x0), y: y0 + r() * (y1 - y0) }; if (out.every(o => Math.hypot(o.x - p.x, (o.y - p.y) * 0.6) > gap)) out.push(p); } return out; };
  switch (st.kind) {
    case 'find': { // 4 mushrooms, 2 of them under leaf piles; 4 decoys
      const cells = []; for (const y of [42, 80]) for (const x of [16, 38.5, 61.5, 84]) cells.push({ x: x + (r() - .5) * 5, y: y + (r() - .5) * 8 });
      for (let k = cells.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [cells[k], cells[j]] = [cells[j], cells[k]]; }
      const ps = cells; // a jittered 4×2 grid: never overlapping, even on a small phone
      return { kind: 'find', need: 4, found: 0, items: ps.map((p, k) => ({ x: p.x, y: p.y, target: k < 4, leaf: k < 2 || k === 4, done: false })) };
    }
    case 'raft': return { kind: 'raft', need: 3, hops: 0, speed: 16, phase: r() * 60, tries: 0 };
    case 'fork': return { kind: 'fork' };
    case 'trail': { // 3 crossings; a leaf pile hides which way the paw prints go
      return { kind: 'trail', at: 0, need: 3, ways: [0, 1, 2].map(() => (r() < 0.5 ? 'left' : 'right')), brushed: false };
    }
    case 'helper': { // Hedgehog lost 3 apples under 6 bushes
      const bushes = [0, 1, 2, 3, 4, 5], has = []; while (has.length < 3) { const k = Math.floor(r() * 6); if (!has.includes(k)) has.push(k); }
      return { kind: 'helper', need: 3, got: 0, bushes: bushes.map(k => ({ apple: has.includes(k), shaken: false })) };
    }
    case 'cave': { // 3 crystals in the dark; shine the lantern to find them
      const ps = spots(3, 14, 86, 22, 82, 24);
      return { kind: 'cave', need: 3, found: 0, gems: ps.map(p => ({ x: p.x, y: p.y, done: false })), lights: [] };
    }
    case 'chest': return { kind: 'chest', entry: [], tries: 0 };
    case 'pattern': { // 3 rows: what comes next?
      const rows = [0, 1, 2].map(() => { const shape = PATTERN_SHAPES[Math.floor(r() * PATTERN_SHAPES.length)], pool = CRYSTALS.slice().sort(() => r() - .5), map = { A: pool[0], B: pool[1], C: pool[2] };
        const seq = []; let k = 0; while (seq.length < 6) seq.push(map[shape[k++ % shape.length]]);
        const answer = seq[5], opts = [answer, ...pool.filter(c => c !== answer).slice(0, 2)].sort(() => r() - .5); return { seq: seq.slice(0, 5), answer, opts }; });
      return { kind: 'pattern', at: 0, need: 3, rows };
    }
    case 'beam': return { kind: 'beam', room: 0, need: BEAM_ROOMS.length, m: Object.assign({}, BEAM_ROOMS[0].start) };
    case 'echo': { const seq = []; for (let k = 0; k < 4; k++) seq.push(Math.floor(r() * 4)); return { kind: 'echo', seq, len: 3, pos: 0, rounds: 0, need: 2 }; }
    case 'sort': { const mk = n => { const a = Array.from({ length: n }, (_, k) => k + 1); for (let k = n - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
      return { kind: 'sort', round: 0, need: 2, sizes: mk(4), next: 1, placed: [], mk5: mk(5) }; }
    case 'door': { const mk = () => { const c = [2, 3, 4, 5].sort(() => r() - .5).slice(0, 3); return { counts: c, want: c[Math.floor(r() * 3)] }; }; return { kind: 'door', at: 0, need: 2, rounds: [mk(), mk()] }; }
    case 'stones': { // five rows across the falls: red, orange, yellow, green, blue
      return { kind: 'stones', at: 0, need: 5, rows: [0, 1, 2, 3, 4].map(k => { const want = RAINBOW_COLS[k][0], others = RAINBOW_COLS.map(c => c[0]).filter(c => c !== want).sort(() => r() - .5).slice(0, 2); return [want, ...others].sort(() => r() - .5); }) };
    }
    case 'bridge': { const gaps = [1, 2, 3].sort(() => r() - .5); return { kind: 'bridge', at: 0, need: 3, gaps, planks: [1, 2, 3, 2, 1].sort(() => r() - .5).map(n => ({ n, used: false })) }; }
    case 'mix': return { kind: 'mix', at: 0, need: 3, wants: Object.keys(PAINT_MIX).sort(() => r() - .5), picks: [] };
    case 'colorhunt': { const ps = []; for (const y of [40, 76]) for (const x of [18, 50, 82]) ps.push({ x: x + (r() - .5) * 8, y: y + (r() - .5) * 8 });
      const cols = RAINBOW_COLS.map(c => c[0]).sort(() => r() - .5); return { kind: 'colorhunt', at: 0, need: 3, asks: cols.slice(0, 3), things: cols.map((c, k) => ({ c, x: ps[k].x, y: ps[k].y, done: false })) }; }
    case 'flutter': { // 3 butterflies drift; each rests on a flower now and then: tap while it rests
      return { kind: 'flutter', need: 3, got: 0, bf: [0, 1, 2].map(k => ({ kind: BFLY_KINDS[k][0], x0: 15 + r() * 70, y0: 30 + r() * 45, vx: (r() < .5 ? -1 : 1) * (9 + r() * 5), vy: (r() < .5 ? -1 : 1) * (6 + r() * 4), off: r() * 4, done: false })) };
    }
    case 'match': { const pick = MATCH_FLOWERS.slice().sort(() => r() - .5).slice(0, 4), cards = pick.concat(pick).sort(() => r() - .5); return { kind: 'match', need: 4, pairs: 0, cards: cards.map(e => ({ e, open: false, done: false })), flip: [] }; }
    case 'flowerbed': { const mk = () => [0, 1, 2].map(() => MATCH_FLOWERS[Math.floor(r() * 4)]); return { kind: 'flowerbed', round: 0, need: 2, want: [mk(), mk()], bed: [null, null, null], pick: null }; }
    case 'shadow': { const ks = BFLY_KINDS.map(b => b[0]).sort(() => r() - .5).slice(0, 3); return { kind: 'shadow', need: 3, done: [], kinds: ks, shadows: ks.slice().sort(() => r() - .5), pick: null }; }
    case 'album': { const ks = BFLY_KINDS.slice(0, 3).map(b => b[0]), loose = []; for (const k of ks) for (let n = 0; n < 2; n++) loose.push(k); loose.sort(() => r() - .5);
      return { kind: 'album', pages: ks, loose: loose.map(k => ({ k, done: false })), need: loose.length, done: 0, pick: null }; }
    case 'fishing': return { kind: 'fishing', need: 3, got: 0, depth: null, cast: false, bite: false, fish: [0, 1, 2].map(d => ({ d, x0: r() * 100, v: (r() < .5 ? -1 : 1) * (12 + r() * 8) })) };
    case 'lily': { const cells = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) cells.push({ x: 14 + x * 24 + (r() - .5) * 6, y: 32 + y * 24 + (r() - .5) * 6 }); cells.sort(() => r() - .5);
      return { kind: 'lily', need: 6, at: 0, pads: cells.slice(0, 9).map((c, k) => Object.assign(c, { n: k < 6 ? k + 1 : null, n2: k >= 6 ? 7 + k - 6 : null })) }; }
    case 'reflect': { const rounds = [0, 1].map(() => { const sh = STAR_SHAPES[Math.floor(r() * STAR_SHAPES.length)].slice().sort((a, b) => a - b), right = mirrorRow(sh);
      const rot = d => d.map(x => (x % 3) * 3 + (2 - Math.floor(x / 3))).sort((a, b) => a - b), wrong = [sh, mirrorCol(sh), mirrorCol(right), rot(sh), rot(right)].filter(o => o.join() !== right.join()).filter((o, i, a) => a.findIndex(z => z.join() === o.join()) === i).slice(0, 2);
      return { sky: sh, opts: [right, ...wrong].sort(() => r() - .5), right }; }); return { kind: 'reflect', at: 0, need: 2, rounds }; }
    case 'boat': { const rocks = []; let t = 2; for (let k = 0; k < 12; k++) { rocks.push({ lane: Math.floor(r() * LANES), at: t, done: false }); t += 1.4 + r() * .8; } return { kind: 'boat', lane: 1, t: 0, passed: 0, need: 8, bumps: 0, rocks }; }
    case 'discover': { const fs = LAKE_FACTS.slice().sort(() => r() - .5).slice(0, 4), ps = [[18, 45], [42, 72], [62, 40], [84, 70]]; return { kind: 'discover', need: 4, seen: 0, things: fs.map((f, k) => ({ e: f[0], fact: f[1], x: ps[k][0] + (r() - .5) * 6, y: ps[k][1] + (r() - .5) * 6, seen: false })) }; }
    case 'mist': { const pic = MIST_PICS[Math.floor(r() * MIST_PICS.length)], opts = [pic, ...MIST_PICS.filter(p => p !== pic).sort(() => r() - .5).slice(0, 2)].sort(() => r() - .5);
      return { kind: 'mist', pic, opts, fog: [true, true, true, true, true, true], cleared: 0 }; }
  }
  return null;
}
// Moving on after a stage: a clue sticker, then the next stage. Returns 'next' or 'done' (the whole trail).
function questAdvance(q) {
  const Q = QUESTS[q.id]; if (q.i < Q.stages.length - 1 && !q.got.includes(q.i)) q.got.push(q.i);
  q.i++; if (q.i >= Q.stages.length) return 'done';
  q.s = makeStage(q); return 'next';
}
function questPickPath(q, side) { const st = QUESTS[q.id].stages[q.i]; if (!st || st.kind !== 'fork' || q.path || !st.paths[side]) return false; q.path = side; q.s = makeStage(q); return true; }
// ---- stage moves; each returns a word the screen can react to ----
function findTap(s, k) {
  const it = s.items[k]; if (!it || it.done) return 'again';
  if (it.leaf) { it.leaf = false; return it.target ? 'peek' : 'leaf'; }
  if (!it.target) { it.done = true; return 'decoy'; }
  it.done = true; s.found++; return s.found >= s.need ? 'clear' : 'found';
}
// The raft drifts back and forth across the stream; Mochi can hop on when it's close (within a generous window).
const raftX = (s, t) => qReflect(s.phase + s.speed * t, 18, 82);
const RAFT_SPOT = 50, RAFT_WINDOW = 11;
function raftJump(s, t) { s.tries++; if (Math.abs(raftX(s, t) - RAFT_SPOT) <= RAFT_WINDOW) { s.hops++; s.speed += 3; return s.hops >= s.need ? 'clear' : 'hop'; } return raftX(s, t) < RAFT_SPOT ? 'early' : 'late'; }
function trailBrush(s) { if (s.brushed) return 'again'; s.brushed = true; return 'brushed'; }
function trailPick(s, side) {
  if (s.at >= s.need) return 'again';
  if (side !== s.ways[s.at]) return 'wrong';
  s.at++; s.brushed = false; return s.at >= s.need ? 'clear' : 'step';
}
function helperShake(s, k) { const b = s.bushes[k]; if (!b || b.shaken) return 'again'; b.shaken = true; if (!b.apple) return 'empty'; s.got++; return s.got >= s.need ? 'clear' : 'apple'; }
const CAVE_LIGHT = 15;
function caveShine(s, x, y) {
  s.lights.push({ x, y }); if (s.lights.length > 12) s.lights.shift();
  const g = s.gems.find(g => !g.done && Math.hypot(g.x - x, (g.y - y) * 0.6) <= CAVE_LIGHT); if (!g) return 'dark';
  g.done = true; s.found++; return s.found >= s.need ? 'clear' : 'gem';
}
// The chest: enter the clue stickers in the order they were collected (shown on the trail map).
function chestEnter(q, sym) { const s = q.s; if (s.entry.length >= q.clues.length) return 'again'; s.entry.push(sym); if (s.entry.length < q.clues.length) return 'more'; s.tries++; if (s.entry.every((v, k) => v === q.clues[k])) return 'clear'; s.entry = []; return 'wrong'; }
function chestBack(q) { q.s.entry.pop(); }

// ---- Crystal Caverns moves ----
function patternPick(s, sym) { const row = s.rows[s.at]; if (!row) return 'again'; if (sym !== row.answer) return 'wrong'; s.at++; return s.at >= s.need ? 'clear' : 'right'; }
// Follows the light from the left wall. Returns the cells it passes and where it leaves ({ side, row/col }).
const BEAM_TURN = { '/': { e: 'n', n: 'e', w: 's', s: 'w' }, '\\': { e: 's', s: 'e', w: 'n', n: 'w' } };
const BEAM_STEP = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] };
function beamTrace(s) {
  const R = BEAM_ROOMS[s.room]; let x = 0, y = R.from, dir = 'e'; const path = [];
  for (let guard = 0; guard < 40; guard++) {
    if (x < 0) return { path, side: 'w', at: y }; if (x >= R.cols) return { path, side: 'e', at: y }; if (y < 0) return { path, side: 'n', at: x }; if (y >= R.rows) return { path, side: 's', at: x };
    path.push(x + ',' + y); const m = s.m[x + ',' + y]; if (m) dir = BEAM_TURN[m][dir];
    x += BEAM_STEP[dir][0]; y += BEAM_STEP[dir][1];
  }
  return { path, side: null };
}
const beamLit = s => { const t = beamTrace(s); return t.side === 'e' && t.at === BEAM_ROOMS[s.room].to; };
function beamTap(s, key) { if (!s.m[key]) return 'again'; s.m[key] = s.m[key] === '/' ? '\\' : '/'; return beamLit(s) ? 'lit' : 'turn'; }
// After a lit room, the next one (or 'clear').
function beamNext(s) { s.room++; if (s.room >= s.need) return 'clear'; s.m = Object.assign({}, BEAM_ROOMS[s.room].start); return 'next'; }
function echoTap(s, k) { if (k !== s.seq[s.pos]) { s.pos = 0; return 'oops'; } s.pos++; if (s.pos < s.len) return 'ok'; s.rounds++; s.pos = 0; s.len++; return s.rounds >= s.need ? 'clear' : 'round'; }
function sortTap(s, k) { const v = s.sizes[k]; if (!v || s.placed.includes(k)) return 'again'; if (v !== s.next) return 'wrong'; s.placed.push(k); s.next++;
  if (s.next <= s.sizes.length) return 'right'; s.round++; if (s.round >= s.need) return 'clear'; s.sizes = s.mk5; s.next = 1; s.placed = []; return 'round'; }
function doorPick(s, k) { const r = s.rounds[s.at]; if (!r) return 'again'; if (r.counts[k] !== r.want) return 'wrong'; s.at++; return s.at >= s.need ? 'clear' : 'right'; }
// ---- Rainbow Falls moves ----
function stonePick(s, k) { const row = s.rows[s.at]; if (!row) return 'again'; if (row[k] !== RAINBOW_COLS[s.at][0]) return 'wrong'; s.at++; return s.at >= s.need ? 'clear' : 'right'; }
function bridgePick(s, k) { const p = s.planks[k]; if (!p || p.used || s.at >= s.need) return 'again'; if (p.n !== s.gaps[s.at]) return p.n < s.gaps[s.at] ? 'short' : 'long'; p.used = true; s.at++; return s.at >= s.need ? 'clear' : 'right'; }
function mixPick(s, color) {
  if (s.at >= s.need || !['red', 'yellow', 'blue'].includes(color)) return 'again';
  if (s.picks.includes(color)) { s.picks = s.picks.filter(c => c !== color); return 'undo'; }
  s.picks.push(color); if (s.picks.length < 2) return 'more';
  const want = PAINT_MIX[s.wants[s.at]], ok = want.every(c => s.picks.includes(c)); const made = Object.keys(PAINT_MIX).find(k => PAINT_MIX[k].every(c => s.picks.includes(c)));
  s.picks = []; if (!ok) { s.made = made; return 'wrong'; } s.made = s.wants[s.at]; s.at++; return s.at >= s.need ? 'clear' : 'right';
}
function huntPick(s, k) { const t = s.things[k]; if (!t || t.done) return 'again'; if (t.c !== s.asks[s.at]) return 'wrong'; t.done = true; s.at++; return s.at >= s.need ? 'clear' : 'right'; }
function mistWipe(s, k) { if (!s.fog[k]) return 'again'; s.fog[k] = false; s.cleared++; return 'wiped'; }
function mistGuess(s, i) { const o = s.opts[i]; if (!o) return 'again'; return o === s.pic ? 'clear' : 'wrong'; }

// ---- Butterfly Meadow moves ----
const FLUTTER_CYCLE = 4, FLUTTER_REST = 1.6; // seconds flying, then resting on a flower
function flutterPos(b, t) { const c = (t + b.off) % (FLUTTER_CYCLE + FLUTTER_REST), tf = Math.floor((t + b.off) / (FLUTTER_CYCLE + FLUTTER_REST)) * FLUTTER_CYCLE + Math.min(c, FLUTTER_CYCLE);
  return { x: qReflect(b.x0 + b.vx * tf, 10, 90), y: qReflect(b.y0 + b.vy * tf, 26, 84), resting: c >= FLUTTER_CYCLE }; }
function flutterTap(s, k, t) { const b = s.bf[k]; if (!b || b.done) return 'again'; if (!flutterPos(b, t).resting) return 'flying'; b.done = true; s.got++; return s.got >= s.need ? 'clear' : 'caught'; }
function matchFlip(s, k) { const c = s.cards[k]; if (!c || c.done || c.open || s.flip.length >= 2) return 'again'; c.open = true; s.flip.push(k); if (s.flip.length < 2) return 'one';
  const [a, b] = s.flip.map(i => s.cards[i]); if (a.e === b.e) { a.done = b.done = true; s.flip = []; s.pairs++; return s.pairs >= s.need ? 'clear' : 'pair'; } return 'miss'; }
function matchHide(s) { for (const i of s.flip) s.cards[i].open = false; s.flip = []; }
function bedPlant(s, slot, flower) { if (s.round >= s.need || s.bed[slot] === undefined) return 'again'; s.bed[slot] = flower; if (s.bed.some(x => !x)) return 'planted';
  if (s.bed.every((x, i) => x === s.want[s.round][i])) { s.round++; s.bed = [null, null, null]; return s.round >= s.need ? 'clear' : 'right'; } return 'wrong'; }
function shadowMatch(s, kind, shadowKind) { if (s.done.includes(kind)) return 'again'; if (kind !== shadowKind) return 'wrong'; s.done.push(kind); return s.done.length >= s.need ? 'clear' : 'right'; }
function albumPut(s, i, page) { const b = s.loose[i]; if (!b || b.done) return 'again'; if (b.k !== page) return 'wrong'; b.done = true; s.done++; return s.done >= s.need ? 'clear' : 'right'; }
// ---- Moonlight Lake moves ----
const FISH_X = 50, FISH_WINDOW = 9;
const fishX = (f, t) => qReflect(f.x0 + f.v * t, 6, 94);
function fishCast(s, depth) { if (s.got >= s.need) return 'again'; s.depth = depth; s.cast = true; return 'cast'; }
// A fish at the hook's depth swimming past the hook: a nibble (the bobber dips). Reel then.
const fishNibble = (s, t) => s.cast && s.fish.some(f => f.d === s.depth && Math.abs(fishX(f, t) - FISH_X) <= FISH_WINDOW);
function fishReel(s, t) { if (!s.cast) return 'again'; if (!fishNibble(s, t)) return 'empty'; /* too early: keep waiting */ s.got++; s.cast = false; const f = s.fish.find(f => f.d === s.depth); f.x0 = (f.x0 + 50) % 100; return s.got >= s.need ? 'clear' : 'fish'; }
function lilyHop(s, k) { const p = s.pads[k]; if (!p || s.at >= s.need) return 'again'; if (p.n !== s.at + 1) return 'wrong'; s.at++; return s.at >= s.need ? 'clear' : 'hop'; }
function reflectPick(s, i) { const r = s.rounds[s.at]; if (!r || !r.opts[i]) return 'again'; if (r.opts[i].join() !== r.right.join()) return 'wrong'; s.at++; return s.at >= s.need ? 'clear' : 'right'; }
// The paper boat: rocks float down three lanes; switching lanes dodges them. A bump just wobbles (no losing).
const BOAT_REACH = 0.35;
function boatStep(s, dt) { s.t += dt; const ev = []; for (const rk of s.rocks) { if (rk.done || s.t < rk.at) continue; rk.done = true; if (rk.lane === s.lane) { s.bumps++; ev.push('bump'); } else { s.passed++; ev.push(s.passed >= s.need ? 'clear' : 'pass'); } }
  if (s.rocks.every(rk => rk.done) && s.passed < s.need) { let t = s.t + 1.5; for (const rk of s.rocks) { rk.at = t; rk.done = false; t += 1.6; } } return ev; }
const boatSteer = (s, lane) => { s.lane = Math.max(0, Math.min(LANES - 1, lane)); };
function discoverTap(s, k) { const th = s.things[k]; if (!th || th.seen) return 'again'; th.seen = true; s.seen++; return s.seen >= s.need ? 'clear' : 'fact'; }
