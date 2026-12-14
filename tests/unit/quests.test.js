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

// ---------- Crystal Caverns and Rainbow Falls ----------
// Solves whatever stage is up, the way a careful child would (with one mistake where the stage allows it).
function solveStage(q) {
  const s = q.s, k = L.questStage(q).kind;
  if (k === 'find') { for (let i = 0; i < s.items.length; i++) if (s.items[i].target) while (L.findTap(s, i) === 'peek'); }
  else if (k === 'raft') { let t = 0; while (s.hops < s.need) { if (Math.abs(L.raftX(s, t) - L.RAFT_SPOT) < 3) { L.raftJump(s, t); t += 1; } t += .02; } }
  else if (k === 'trail') { while (s.at < s.need) { L.trailBrush(s); L.trailPick(s, s.ways[s.at]); } }
  else if (k === 'helper') s.bushes.forEach((_, i) => L.helperShake(s, i));
  else if (k === 'cave') s.gems.forEach(g => L.caveShine(s, g.x, g.y));
  else if (k === 'pattern') { while (s.at < s.need) { const row = s.rows[s.at]; assert.strictEqual(L.patternPick(s, row.opts.find(o => o !== row.answer)), 'wrong'); L.patternPick(s, row.answer); } }
  else if (k === 'beam') { for (;;) { const room = L.BEAM_ROOMS[s.room]; for (const [key, v] of Object.entries(room.fix)) if (s.m[key] !== v) L.beamTap(s, key); assert.ok(L.beamLit(s), 'room ' + s.room); if (L.beamNext(s) === 'clear') break; } }
  else if (k === 'echo') { assert.strictEqual(L.echoTap(s, (s.seq[0] + 1) % 4), 'oops'); while (s.rounds < s.need) { const n = s.len; for (let i = 0; i < n; i++) L.echoTap(s, s.seq[i]); } }
  else if (k === 'sort') { while (s.round < s.need) { const i = s.sizes.indexOf(s.next); L.sortTap(s, i); } }
  else if (k === 'door') { while (s.at < s.need) { const r = s.rounds[s.at]; L.doorPick(s, r.counts.indexOf(r.want)); } }
  else if (k === 'stones') { while (s.at < s.need) L.stonePick(s, s.rows[s.at].indexOf(L.RAINBOW_COLS[s.at][0])); }
  else if (k === 'bridge') { while (s.at < s.need) L.bridgePick(s, s.planks.findIndex(p => !p.used && p.n === s.gaps[s.at])); }
  else if (k === 'mix') { while (s.at < s.need) for (const c of L.PAINT_MIX[s.wants[s.at]]) L.mixPick(s, c); }
  else if (k === 'colorhunt') { while (s.at < s.need) L.huntPick(s, s.things.findIndex(t => t.c === s.asks[s.at])); }
  else if (k === 'flutter') { assert.ok(s.bf.length === 3); let t = 0; while (s.got < s.need && t < 60) { s.bf.forEach((b, i) => { if (!b.done && L.flutterPos(b, t).resting) L.flutterTap(s, i, t); }); t += .1; } assert.strictEqual(s.got, 3); }
  else if (k === 'match') { const byE = {}; s.cards.forEach((c, i) => (byE[c.e] = byE[c.e] || []).push(i)); for (const [a2, b2] of Object.values(byE)) { L.matchFlip(s, a2); L.matchFlip(s, b2); } }
  else if (k === 'flowerbed') { while (s.round < s.need) s.want[s.round].slice().forEach((f, i) => L.bedPlant(s, i, f)); }
  else if (k === 'shadow') { for (const kk of s.kinds) L.shadowMatch(s, kk, kk); }
  else if (k === 'album') { s.loose.forEach((b, i) => L.albumPut(s, i, b.k)); }
  else if (k === 'fishing') { for (let d = 0; d < 3 && s.got < s.need; d++) { L.fishCast(s, d); let t = 0; while (!L.fishNibble(s, t) && t < 30) t += .05; assert.ok(t < 30, 'a fish comes by'); L.fishReel(s, t); } }
  else if (k === 'lily') { for (let n = 1; n <= 6; n++) L.lilyHop(s, s.pads.findIndex(p => p.n === n)); }
  else if (k === 'reflect') { while (s.at < s.need) { const r = s.rounds[s.at]; L.reflectPick(s, r.opts.findIndex(o => o.join() === r.right.join())); } }
  else if (k === 'boat') { let t = 0; while (s.passed < s.need && t < 120) { const next = s.rocks.filter(r => !r.done).sort((a2, b2) => a2.at - b2.at)[0]; if (next && next.lane === s.lane) L.boatSteer(s, (s.lane + 1) % 3); L.boatStep(s, .05); t += .05; } assert.strictEqual(s.bumps, 0); }
  else if (k === 'discover') { s.things.forEach((_, i) => L.discoverTap(s, i)); }
  else if (k === 'mist') { L.mistWipe(s, 0); L.mistWipe(s, 3); assert.strictEqual(L.mistGuess(s, s.opts.indexOf(s.pic)), 'clear'); return; }
  else if (k === 'chest') { for (const c of q.clues) L.chestEnter(q, c); return; }
}
function trail(id, seed, side) { const q = L.makeQuest(id, seed), kinds = []; for (let g = 0; g < 20; g++) { const st = L.questStage(q); if (st.kind === 'fork') { L.questPickPath(q, side); continue; } kinds.push(st.kind); solveStage(q); if (L.questAdvance(q) === 'done') break; } return { q, kinds: kinds.join() }; }

