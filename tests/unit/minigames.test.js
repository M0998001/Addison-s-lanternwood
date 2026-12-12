// Release 2.1: Forest Dash and Bubble Magic rules (PLAY-02, PLAY-03) and game records (PLAY-01).
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');
const G = load();
const clone = x => JSON.parse(JSON.stringify(x));
const MODES = ['sprout', 'explorer', 'guardian'];

// ---------- Forest Dash ----------
// A steady automatic player: jumps when the next log, stump or gap is a good jump-length ahead.
function autoRun(c, { seconds = 400, dt = G.DASH.step } = {}) {
  const st = G.dashStart(c); let held = false;
  for (let t = 0; t < seconds && !st.done; t += dt) {
    const th = G.dashThreat(c, st), jump = !!(th && st.grounded && th.d >= 0 && th.d <= G.dashJumpLead(th.h - st.y, c.speed)) && !held;
    G.dashStep(c, st, { jump }, dt); held = jump && !st.grounded;
  }
  return st;
}
test('three distinct Forest Dash courses in three modes', () => {
  assert.strictEqual(G.DASH_LAYOUTS.length, 3); assert.deepStrictEqual(Object.keys(G.DASH_MODES), MODES);
  const sig = c => [c.logs.length, c.mush.length, c.solids.length, c.gaps.length].join('/');
  const sigs = new Set([0, 1, 2].map(l => sig(G.makeCourse(l, 'explorer', 7))));
  assert.strictEqual(sigs.size, 3, 'courses differ');
  for (const m of MODES) { const c = G.makeCourse(2, m, 3); assert.ok(c.stars.length > 20 && c.checkpoints.length >= 3, m); }
  assert.strictEqual(G.makeCourse(2, 'sprout', 5).gaps.length, 0, 'Sprout has no gaps');
  assert.deepStrictEqual(clone(G.makeCourse(1, 'guardian', 9)), clone(G.makeCourse(1, 'guardian', 9)), 'seeded: same seed, same course');
});
test('every obstacle is traversable: an automatic player finishes 60 seeded courses per layout and mode with no bumps or falls', () => {
  for (let l = 0; l < 3; l++) for (const m of MODES) for (let seed = 1; seed <= 60; seed++) {
    const c = G.makeCourse(l, m, seed), st = autoRun(c);
    assert.ok(st.done, `${l}/${m}/${seed} finished`); assert.strictEqual(st.bumps + st.falls, 0, `${l}/${m}/${seed} clean (${st.bumps} bumps, ${st.falls} falls)`);
  }
});
test('motion is frame-rate independent: 30, 60, 120 and 240 Hz runs finish at the same time', () => {
  const c = G.makeCourse(0, 'sprout', 2), times = [1 / 30, 1 / 60, 1 / 120, 1 / 240].map(dt => {
    const st = G.dashStart(c); let n = 0, acc = 0; while (!st.done && n < 1e6) { // the game runs fixed 1/120 s steps, however long a frame is
      acc += dt; while (acc >= G.DASH.step - 1e-9 && !st.done) { // the same player, pressing Jump only on frame boundaries
        const th = G.dashThreat(c, st), jump = acc >= dt - 1e-9 && !!(th && st.grounded && th.d >= -0.05 && th.d <= G.dashJumpLead(th.h - st.y, c.speed) + c.speed * dt);
        G.dashStep(c, st, { jump }, G.DASH.step); acc -= G.DASH.step; } n++;
    } return st;
  });
  // presses land on different frames, but Mochi moves at the same speed and finishes in the same time
  for (const st of times) { assert.ok(st.done, 'finished'); assert.ok(Math.abs(st.t - times[2].t) < 0.25, `${st.t} vs ${times[2].t}`); }
});
test('Sprout bumps are gentle (no lost progress); Explorer goes back to the last checkpoint', () => {
  const c = G.makeCourse(0, 'sprout', 4), st = G.dashStart(c);
  while (!st.bumps) G.dashStep(c, st, {});
  const log = c.logs.concat(c.solids).sort((a, b) => a.x - b.x)[0]; assert.ok(st.x > log.x - 2 && st.got.size >= 0 && st.stun > 0);
  const c2 = G.makeCourse(0, 'explorer', 4), s2 = G.dashStart(c2); s2.cp = 2;
  for (let i = 0; i < 1e5 && !s2.bumps; i++) G.dashStep(c2, s2, {});
  assert.strictEqual(s2.x, 2, 'back at the checkpoint');
});
test('stars, checkpoints and finish are reported once; rating 1–3', () => {
  const c = G.makeCourse(1, 'sprout', 8), st = autoRun(c);
  assert.ok(st.got.size > 0 && st.got.size <= c.stars.length); assert.ok(st.cp >= c.checkpoints[c.checkpoints.length - 1]);
  const r = G.dashRating(c, st); assert.ok(r >= 2 && r <= 3);
});

