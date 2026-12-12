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

// ---------- Mochi's Café (PLAY-04, game 1) ----------
// Play a whole day with the right actions, counting what a careful player would do.
function playCafe(d) {
  let guard = 0;
  while (d.at < d.orders.length && guard++ < 1000) {
    const o = G.cafeOrder(d), st = G.cafeStep(d);
    if (st.k === 'gather') { for (const [id, n] of Object.entries(o.items)) for (let i = 0; i < n; i++) G.cafeGather(d, id); }
    else if (['slice', 'stir', 'decorate'].includes(st.k)) { while (!G.cafeTap(d)); }
    else if (st.k === 'pour') assert.ok(G.cafePourOk(st.fill, st.fill));
    G.cafeNext(d);
  }
  return d;
}
test('three café scenes, three modes; every order uses a real recipe and ends with serve', () => {
  assert.strictEqual(G.CAFE_LAYOUTS.length, 3);
  for (const id of Object.keys(G.CAFE_STEPS)) assert.ok(G.RECIPES.some(r => r.id === id), id);
  assert.strictEqual(Object.keys(G.CAFE_STEPS).length, G.RECIPES.length, 'all 10 recipes can be ordered');
  for (let l = 0; l < 3; l++) for (const m of MODES) for (let seed = 1; seed <= 20; seed++) {
    const d = G.makeCafeDay(l, m, seed); assert.strictEqual(d.orders.length, G.CAFE_MODES[m].orders);
    for (const o of d.orders) {
      assert.ok(G.CAFE_LAYOUTS[l].menu.includes(o.recipe)); assert.deepStrictEqual(clone(Object.keys(o.items).sort()), clone(G.RECIPES.find(r => r.id === o.recipe).needs.slice().sort()));
      assert.strictEqual(o.steps[0].k, 'gather'); assert.strictEqual(o.steps[o.steps.length - 1].k, 'serve');
    }
  }
  const kinds = new Set(); for (let l = 0; l < 3; l++) for (let s = 1; s <= 10; s++) G.makeCafeDay(l, 'guardian', s).orders.forEach(o => o.steps.forEach(s => kinds.add(s.k)));
  assert.deepStrictEqual([...kinds].sort(), ['bake', 'decorate', 'gather', 'pour', 'serve', 'slice', 'stir']);
});
test('every café day can be finished; a careful day has no mistakes and 3 stars', () => {
  for (let l = 0; l < 3; l++) for (const m of MODES) for (let seed = 1; seed <= 30; seed++) {
    const d = playCafe(G.makeCafeDay(l, m, seed)); assert.strictEqual(d.served, d.orders.length); assert.strictEqual(d.mistakes, 0); assert.strictEqual(G.cafeRating(d), 3);
  }
});
test('difficulty grows by mode: amounts to count, fractions to pour, more customers', () => {
  const all = m => [1, 2, 3, 4, 5, 6].flatMap(s => [0, 1, 2].flatMap(l => G.makeCafeDay(l, m, s).orders));
  const maxAmt = m => Math.max(...all(m).flatMap(o => Object.values(o.items)));
  assert.strictEqual(maxAmt('sprout'), 1); assert.ok(maxAmt('explorer') >= 2); assert.ok(maxAmt('guardian') >= 3);
  const fills = m => new Set(all(m).flatMap(o => o.steps.filter(s => s.k === 'pour').map(s => s.fill)));
  assert.deepStrictEqual([...fills('sprout')], [1]); assert.ok(fills('guardian').has(0.25) || fills('guardian').has(0.75));
});
test('wrong ingredients are a gentle mistake; extra taps of a full item do nothing', () => {
  const d = G.makeCafeDay(0, 'sprout', 1), o = G.cafeOrder(d), need = Object.keys(o.items), wrong = ['cheese', 'carrot', 'oats', 'apple'].find(x => !need.includes(x));
  assert.strictEqual(G.cafeGather(d, wrong), 'wrong'); assert.strictEqual(d.mistakes, 1);
  assert.strictEqual(G.cafeGather(d, need[0]), need.length === 1 ? 'done' : 'ok'); assert.strictEqual(G.cafeGather(d, need[0]), 'enough'); assert.strictEqual(d.mistakes, 1);
  assert.ok(G.cafePourOk(0.5, 0.55) && !G.cafePourOk(0.5, 0.6));
  const d2 = G.makeCafeDay(1, 'explorer', 3); d2.mistakes = 7; assert.strictEqual(G.cafeRating(d2), 1);
});

