// PLAY-05: every owned toy has its own rules, and every toy can be finished.
const test = require('node:test'), assert = require('node:assert');
const L = require('./load.js').load();

test('every catalog toy has its own play, and no play without a toy', () => {
  assert.strictEqual([...L.TOY_IDS].sort().join(), L.MOCHI_TOYS.map(t => t.id).sort().join());
  const kinds = new Set(L.TOY_IDS.map(id => L.makeToy(id, 1).kind));
  assert.strictEqual(kinds.size, L.TOY_IDS.length);
  for (const id of L.TOY_IDS) assert.ok(L.TOY_PLAY[id].how.length > 20, id);
  assert.strictEqual(L.makeToy('nope', 1), null);
});

test('reflect keeps moving things inside the room', () => {
  for (let v = -500; v < 500; v += 7.3) { const r = L.toyReflect(v, 10, 90); assert.ok(r >= 10 && r <= 90); }
  assert.strictEqual(L.toyReflect(95, 10, 90), 85);
});

test('pinecones move and are caught once each', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const s = L.makeCatch(seed); const p0 = L.catchPos(s.items[0], 0), p1 = L.catchPos(s.items[0], 2);
    assert.ok(Math.hypot(p1.x - p0.x, p1.y - p0.y) > 5, 'they move');
    for (let t = 0; t < 60; t += 0.5) for (const it of s.items) { const p = L.catchPos(it, t); assert.ok(p.x >= 10 && p.x <= 90 && p.y >= 30 && p.y <= 86); }
    const out = s.items.map((_, k) => L.catchTap(s, k));
    assert.strictEqual(out.join(), 'got,got,got,got,done'); assert.strictEqual(L.catchTap(s, 0), 'again');
  }
});

test('ball: level 1 is a straight throw; the clouds make the others need a bounce; every level can be won', () => {
  const direct = lv => L.ballPath(lv, L.BALL_LEVELS[lv].hoop).end;
  assert.strictEqual(direct(0), 'hoop'); assert.strictEqual(direct(1), 'cloud'); assert.strictEqual(direct(2), 'cloud');
  L.BALL_LEVELS.forEach((_, lv) => {
    let wins = 0;
    for (let x = 0; x <= 100; x += 1) for (const y of [5, 15, 30, 50]) { const r = L.ballPath(lv, { x, y }); if (r.end === 'hoop') wins++;
      for (const p of r.pts) assert.ok(p.x >= 3.9 && p.x <= 96.1 && p.y >= 5.9 && p.y <= 94.1); }
    assert.ok(wins >= 4, `level ${lv} has room to aim (${wins})`);
  });
  // a bounce off a wall really changes direction
  const r = L.ballPath(1, { x: 96, y: 55 }); assert.ok(r.pts.length >= 3 && r.pts[1].x > 95);
  // play through
  const s = L.makeBall(); let res;
  for (const lv of [0, 1, 2]) { let aim; for (let x = 0; x <= 100 && !aim; x++) for (const y of [5, 15, 30, 50]) if (L.ballPath(lv, { x, y }).end === 'hoop') { aim = { x, y }; break; }
    if (lv) assert.strictEqual(L.ballThrow(s, L.BALL_LEVELS[lv].hoop).result, 'cloud'); res = L.ballThrow(s, aim).result; }
  assert.strictEqual(res, 'done'); assert.strictEqual(s.level, 3);
});

test('bubble wand: big bubbles split in two, then the small ones pop', () => {
  const s = L.makeWand(3); assert.strictEqual(s.n, 8);
  assert.strictEqual(L.wandTap(s, 0, 2), 'split'); assert.strictEqual(s.items.length, 6); assert.strictEqual(L.wandTap(s, 0, 2), 'again');
  const kid = s.items[4], p = L.wandPos(s.items[0], 2); assert.ok(Math.abs(L.wandPos(kid, 2).x - p.x) < .01, 'splits where the big one was');
  let last; for (let k = 1; k < 4; k++) L.wandTap(s, k, 3);
  for (let k = 4; k < s.items.length; k++) last = L.wandTap(s, k, 4);
  assert.strictEqual(last, 'done'); assert.strictEqual(s.popped, 8);
});

test('tea party: each friend takes only what they asked for', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = L.makeTea(seed); for (const w of s.wants) assert.strictEqual(new Set(w).size, 3);
    const other = L.TEA_TREATS.map(t => t[0]).find(t => !s.wants[0].includes(t));
    assert.strictEqual(L.teaServe(s, 0, other), 'nope'); assert.strictEqual(s.served[0], false);
    const out = []; for (let r = 0; r < 2; r++) for (let g = 0; g < 3; g++) out.push(L.teaServe(s, g, s.wants[s.round][g]));
    assert.strictEqual(out.join(), 'yum,yum,round,yum,yum,done');
  }
});

