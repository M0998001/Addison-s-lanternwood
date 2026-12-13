// ADV-01: Mushroom Forest is five different stages; both paths play differently; it can always be finished.
const test = require('node:test'), assert = require('node:assert');
const L = require('./load.js').load();

// Plays a whole trail like a careful child; side picks the path at the fork.
function playThrough(seed, side) {
  const q = L.makeQuest('mushroom', seed), kinds = [];
  for (let guard = 0; guard < 20; guard++) {
    const st = L.questStage(q); kinds.push(st.kind); const s = q.s;
    if (st.kind === 'fork') { assert.ok(L.questPickPath(q, side)); kinds.pop(); continue; }
    if (st.kind === 'find') { let r; for (let k = 0; k < s.items.length; k++) { if (!s.items[k].target) continue; while ((r = L.findTap(s, k)) === 'peek'); } assert.strictEqual(s.found, 4); }
    if (st.kind === 'raft') { let t = 0, r; while (s.hops < s.need && t < 120) { if (Math.abs(L.raftX(s, t) - L.RAFT_SPOT) < 3) { r = L.raftJump(s, t); t += 1; } t += 0.02; } assert.strictEqual(s.hops, 3, 'raft ' + seed); }
    if (st.kind === 'trail') { for (let k = 0; k < 3; k++) { L.trailBrush(s); assert.strictEqual(L.trailPick(s, s.ways[s.at] === 'left' ? 'right' : 'left'), 'wrong'); L.trailPick(s, s.ways[s.at]); } }
    if (st.kind === 'helper') { s.bushes.forEach((b, k) => L.helperShake(s, k)); assert.strictEqual(s.got, 3); }
    if (st.kind === 'cave') { for (const g of s.gems) assert.ok(['gem', 'clear'].includes(L.caveShine(s, g.x + 3, g.y - 2))); }
    if (st.kind === 'chest') { assert.strictEqual(q.clues.length, 4); for (const c of q.clues) L.chestEnter(q, c); }
    if (L.questAdvance(q) === 'done') break;
  }
  return { q, kinds };
}

test('five stages, every one a different game; the two paths differ', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const a = playThrough(seed, 'left'), b = playThrough(seed, 'right');
    assert.strictEqual(a.kinds.join(), 'find,raft,trail,cave,chest'); assert.strictEqual(b.kinds.join(), 'find,raft,helper,cave,chest');
    assert.strictEqual(a.q.i, 5); assert.strictEqual(a.q.got.length, 4);
  }
});

test('clues are four different stickers; the chest needs them in order and forgives mistakes', () => {
  const q = L.makeQuest('mushroom', 3); assert.strictEqual(new Set(q.clues).size, 4);
  q.i = 4; q.s = { kind: 'chest', entry: [], tries: 0 };
  const wrong = q.clues.slice().reverse(); for (let k = 0; k < 3; k++) assert.strictEqual(L.chestEnter(q, wrong[k]), 'more');
  assert.strictEqual(L.chestEnter(q, wrong[3]), 'wrong'); assert.strictEqual(q.s.entry.length, 0, 'start again, nothing lost');
  L.chestEnter(q, q.clues[0]); L.chestEnter(q, 'x'); L.chestBack(q); assert.strictEqual(q.s.entry.length, 1);
  for (const c of q.clues.slice(1)) L.chestEnter(q, c); assert.strictEqual(q.s.entry.length, 4);
});

test('mushrooms under leaves peek out first; decoys are only "not that one"', () => {
  const q = L.makeQuest('mushroom', 9), s = q.s; assert.strictEqual(s.items.filter(i => i.target).length, 4); for (let sd = 1; sd < 300; sd++) assert.strictEqual(L.makeQuest('mushroom', sd).s.items.length, 8, 'always 8 spots');
  const hidden = s.items.findIndex(i => i.target && i.leaf); assert.strictEqual(L.findTap(s, hidden), 'peek'); assert.strictEqual(L.findTap(s, hidden), 'found');
  const decoy = s.items.findIndex(i => !i.target && !i.leaf); assert.strictEqual(L.findTap(s, decoy), 'decoy'); assert.strictEqual(s.found, 1);
  for (const a of s.items) for (const b of s.items) if (a !== b) assert.ok(Math.hypot(a.x - b.x, (a.y - b.y) * .6) > 16, 'spread out');
});

test('the raft: a hop only when it is close; early and late are told apart; it speeds up a little', () => {
  const s = L.makeQuest('mushroom', 2); s.i = 1; const r = { kind: 'raft', need: 3, hops: 0, speed: 16, phase: 18, tries: 0 };
  assert.strictEqual(L.raftJump(r, 0), 'early'); r.phase = 82; assert.strictEqual(L.raftJump(r, 0), 'late');
  r.phase = 50; assert.strictEqual(L.raftJump(r, 0), 'hop'); assert.strictEqual(r.speed, 19);
  for (let t = 0; t < 30; t += 0.1) { const x = L.raftX(r, t); assert.ok(x >= 18 && x <= 82); }
});

test('the cave stays dark until the light comes near', () => {
  const s = L.makeQuest('mushroom', 5); const cave = { kind: 'cave', need: 3, found: 0, gems: [{ x: 20, y: 30, done: false }, { x: 50, y: 60, done: false }, { x: 80, y: 30, done: false }], lights: [] };
  assert.strictEqual(L.caveShine(cave, 50, 30), 'dark'); assert.strictEqual(L.caveShine(cave, 22, 32), 'gem'); assert.strictEqual(L.caveShine(cave, 22, 32), 'dark');
  for (let k = 0; k < 20; k++) L.caveShine(cave, 1, 1); assert.ok(cave.lights.length <= 12);
});

test('picking a path happens once; unknown quests are null', () => {
  const q = L.makeQuest('mushroom', 1); assert.ok(!L.questPickPath(q, 'left'), 'not at the fork yet');
  q.i = 2; assert.ok(L.questPickPath(q, 'right')); assert.ok(!L.questPickPath(q, 'left')); assert.strictEqual(L.questStage(q).kind, 'helper');
  assert.strictEqual(L.makeQuest('nope'), null);
});
