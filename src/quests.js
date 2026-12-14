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
};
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