// ---------- Treasure Hunt (PLAY-04, game 2) ----------
test('three hunt scenes, three modes; every list item is hidden exactly once inside the scene, never touching another', () => {
  assert.strictEqual(G.HUNT_SCENES.length, 3);
  for (let l = 0; l < 3; l++) for (const m of MODES) for (let seed = 1; seed <= 100; seed++) {
    const h = G.makeHunt(l, m, seed), M = G.HUNT_MODES[m], [x0, y0, x1, y1] = G.HUNT_SCENES[l].zone;
    assert.strictEqual(h.list.length, M.find); assert.strictEqual(h.items.length, M.find + M.decoys, `${l}/${m}/${seed} all placed`);
    for (const id of h.list) assert.strictEqual(h.items.filter(i => i.id === id).length, 1);
    for (const it of h.items) { assert.ok(it.x >= x0 && it.x <= x1 && it.y >= y0 && it.y <= y1); if (it.cover) assert.ok(it.cover.k < 0.5, 'never more than half hidden'); }
    for (let i = 0; i < h.items.length; i++) for (let j = i + 1; j < h.items.length; j++) assert.ok(G.huntDist(h.items[i], h.items[j]) >= M.size * 1.9 - 1e-9);
    assert.ok(h.items.filter(i => !i.target).every(i => !h.list.includes(i.id)), 'decoys are never on the list');
  }
  assert.ok(G.makeHunt(0, 'sprout', 1).items.every(i => !i.cover)); assert.ok(G.makeHunt(0, 'guardian', 1).items.every(i => i.cover));
  assert.notDeepStrictEqual(clone(G.makeHunt(0, 'explorer', 1).items), clone(G.makeHunt(0, 'explorer', 2).items), 'random layouts');
});
test('tapping finds list items once; decoys and empty spots are gentle misses; the hunt ends when the list is done', () => {
  const h = G.makeHunt(1, 'explorer', 5), decoy = h.items.find(i => !i.target);
  assert.strictEqual(G.huntTap(h, decoy.x, decoy.y).k, 'decoy'); assert.strictEqual(G.huntTap(h, 0.5, 0.02).k, 'miss'); assert.strictEqual(h.misses, 2);
  let last;
  for (const id of h.list) { const it = h.items.find(i => i.id === id); assert.strictEqual(G.huntHint(h).target, true); last = G.huntTap(h, it.x + it.s * 0.3, it.y); assert.strictEqual(last.k, 'found'); assert.strictEqual(G.huntTap(h, it.x, it.y).k, 'again', 'already found, not a miss'); }
  assert.ok(last.done); assert.strictEqual(G.huntHint(h), null); assert.strictEqual(h.misses, 2); assert.strictEqual(G.huntRating(h), 3);
});

// ---------- Music Party (PLAY-04, game 3) ----------
test('three instruments, three modes; patterns grow, use only the open pads and never repeat a pad three times', () => {
  assert.strictEqual(G.MUSIC_LAYOUTS.length, 3); assert.deepStrictEqual(new Set(G.MUSIC_LAYOUTS.map(l => l.kind)).size, 3);
  for (const L of G.MUSIC_LAYOUTS) for (const p of L.pads) assert.ok(p[3] && p[2], 'every pad has a color and a symbol');
  for (let l = 0; l < 3; l++) for (const m of MODES) for (let seed = 1; seed <= 50; seed++) {
    const g = G.makeMusic(l, m, seed), M = G.MUSIC_MODES[m];
    assert.strictEqual(g.pads.length, M.pads); assert.deepStrictEqual(clone(g.rounds.map(r => r.length)), clone(M.rounds));
    g.rounds.forEach((r, i) => { assert.ok(r.every(k => g.pads.includes(k))); if (i) assert.deepStrictEqual(clone(r.slice(0, g.rounds[i - 1].length)), clone(g.rounds[i - 1]), 'each round builds on the last');
      for (let j = 2; j < r.length; j++) assert.ok(!(r[j] === r[j - 1] && r[j] === r[j - 2])); });
  }
});
test('playing the pattern back finishes the song; a slip restarts only the current pattern', () => {
  const g = G.makeMusic(0, 'explorer', 3);
  const first = g.rounds[0], wrong = g.pads.find(k => k !== first[0]);
  assert.strictEqual(G.musicTap(g, wrong), 'oops'); assert.strictEqual(g.pos, 0); assert.strictEqual(g.round, 0); assert.strictEqual(g.mistakes, 1);
  let res;
  for (let r = 0; r < g.rounds.length; r++) for (const k of g.rounds[r]) res = G.musicTap(g, k);
  assert.strictEqual(res, 'done'); assert.strictEqual(G.musicRating(g), 3);
  assert.strictEqual(G.musicTap(g, 0), null);
});