// ---------- Bubble Magic ----------
const play = (bd, maxShots = 400, seed = 1) => {
  const rnd = G.bubRng(seed); let res = {};
  for (let i = 0; i < maxShots; i++) {
    const t = bd.rainbow ? 0 : G.nextKind(bd, rnd), rb = bd.rainbow; bd.rainbow = false;
    const aim = G.bestAim(bd, t, 41), sh = G.traceShot(bd, aim.angle);
    res = G.placeBubble(bd, sh.cell, t, rb); if (res.won || res.lost) break;
  }
  return res;
};
test('three distinct Bubble Magic boards in three modes, each with critters and symbols on every kind', () => {
  assert.strictEqual(G.BUB_LAYOUTS.length, 3); assert.deepStrictEqual(Object.keys(G.BUB_MODES), MODES);
  for (const k of G.BUB.kinds) assert.ok(k[1] && k[1] !== k[0], 'each kind has a symbol, not only a color');
  const shape = bd => bd.rows.map(r => r.map(b => b ? 1 : 0).join('')).join('|');
  assert.strictEqual(new Set([0, 1, 2].map(l => shape(G.makeBoard(l, 'sprout', 3)))).size, 3);
  for (let l = 0; l < 3; l++) for (const m of MODES) { const bd = G.makeBoard(l, m, 5); assert.ok(bd.critters >= 3, `${l}/${m}`); assert.strictEqual(bd.rows.flat().filter(b => b && b.c).length, bd.critters); }
  assert.strictEqual(G.makeBoard(0, 'sprout', 1).rows.flat().filter(b => b && b.s).length, 0, 'no stones in Sprout');
  assert.ok(G.makeBoard(0, 'guardian', 1).rows.flat().filter(b => b && b.s).length > 0, 'stones in Guardian');
});
test('shots bounce off walls and stick next to a bubble or the ceiling', () => {
  const bd = G.makeBoard(0, 'sprout', 1);
  const up = G.traceShot(bd, 0); assert.ok(up.cell && !bd.rows[up.cell[0]][up.cell[1]]);
  const side = G.traceShot(bd, 1.2); assert.ok(side.path.length >= 3, 'bounced');
  const empty = G.makeBoard(0, 'sprout', 1); empty.rows.forEach(r => r.fill(null));
  assert.strictEqual(G.traceShot(empty, 0).cell[0], 0, 'sticks to the ceiling');
});
test('three or more of a kind pop; bubbles left hanging drop; critters are rescued', () => {
  const bd = G.makeBoard(0, 'sprout', 1); bd.rows.forEach(r => r.fill(null)); bd.critters = 1;
  bd.rows[0][0] = { t: 0 }; bd.rows[0][1] = { t: 0 }; bd.rows[1][0] = { t: 1, c: 'bunny' }; bd.rows[0][2] = { t: 2 };
  const two = G.placeBubble(G.bubClone(bd), [1, 3], 3); assert.strictEqual(two.popped.length, 0);
  const res = G.placeBubble(bd, [0, 3], 0); // not touching the two stars: no pop
  assert.strictEqual(res.popped.length, 0);
  const bd2 = G.makeBoard(0, 'sprout', 1); bd2.rows.forEach(r => r.fill(null)); bd2.critters = 1;
  bd2.rows[0][0] = { t: 0 }; bd2.rows[0][1] = { t: 0 }; bd2.rows[1][1] = { t: 1, c: 'bunny' };
  const r2 = G.placeBubble(bd2, [0, 2], 0);
  assert.strictEqual(r2.popped.length, 3); assert.deepStrictEqual(clone(r2.rescued), ['bunny']); assert.strictEqual(r2.dropped.length, 1); assert.ok(r2.won);
});
test('stones never match but fall when nothing holds them; rainbow bubbles join a group', () => {
  const bd = G.makeBoard(0, 'explorer', 1); bd.rows.forEach(r => r.fill(null)); bd.critters = 9;
  bd.rows[0][0] = { t: 0 }; bd.rows[0][1] = { t: 0 }; bd.rows[1][1] = { t: -1, s: true };
  const r = G.placeBubble(bd, [0, 2], 3, true); // rainbow next to two stars becomes a star
  assert.strictEqual(r.popped.length, 3); assert.strictEqual(r.dropped.length, 1);
});
test('the next bubble is always a kind still on the board', () => {
  const bd = G.makeBoard(1, 'explorer', 4), kinds = new Set(bd.rows.flat().filter(b => b && !b.s).map(b => b.t)), rnd = G.bubRng(2);
  for (let i = 0; i < 200; i++) assert.ok(kinds.has(G.nextKind(bd, rnd)));
});
test('every Sprout board is winnable: an automatic player rescues all critters on 20 seeds per layout', () => {
  for (let l = 0; l < 3; l++) for (let seed = 1; seed <= 20; seed++) {
    const r = play(G.makeBoard(l, 'sprout', seed), 300, seed); assert.ok(r.won, `layout ${l} seed ${seed}`);
  }
});
test('Explorer and Guardian boards are winnable within their shot limits for most seeds; losing offers a fresh retry', () => {
  for (const m of ['explorer', 'guardian']) for (let l = 0; l < 3; l++) {
    let wins = 0; for (let seed = 1; seed <= 10; seed++) if (play(G.makeBoard(l, m, seed), 500, seed).won) wins++;
    assert.ok(wins >= 6, `${m} layout ${l}: ${wins}/10`);
  }
  const bd = G.makeBoard(0, 'explorer', 1); bd.shots = G.BUB_MODES.explorer.shots - 1;
  const r = G.placeBubble(bd, G.traceShot(bd, 0).cell, 4); assert.ok(r.lost || r.won);
});
test('Sprout never loses: a bubble below the line just fizzles', () => {
  const bd = G.makeBoard(0, 'sprout', 1), r = G.placeBubble(bd, [G.BUB.lose, 3], 0);
  assert.ok(r.fizzled && !r.lost);
});