test('Crystal Caverns and Rainbow Falls: five stops each, all new games, both paths finishable', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    assert.strictEqual(trail('caverns', seed, 'left').kinds, 'pattern,beam,echo,door,chest'); assert.strictEqual(trail('caverns', seed, 'right').kinds, 'pattern,beam,sort,door,chest');
    assert.strictEqual(trail('falls', seed, 'left').kinds, 'stones,bridge,mix,mist,chest'); assert.strictEqual(trail('falls', seed, 'right').kinds, 'stones,bridge,colorhunt,mist,chest');
  }
  for (const id of Object.keys(L.QUESTS)) for (const st of L.QUESTS[id].stages) for (const k of st.paths ? Object.values(st.paths).map(p => p.kind) : [st.kind]) if (k !== 'chest' && k !== 'fork') { assert.ok(!seen.has(k), `${k} used twice`); seen.add(k); }
});

test('every beam room starts dark, and the light never loops forever', () => {
  L.BEAM_ROOMS.forEach((room, i) => { const s = { room: i, m: Object.assign({}, room.start) }; assert.ok(!L.beamLit(s), 'room ' + i + ' starts dark'); assert.ok(L.beamTrace(s).side, 'leaves the room');
    for (const [k, v] of Object.entries(room.fix)) s.m[k] = v; assert.ok(L.beamLit(s), 'room ' + i + ' fix'); });
  const s = { room: 0, m: Object.assign({}, L.BEAM_ROOMS[0].start) }; assert.strictEqual(L.beamTap(s, '3,1'), 'again', 'only mirrors turn');
});

test('pattern rows have one right answer among three; door counts differ', () => {
  for (let seed = 1; seed <= 60; seed++) { const q = L.makeQuest('caverns', seed); for (const r of q.s.rows) { assert.strictEqual(r.seq.length, 5); assert.strictEqual(new Set(r.opts).size, 3); assert.ok(r.opts.includes(r.answer)); }
    q.i = 3; q.s = null; const d = (() => { const qq = L.makeQuest('caverns', seed); qq.i = 3; L.questAdvance(Object.assign(qq, { i: 2, path: 'left' })); return qq.s; })(); for (const r of d.rounds) { assert.strictEqual(new Set(r.counts).size, 3); assert.ok(r.counts.includes(r.want)); } }
});