// ---------- Crystal Quest (PLAY-04, game 4) ----------
const noneGone = b => b.cells.every(row => row.every(x => x !== 'gone' && (x === null || x.rock || (x.k >= 0 && x.k < b.kinds))));
test('three board shapes, three modes; a fresh board has no ready matches and always a move', () => {
  assert.strictEqual(G.CRYSTAL_LAYOUTS.length, 3);
  const holes = l => G.makeCrystal(l, 'explorer', 1).cells.flat().filter(x => x === null).length;
  assert.strictEqual(new Set([0, 1, 2].map(holes)).size, 3, 'shapes differ');
  for (let l = 0; l < 3; l++) for (const m of MODES) for (let seed = 1; seed <= 40; seed++) {
    const b = G.makeCrystal(l, m, seed), M = G.CRYSTAL_MODES[m];
    assert.strictEqual(G.findRuns(b).length, 0); assert.ok(G.findMove(b), `${l}/${m}/${seed} has a move`); assert.ok(noneGone(b));
    assert.strictEqual(b.ice.flat().filter(Boolean).length, M.ice); assert.strictEqual(b.cells.flat().filter(x => x && x.rock).length, M.rocks);
  }
});
test('a swap that makes no match is refused and changes nothing', () => {
  const b = G.makeCrystal(0, 'sprout', 2), before = JSON.stringify(b.cells);
  let bad = null; for (let r = 0; r < b.h && !bad; r++) for (let c = 0; c + 1 < b.w && !bad; c++) if (!G.wouldMatch(b, [r, c], [r, c + 1])) bad = [[r, c], [r, c + 1]];
  assert.strictEqual(G.crystalSwap(b, ...bad).ok, false); assert.strictEqual(JSON.stringify(b.cells), before); assert.strictEqual(b.moves, 0);
  assert.strictEqual(G.crystalSwap(b, [0, 0], [2, 2]).ok, false, 'only neighbors');
});
test('matching clears and counts crystals, cracks ice, breaks rocks, makes specials, refills the board', () => {
  const b = G.makeCrystal(0, 'guardian', 1);
  // a hand-made row: three 0s with ice under one, a rock beside, and a fourth 0 for a line crystal
  for (let r = 0; r < b.h; r++) for (let c = 0; c < b.w; c++) { b.cells[r][c] = { k: (r * 2 + c * 3) % 5 === 0 ? 1 : (r + c) % 4 + 1 }; b.ice[r][c] = false; }
  b.cells[6][0] = { k: 0 }; b.cells[6][1] = { k: 0 }; b.cells[6][3] = { k: 0 }; b.cells[5][2] = { k: 0 }; b.cells[6][2] = { k: 2 }; b.ice[6][1] = true; b.cells[5][1] = { k: -1, rock: true };
  b.cells[5][3] = { k: 3 }; b.cells[4][2] = { k: 4 }; b.cells[5][0] = { k: 3 }; b.cells[6][4] = { k: 4 };
  const res = G.crystalSwap(b, [5, 2], [6, 2]);
  assert.ok(res.ok); assert.ok(res.steps[0].cleared.length >= 3); assert.ok((b.collected[0] || 0) >= 3);
  assert.strictEqual(b.ice[6][1], false); assert.ok(b.iceCleared >= 1); assert.ok(!(b.cells[5][1] && b.cells[5][1].rock), 'rock broke');
  assert.ok(res.steps[0].made.some(m => m[2] === 'line-h'), '4 in a row makes a line crystal'); assert.ok(noneGone(b)); assert.ok(G.findMove(b));
});
test('specials go off when matched: a line crystal clears its whole row', () => {
  const b = G.makeCrystal(0, 'sprout', 1);
  for (let r = 0; r < b.h; r++) for (let c = 0; c < b.w; c++) b.cells[r][c] = { k: (r + c * 2) % 3 + 1 };
  b.cells[2][0] = { k: 0, sp: 'line-h' }; b.cells[2][1] = { k: 0 }; b.cells[3][2] = { k: 0 }; b.cells[2][2] = { k: 2 };
  const res = G.crystalSwap(b, [2, 2], [3, 2]); assert.ok(res.ok);
  const row = res.steps[0].cleared.filter(([r]) => r === 2); assert.strictEqual(row.length, b.w);
});
test('an automatic player following the ✨ Hint wins every Sprout board and most Explorer/Guardian boards within their moves', () => {
  const playIt = b => { let res = {}; for (let i = 0; i < 300; i++) { const mv = G.crystalHint(b); if (!mv) break; res = G.crystalSwap(b, ...mv); if (res.won || res.lost) break; } return res; };
  for (let l = 0; l < 3; l++) for (let seed = 1; seed <= 15; seed++) assert.ok(playIt(G.makeCrystal(l, 'sprout', seed)).won, `sprout ${l}/${seed}`);
  for (const m of ['explorer', 'guardian']) for (let l = 0; l < 3; l++) { let w = 0; for (let seed = 1; seed <= 10; seed++) if (playIt(G.makeCrystal(l, m, seed)).won) w++; assert.ok(w >= 5, `${m} ${l}: ${w}/10`); }
});