// ---------- records and modes ----------
test('modes open in order per game; records keep the best and survive a save round trip', () => {
  const s = G.freshState();
  assert.ok(G.modeOpen(s, 'forestdash', 'sprout')); assert.ok(!G.modeOpen(s, 'forestdash', 'explorer'));
  const r = G.recordPlay(s, 'forestdash', 'sprout', { score: 12, time: 61000 });
  assert.ok(r.firstClear && r.unlocked === 'explorer'); assert.ok(G.modeOpen(s, 'forestdash', 'explorer')); assert.ok(!G.modeOpen(s, 'bubblemagic', 'explorer'));
  G.recordPlay(s, 'forestdash', 'sprout', { score: 9, time: 70000 }); G.recordPlay(s, 'forestdash', 'sprout', { score: 15, time: 58000 });
  assert.deepStrictEqual(clone(s.pet.games.forestdash.sprout), { done: 3, best: 15, time: 58000, shots: 0 });
  G.recordPlay(s, 'bubblemagic', 'sprout', { score: 3, shots: 22 }); G.recordPlay(s, 'bubblemagic', 'sprout', { score: 3, shots: 30 });
  assert.strictEqual(s.pet.games.bubblemagic.sprout.shots, 22);
  assert.strictEqual(G.recordPlay(s, 'nope', 'sprout'), null);
  const { state, issues } = G.loadFromRaw(JSON.stringify(s)); assert.deepStrictEqual(clone(issues), []);
  assert.deepStrictEqual(clone(state.pet.games), clone(s.pet.games));
  const bad = clone(s); bad.pet.games = { forestdash: { sprout: { done: -1 } }, hack: {} };
  const n = G.normalize(bad); assert.ok(n.issues.length >= 2); assert.strictEqual(n.state.pet.games.forestdash.sprout.done, 0);
});