test('puzzle box: tiles start turned and four turns bring a tile home', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = L.makePuzzle(seed); assert.strictEqual(new Set(s.list.map(p => p.pic[0])).size, 3);
    s.list.forEach((p, k) => assert.ok(p.rot.filter(Boolean).length >= 2 + (k ? 1 : 0)));
    let res, turns = 0;
    while (s.ix < 3) { const p = s.list[s.ix], i = p.rot.findIndex(Boolean); res = L.puzzleTurn(s, i); turns++; }
    assert.strictEqual(res, 'done'); assert.ok(turns <= 36);
  }
});

test('kite: steering catches stars, clouds only wobble it, and the sky never runs out', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = L.makeKite(seed); let done = false, t = 0;
    while (!done && t < 120) { // steer to the next star that is not behind a cloud
      const next = s.objs.filter(o => !o.done && o.kind === 'star' && L.kiteObjX(o, s.t) > L.KITE.x - 3).sort((a, b) => a.at - b.at)[0];
      if (next) L.kiteSteer(s, next.y);
      done = L.kiteStep(s, 1 / 60).includes('done'); t += 1 / 60;
    }
    assert.ok(done && s.stars === 6, `seed ${seed}: ${s.stars} stars in ${t.toFixed(0)} s`); assert.ok(t < 40);
  }
  // nobody steering: the kite still flies and new sky keeps coming
  const s = L.makeKite(2); for (let k = 0; k < 120 * 120; k++) L.kiteStep(s, 1 / 120);
  assert.ok(s.objs.some(o => !o.done && L.kiteObjX(o, s.t) > 100)); assert.ok(s.y >= 14 && s.y <= 86);
  L.kiteSteer(s, -50); assert.strictEqual(s.goal, L.KITE.top);
});

test('drum: tapping a box cycles quiet → boom → tap; only a matching beat moves on', () => {
  const s = L.makeDrum(4); assert.strictEqual(new Set(s.beats.map(b => b.join())).size, 3);
  assert.strictEqual([L.drumSet(s, 0), L.drumSet(s, 0), L.drumSet(s, 0)].join(), 'boom,tap,rest');
  assert.strictEqual(L.drumCheck(s), 'nope'); assert.strictEqual(s.round, 0);
  let res; for (let r = 0; r < 3; r++) { s.beats[s.round].forEach((v, i) => { while (s.mine[i] !== v) L.drumSet(s, i); }); assert.strictEqual(L.drumWrong(s).length, 0); res = L.drumCheck(s); }
  assert.strictEqual(res, 'done');
});

test('train: an unfinished track stops where it breaks; every level has a working track', () => {
  const s = L.makeTrain(); const r0 = L.trainRun(s); assert.ok(!r0.ok); assert.strictEqual(r0.stop, '1,1');
  assert.strictEqual(L.trainCycle(s, '0,1'), null, 'fixed pieces never change');
  for (let lv = 0; lv < 3; lv++) {
    const free = Object.keys(s.grid).filter(k => !s.grid[k].fixed); let found = false;
    const tryAll = i => { if (i === free.length) return L.trainRun(s).ok; for (let k = 0; k < 6; k++) { L.trainCycle(s, free[i]); if (tryAll(i + 1)) return true; } return false; };
    found = tryAll(0); assert.ok(found, 'level ' + lv);
    const r = L.trainGo(s); assert.strictEqual(r.result, lv === 2 ? 'done' : 'next'); assert.ok(r.path.length >= 4);
  }
  // a wrong piece is caught
  const t = L.makeTrain(); t.grid['1,1'].p = 'v'; t.grid['3,1'].p = 'h'; assert.strictEqual(L.trainGo(t).result, 'stuck'); assert.strictEqual(t.level, 0);
});

test('carousel: grab when Mochi is under the ring; early and late are told apart', () => {
  const s = L.makeCarousel(); assert.strictEqual(L.carouselGrab(s), 'late'); // at the bottom, just went past halfway
  s.angle = 330; assert.strictEqual(L.carouselGrab(s), 'early');
  let res, t = 0; while (res !== 'done' && t < 60) { L.carouselStep(s, 1 / 60); t += 1 / 60; if (Math.abs(L.carouselOff(s)) < 5) res = L.carouselGrab(s); }
  assert.strictEqual(res, 'done'); assert.ok(t < 20);
});