test('mixing: two pots make the color; a wrong pair names what it made', () => {
  const s = { kind: 'mix', at: 0, need: 3, wants: ['orange', 'green', 'purple'], picks: [] };
  assert.strictEqual(L.mixPick(s, 'red'), 'more'); assert.strictEqual(L.mixPick(s, 'red'), 'undo'); L.mixPick(s, 'blue'); assert.strictEqual(L.mixPick(s, 'red'), 'wrong'); assert.strictEqual(s.made, 'purple');
  L.mixPick(s, 'yellow'); assert.strictEqual(L.mixPick(s, 'red'), 'right'); assert.strictEqual(s.at, 1);
});

test('bridge planks: too short and too long are told apart; a used plank stays used', () => {
  const s = { kind: 'bridge', at: 0, need: 3, gaps: [2, 3, 1], planks: [1, 2, 3, 2, 1].map(n => ({ n, used: false })) };
  assert.strictEqual(L.bridgePick(s, 0), 'short'); assert.strictEqual(L.bridgePick(s, 2), 'long'); assert.strictEqual(L.bridgePick(s, 1), 'right'); assert.strictEqual(L.bridgePick(s, 1), 'again');
});

test('Butterfly Meadow and Moonlight Lake: five stops each, new games, both paths finishable', () => {
  for (let seed = 1; seed <= 30; seed++) {
    assert.strictEqual(trail('meadow', seed, 'left').kinds, 'flutter,match,flowerbed,album,chest'); assert.strictEqual(trail('meadow', seed, 'right').kinds, 'flutter,match,shadow,album,chest');
    assert.strictEqual(trail('lake', seed, 'left').kinds, 'fishing,lily,reflect,discover,chest'); assert.strictEqual(trail('lake', seed, 'right').kinds, 'fishing,lily,boat,discover,chest');
  }
});
test('butterflies can only be caught resting; fish only when one swims by; early reeling keeps waiting', () => {
  const q = L.makeQuest('meadow', 4), s = q.s, b = s.bf[0]; let t = 0; while (L.flutterPos(b, t).resting) t += .05; assert.strictEqual(L.flutterTap(s, 0, t), 'flying');
  const f = { kind: 'fishing', need: 3, got: 0, depth: null, cast: false, fish: [{ d: 0, x0: 10, v: 10 }, { d: 1, x0: 90, v: -10 }, { d: 2, x0: 50, v: 10 }] };
  assert.strictEqual(L.fishReel(f, 0), 'again'); L.fishCast(f, 0); assert.strictEqual(L.fishReel(f, 0), 'empty'); assert.ok(f.cast); assert.strictEqual(L.fishReel(f, 4), 'fish');
});
test('reflections: one right answer among different pictures; facts are short', () => {
  for (let seed = 1; seed < 60; seed++) { const q = L.makeQuest('lake', seed); q.i = 2; q.path = 'left'; const st = (L.questAdvance(Object.assign(q, { i: 1 })), q.s); for (const r of st.rounds) { assert.ok(r.opts.length >= 2); assert.strictEqual(new Set(r.opts.map(o => o.join())).size, r.opts.length); assert.strictEqual(r.opts.filter(o => o.join() === r.right.join()).length, 1); } }
  for (const [, fact] of L.LAKE_FACTS) assert.ok(fact.split(' ').length <= 12, fact);
});
test('lily pads: hop in number order; wrong pads are refused; boat bumps never end the ride', () => {
  const q = L.makeQuest('lake', 3); q.i = 1; L.questAdvance(Object.assign(q, { i: 0 })); const s = q.s;
  assert.strictEqual(L.lilyHop(s, s.pads.findIndex(p => p.n === 2)), 'wrong'); assert.strictEqual(L.lilyHop(s, s.pads.findIndex(p => p.n === 1)), 'hop');
  const b = { kind: 'boat', lane: 1, t: 0, passed: 0, need: 8, bumps: 0, rocks: [{ lane: 1, at: .1, done: false }] };
  for (let k = 0; k < 400; k++) L.boatStep(b, .05); assert.ok(b.bumps >= 1 && b.passed === 0 && b.rocks.some(r => !r.done), 'more rocks keep coming');
});
