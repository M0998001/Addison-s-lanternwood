// ---------- PLAY-05: quick play with each owned toy (screens; rules in toys.js) ----------
// Moving toys (pinecone, ball, wand, kite, carousel) play on top of the room; board toys (teddy, puzzle, drum, train)
// play in the side panel while Mochi watches and cheers. Finishing is one normal 'play' care action, once per round.
let TP = null; // the running toy loop: { act, raf, last, t }
const TOY_LAYER = ['pinecone', 'ball', 'wand', 'kite', 'carousel'];
const toyAct = () => M.act && M.act.kind === 'play' && M.act.toy ? M.act : null;
function stopToy() { if (TP) { cancelAnimationFrame(TP.raf); TP = null; } }
function startToy(id) {
  if (!S.owned.toys.includes(id) || !TOY_PLAY[id]) return;
  stopToy(); M.result = null; M.say = null;
  M.act = { kind: 'play', toy: id, s: makeToy(id, (Date.now() % 9973) + 1), t: 0, fin: false };
  render(); speak(TOY_PLAY[id].how);
}
const toyMsg = t => { const el = $('#toymsg'); if (el) el.textContent = t; };
function toyCheer(t, sfx = 'good') { toyMsg(t); if (sfx) SFX[sfx](); }
// The end of a round: celebrate, then count it as playtime (finishCare grants friendship XP within the daily limit).
function toyFinish(line) {
  const a = toyAct(); if (!a || a.fin) return; a.fin = true; stopToy();
  toyMsg(line); SFX.win(); M.mood = 'play'; mochiSay(line); const sid = M.sid;
  Timers.later(() => { if (M.sid === sid && M.act === a) finishCare('play'); }, 1200);
}

// ---- drawing ----
const tpos = (x, y) => `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%`;
function toyLayer() {
  const a = toyAct(); if (!a || !TOY_LAYER.includes(a.toy)) return '';
  const s = a.s;
  if (a.toy === 'pinecone') return `<div class="toyfx" id="toyfx">${s.items.map((it, k) => it.done ? '' : `<button class="ttoy pine" data-ttap="${k}" style="${tpos(catchPos(it, a.t).x, catchPos(it, a.t).y)}" aria-label="Catch the pinecone (${s.got} of ${s.n} caught)">🌰</button>`).join('')}</div>`;
  if (a.toy === 'wand') return `<div class="toyfx" id="toyfx">${s.items.map((b, k) => b.done ? '' : `<button class="ttoy bub ${b.big ? 'big' : 'small'}" data-ttap="${k}" style="${tpos(wandPos(b, a.t).x, wandPos(b, a.t).y)}" aria-label="${b.big ? 'Big bubble: tap to split it' : 'Little bubble: tap to pop it'}"></button>`).join('')}<span class="wandpic" aria-hidden="true">🪄</span></div>`;
  if (a.toy === 'ball') {
    const L = BALL_LEVELS[Math.min(s.level, s.n - 1)], prev = ballPath(Math.min(s.level, s.n - 1), s.aim), dots = [];
    const [p, q] = prev.pts; const len = Math.hypot(q.x - p.x, q.y - p.y); for (let d = 6; d < len; d += 6) dots.push(`<i class="adot" style="${tpos(p.x + (q.x - p.x) * d / len, p.y + (q.y - p.y) * d / len)}"></i>`);
    return `<div class="toyfx tball" id="toyfx" role="application" aria-label="Tap where to throw the ball">${dots.join('')}${L.clouds.map(c => `<span class="tcloud" style="${tpos(c.x, c.y)};width:${c.r * 2.4}%;height:${c.r * 2.4}%" aria-hidden="true">☁️</span>`).join('')}
      <span class="thoop" style="${tpos(L.hoop.x, L.hoop.y)}" aria-hidden="true">⭐</span><span class="tballpic" id="tball" style="${tpos(BALL_FROM.x, BALL_FROM.y)}" aria-hidden="true">⚽</span></div>`;
  }
  if (a.toy === 'kite') return `<div class="toyfx tsky" id="toyfx" role="application" aria-label="Tap high or low to steer the kite"><span class="tkite" id="tkite" style="${tpos(KITE.x, s.y)}" aria-hidden="true">🪁</span><div id="tkobjs"></div></div>`;
  if (a.toy === 'carousel') return `<div class="toyfx tcar" id="toyfx" role="application" aria-label="Tap to grab the ring"><span class="tring" aria-hidden="true">🟡</span><div class="cwheel" id="cwheel">${['🦄', '🐴', '🦒', '🐘'].map((e, k) => `<span class="cseat ${k ? '' : 'me'}" style="--k:${k}" aria-hidden="true">${e}${k ? '' : '<small>💚</small>'}</span>`).join('')}</div><span class="cpole" aria-hidden="true">🎪</span></div>`;
  return '';
}
const TOY_SAY = { boom: 'Boom', tap: 'Tap', rest: 'quiet' };
const DRUM_ICON = { boom: '<span class="dk boom" aria-hidden="true"></span>', tap: '<span class="dk tap" aria-hidden="true"></span>', rest: '<span class="dk dkrest" aria-hidden="true"></span>' };
const TRACK_SVG = { h: 'M0 50H100', v: 'M50 0V100', ne: 'M50 0Q50 50 100 50', nw: 'M50 0Q50 50 0 50', se: 'M100 50Q50 50 50 100', sw: 'M0 50Q50 50 50 100' };
const trackSvg = p => p ? `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${TRACK_SVG[p]}" class="tbed"/><path d="${TRACK_SVG[p]}" class="trail"/></svg>` : '';
const TRACK_NAME = { h: 'straight across', v: 'straight up and down', ne: 'curve up and right', nw: 'curve up and left', se: 'curve down and right', sw: 'curve down and left' };
function toyBoard(a) {
  const s = a.s;
  if (a.toy === 'teddy') {
    const tr = id => TEA_TREATS.find(t => t[0] === id), wants = s.wants[Math.min(s.round, s.rounds - 1)];
    return `<div class="tea"><div class="teaguests">${TEA_GUESTS.map(([id, e, n], g) => `<button class="tguest ${s.served[g] ? 'happy' : ''}" data-tguest="${g}" aria-label="${n}${s.served[g] ? ' is happy' : ` wants ${tr(wants[g])[2]}`}"><span class="think" aria-hidden="true">${s.served[g] ? '💕' : tr(wants[g])[1]}</span><span class="tge">${e}</span><b>${n}</b></button>`).join('')}</div>
      <div class="teatray" role="group" aria-label="Treats">${TEA_TREATS.map(([id, e, n]) => `<button class="card treat ${s.pick === id ? 'sel' : ''}" data-ttreat="${id}" aria-pressed="${s.pick === id}" aria-label="${n}"><span class="te">${e}</span></button>`).join('')}</div></div>`;
  }
  if (a.toy === 'puzzle') {
    const p = s.list[Math.min(s.ix, s.list.length - 1)];
    return `<div class="tpuz"><div class="pgrid" role="group" aria-label="Puzzle of ${p.pic[1]}">${p.rot.map((r, i) => `<button class="ptile ${r ? '' : 'ok'}" data-ttile="${i}" style="transform:rotate(${r * 90}deg)" aria-label="Tile ${i + 1}: ${r ? 'turned, tap to turn' : 'the right way up'}"><span class="pic" style="left:${-(i % 2) * 100}%;top:${-Math.floor(i / 2) * 100}%">${p.pic[0]}</span></button>`).join('')}</div>
      <div class="pgoal"><small>Make:</small><span aria-hidden="true">${p.pic[0]}</span><small>Puzzle ${Math.min(s.ix + 1, s.list.length)} of ${s.list.length}</small></div></div>`;
  }
  if (a.toy === 'drum') {
    const beat = s.beats[Math.min(s.round, s.rounds - 1)], wrong = a.wrong || [];
    return `<div class="tdrum"><div class="drow"><b>${esc(S.pet.name)}:</b>${beat.map((v, i) => `<span class="dcell" id="dm${i}" role="img" aria-label="Beat ${i + 1}: ${TOY_SAY[v]}">${DRUM_ICON[v]}</span>`).join('')}<button class="btn ghost small" data-tact="hear" aria-label="Hear ${esc(S.pet.name)}'s beat">🔊</button></div>
      <div class="drow"><b>You:</b>${s.mine.map((v, i) => `<button class="dcell mine ${wrong.includes(i) ? 'wrong' : ''}" id="dy${i}" data-tdrum="${i}" aria-label="Your beat ${i + 1}: ${TOY_SAY[v]}. Tap to change.">${DRUM_ICON[v]}</button>`).join('')}<button class="btn small" data-tact="playbeat">▶ Play</button></div>
      <p class="dkey"><span>${DRUM_ICON.boom} Boom</span><span>${DRUM_ICON.tap} Tap</span><span>${DRUM_ICON.rest} quiet</span><small>Round ${Math.min(s.round + 1, s.rounds)} of ${s.rounds}</small></p></div>`;
  }
  if (a.toy === 'train') {
    const L = TRAIN_LEVELS[Math.min(s.level, s.n - 1)], cells = [];
    for (let y = 0; y < L.rows; y++) {
      cells.push(`<span class="tstation" aria-hidden="true">${y === L.from ? '🚉' : ''}</span>`);
      for (let x = 0; x < L.cols; x++) { const k = x + ',' + y, c = s.grid[k];
        cells.push(!c ? '<span class="tcell grass" aria-hidden="true"></span>' : c.fixed ? `<span class="tcell" role="img" aria-label="Track, ${TRACK_NAME[c.p]}">${trackSvg(c.p)}</span>`
          : `<button class="tcell gap ${a.stop === k ? 'stop' : ''}" data-ttrack="${k}" aria-label="${c.p ? `Track ${TRACK_NAME[c.p]}. Tap to change.` : 'Empty spot. Tap to add track.'}">${c.p ? trackSvg(c.p) : '＋'}</button>`); }
      cells.push(`<span class="tstation" aria-hidden="true">${y === L.to ? '🏁' : ''}</span>`);
    }
    return `<div class="ttrain"><div class="tgrid" id="tgrid" style="--tc:${L.cols + 2};--tr:${L.rows}">${cells.join('')}<span class="tengine" id="tengine" aria-hidden="true">🚂</span></div>
      <div class="row center"><button class="btn" data-tact="go" ${a.moving ? 'disabled' : ''}>🚂 Go!</button><small>Track ${Math.min(s.level + 1, s.n)} of ${s.n}</small></div></div>`;
  }
  return '';
}
function toyStatus(a) {
  const s = a.s;
  return { pinecone: `Caught ${s.got} of ${s.n}`, ball: `Hoop ${Math.min(s.level + 1, s.n)} of ${s.n}`, wand: `Popped ${s.popped} of ${s.n}`, kite: `⭐ ${s.stars} of ${s.n}`, carousel: `🟡 ${s.rings} of ${s.n} rings`, teddy: `Tea time ${Math.min(s.round + 1, s.rounds)} of ${s.rounds}`, puzzle: '', drum: '', train: '' }[a.toy];
}
function toyPanel() {
  const a = toyAct(), d = TOY_PLAY[a.toy], toy = MOCHI_TOYS.find(t => t.id === a.toy);
  const ctl = { ball: `<button class="btn ghost" data-tact="aimL" aria-label="Aim left">◀</button><button class="btn" data-tact="throw">⚽ Throw</button><button class="btn ghost" data-tact="aimR" aria-label="Aim right">▶</button>`,
    kite: '<button class="btn ghost" data-tact="up">⬆️ Up</button><button class="btn ghost" data-tact="down">⬇️ Down</button>', carousel: '<button class="btn" data-tact="grab">✋ Grab!</button>' }[a.toy] || '';
  return `<div class="carebox act-play toy-${a.toy}" role="region" aria-label="${esc(d.title)}">${actHead(`${toy.e} ${esc(d.title)}`)}
    <p class="caremsg toymsg" id="toymsg" aria-live="polite">${a.msg ? esc(a.msg) : esc(d.how)}</p><p class="toystat" id="toystat">${toyStatus(a)}</p>
    ${ctl ? `<div class="row center toyctl">${ctl}</div>` : ''}${toyBoard(a)}</div>`;
}
// Picking a toy: each card says how that toy plays.
function toyPicker() {
  return `<div class="grid treats toypick">${MOCHI_TOYS.filter(t => S.owned.toys.includes(t.id)).map(t => `<button class="card treat" data-picktoy="${t.id}"><span class="te">${t.e}</span>${esc(t.name)}<small>${esc(TOY_PLAY[t.id].title)}</small></button>`).join('')}</div>${S.owned.toys.length < MOCHI_TOYS.length ? '<p class="center small">More toys, each with its own game, are in the 🛍️ Boutique.</p>' : ''}`;
}

// ---- input ----
function toyHandle(t) {
  const a = toyAct(); if (!a || a.fin) return false; const d = t.dataset, s = a.s;
  if (d.ttap !== undefined) {
    const r = a.toy === 'wand' ? wandTap(s, +d.ttap, a.t) : catchTap(s, +d.ttap); if (r === 'again') return true;
    if (r === 'done') return toyFinish(a.toy === 'wand' ? 'Pop, pop, pop! All the bubbles are gone!' : 'You caught every pinecone!'), true;
    if (r === 'split') { tone(880, .08, 'sine'); tone(1320, .1, 'sine', .06); a.msg = 'Split! Now pop the little ones.'; render(); return true; }
    else { SFX.pop ? SFX.pop() : SFX.tap(); toyMsg(a.toy === 'wand' ? 'Pop!' : R.pick(['Got it!', 'Nice catch!', 'Gotcha!'])); }
    $('#toystat') && ($('#toystat').textContent = toyStatus(a)); t.remove(); return true;
  }
  if (d.tact === 'aimL' || d.tact === 'aimR') { s.aim.x = Math.max(0, Math.min(100, s.aim.x + (d.tact === 'aimL' ? -8 : 8))); s.aim.y = 15; SFX.tap(); render(); return true; }
  if (d.tact === 'throw') return toyThrow(s.aim), true;
  if (d.tact === 'up' || d.tact === 'down') { kiteSteer(s, s.goal + (d.tact === 'up' ? -16 : 16)); SFX.tap(); return true; }
  if (d.tact === 'grab') return toyGrab(), true;
  if (d.ttreat) { s.pick = s.pick === d.ttreat ? null : d.ttreat; SFX.tap(); a.msg = s.pick ? `Who wants ${TEA_TREATS.find(x => x[0] === s.pick)[2]}?` : null; render(); return true; }
  if (d.tguest !== undefined) {
    const g = +d.tguest, [, , name] = TEA_GUESTS[g], want = TEA_TREATS.find(x => x[0] === s.wants[s.round][g]);
    if (s.served[g]) return true;
    if (!s.pick) { a.msg = `${name} would like ${want[2]}. Tap it in the tray!`; render(); speak(a.msg); return true; }
    const r = teaServe(s, g, s.pick);
    if (r === 'nope') { s.pick = null; a.msg = `Not that one. ${name} would like ${want[2]}!`; SFX.tap(); render(); speak(a.msg); return true; }
    if (r === 'done') return toyFinish('What a lovely tea party! Everyone is full and happy.'), true;
    a.msg = r === 'round' ? 'More tea, anyone? Look what they want now!' : `${name} says thank you!`; SFX.good(); render(); speak(a.msg); return true;
  }
  if (d.ttile !== undefined) {
    const r = puzzleTurn(s, +d.ttile); if (r === 'again') return true;
    tone(520 + 60 * (+d.ttile), .06, 'triangle');
    if (r === 'done') return toyFinish('You solved every puzzle box!'), true;
    a.msg = r === 'solved' ? `You made ${s.list[s.ix - 1].pic[1]}! Here's another one.` : null; if (r === 'solved') SFX.good(); render(); return true;
  }
  if (d.tdrum !== undefined) { const v = drumSet(s, +d.tdrum); if (v) drumSound(v); a.wrong = []; a.msg = null; render(); return true; }
  if (d.tact === 'hear') return playBeat(s.beats[s.round], 'dm'), true;
  if (d.tact === 'playbeat') {
    if (a.busy) return true; a.busy = true; const ms = playBeat(s.mine, 'dy'), sid = M.sid;
    Timers.later(() => { a.busy = false; if (M.sid !== sid || M.act !== a) return; const wrong = drumWrong(s), r = drumCheck(s);
      if (r === 'done') return toyFinish('Boom, tap, boom! You are a real drummer!');
      if (r === 'nope') { a.wrong = wrong; a.msg = `Almost! Check the box${wrong.length > 1 ? 'es' : ''} with a ring.`; SFX.tap(); }
      else { a.wrong = []; a.msg = 'That\'s it! Here\'s a new beat.'; SFX.good(); }
      render(); speak(a.msg); }, ms + 200);
    return true;
  }
  if (d.ttrack) { const p = trainCycle(s, d.ttrack); if (p) { tone(400, .05, 'square', 0, .05); a.stop = null; a.msg = null; render(); } return true; }
  if (d.tact === 'go') return trainDrive(), true;
  return false;
}
function drumSound(v) { if (v === 'boom') { tone(90, .35, 'sine', 0, .4); tone(140, .12, 'triangle', 0, .15); } else if (v === 'tap') { tone(700, .07, 'triangle', 0, .18); tone(1400, .04, 'square', 0, .04); } }
function playBeat(beat, prefix) {
  const step = 420, sid = M.sid;
  beat.forEach((v, i) => Timers.later(() => { if (M.sid !== sid) return; drumSound(v); const el = $('#' + prefix + i); if (el) { el.classList.add('lit'); setTimeout(() => el.classList.remove('lit'), step - 60); } }, i * step));
  return beat.length * step;
}
function toyThrow(aim) {
  const a = toyAct(); if (!a || a.flying || a.fin) return; const s = a.s; s.aim = { x: aim.x, y: aim.y };
  const r = ballThrow(s, aim), el = $('#tball'); a.flying = true; tone(500, .08, 'triangle');
  const total = r.pts.reduce((n, p, i) => i ? n + Math.hypot(p.x - r.pts[i - 1].x, p.y - r.pts[i - 1].y) : 0, 0), sid = M.sid;
  const dur = calm() ? 10 : Math.max(500, total * 9);
  if (el && el.animate && !calm()) { let acc = 0; el.animate(r.pts.map((p, i) => { if (i) acc += Math.hypot(p.x - r.pts[i - 1].x, p.y - r.pts[i - 1].y); return { left: p.x + '%', top: p.y + '%', offset: total ? acc / total : 1 }; }), { duration: dur, fill: 'forwards' }); }
  Timers.later(() => { a.flying = false; if (M.sid !== sid || M.act !== a) return;
    if (r.result === 'done') return toyFinish('Three hoops! What a throw!');
    a.msg = r.result === 'hoop' ? 'Swish! Through the hoop! Try the next one.' : r.result === 'cloud' ? 'Boing! A cloud is in the way. Try bouncing off a wall!' : 'So close! Try again.';
    if (r.result === 'hoop') SFX.good(); render(); speak(a.msg); }, dur + 150);
}
function toyGrab() {
  const a = toyAct(); if (!a || a.fin) return; const r = carouselGrab(a.s);
  if (r === 'done') return toyFinish('Three golden rings! Mochi loves the carousel!');
  $('#toystat') && ($('#toystat').textContent = toyStatus(a));
  if (r === 'ring') toyCheer('Got the ring! Here comes another.'); else toyCheer(r === 'early' ? 'Too soon! Wait until Mochi is right under it.' : 'Just missed! Try when Mochi is under the ring.', 'tap');
}
function trainDrive() {
  const a = toyAct(); if (!a || a.moving || a.fin) return; const s = a.s, L = TRAIN_LEVELS[s.level], r = trainGo(s), sid = M.sid;
  a.moving = true; a.stop = null; const grid = $('#tgrid'), eng = $('#tengine'), cols = L.cols + 2;
  const at = k => { const [x, y] = k.split(',').map(Number); return { left: ((x + 1.5) / cols * 100) + '%', top: ((y + .5) / L.rows * 100) + '%' }; };
  const pts = [{ left: (0.5 / cols * 100) + '%', top: ((L.from + .5) / L.rows * 100) + '%' }, ...r.path.map(at)];
  if (r.ok) pts.push({ left: ((cols - .5) / cols * 100) + '%', top: ((L.to + .5) / L.rows * 100) + '%' });
  const dur = calm() ? 10 : 420 * pts.length; tone(300, .2, 'square', 0, .05); tone(260, .3, 'square', .25, .05);
  if (grid && eng && eng.animate && !calm()) { eng.style.display = 'block'; eng.animate(pts, { duration: dur, fill: 'forwards' }); }
  Timers.later(() => { a.moving = false; if (M.sid !== sid || M.act !== a) return;
    if (r.result === 'done') return toyFinish('Choo choo! All three tracks work. Great building!');
    if (r.result === 'next') { a.msg = 'Choo choo! The train made it! Here\'s a new track to build.'; SFX.good(); }
    else { a.stop = r.stop; a.msg = 'Oh no, the track stops here! Change the piece with the ring.'; s.level = s.level; SFX.tap(); }
    render(); speak(a.msg); }, dur + 150);
}

// ---- after each render: listeners and the loop for moving toys ----
function afterToyRender() {
  const a = toyAct(); if (!a) return stopToy();
  const fx = $('#toyfx');
  if (fx && ['ball', 'kite', 'carousel'].includes(a.toy)) {
    const where = e => { const r = fx.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 }; };
    fx.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return; e.preventDefault(); const p = where(e);
      if (a.toy === 'ball') toyThrow(p); else if (a.toy === 'kite') { kiteSteer(a.s, p.y); SFX.tap(); } else toyGrab();
    });
    if (a.toy === 'ball') fx.addEventListener('pointermove', e => { if (a.flying || e.pointerType !== 'mouse') return; const p = where(e); a.s.aim = p; const dots = ballPath(a.s.level, p); fx.querySelectorAll('.adot').forEach(d => d.remove());
      const [s0, s1] = dots.pts, len = Math.hypot(s1.x - s0.x, s1.y - s0.y); let h = ''; for (let d = 6; d < len; d += 6) h += `<i class="adot" style="${tpos(s0.x + (s1.x - s0.x) * d / len, s0.y + (s1.y - s0.y) * d / len)}"></i>`; fx.insertAdjacentHTML('afterbegin', h); });
  }
  if (['pinecone', 'wand', 'kite', 'carousel'].includes(a.toy) && !a.fin && (!TP || TP.act !== a)) { stopToy(); TP = { act: a, last: 0, raf: requestAnimationFrame(toyFrame) }; }
}
function toyFrame(ts) {
  const a = TP && TP.act; if (!a) return;
  if (a !== M.act || cur.screen !== 'pet' || a.fin) return stopToy();
  if (!TP.last || isHidden()) TP.last = ts;
  const dt = Math.min(0.1, (ts - TP.last) / 1000) * (calm() ? 0.6 : 1); TP.last = ts;
  if (!isHidden()) { a.t += dt; const s = a.s;
    if (a.toy === 'pinecone' || a.toy === 'wand') document.querySelectorAll('#toyfx .ttoy').forEach(el => { const it = s.items[+el.dataset.ttap], p = a.toy === 'wand' ? wandPos(it, a.t) : catchPos(it, a.t); el.style.left = p.x + '%'; el.style.top = p.y + '%'; });
    if (a.toy === 'kite') {
      let ev = []; for (let k = 0; k < 6; k++) ev = ev.concat(kiteStep(s, dt / 6));
      const kite = $('#tkite'), box = $('#tkobjs');
      if (kite) { kite.style.top = s.y + '%'; kite.classList.toggle('wob', s.wobble > 0); }
      if (box) box.innerHTML = s.objs.filter(o => !o.done).map(o => { const x = kiteObjX(o, s.t); return x > -12 && x < 112 ? `<span class="tko ${o.kind}" style="${tpos(x, o.y)}">${o.kind === 'star' ? '⭐' : '☁️'}</span>` : ''; }).join('');
      if (ev.includes('done')) return toyFinish('Six stars! The kite flew so high!');
      if (ev.includes('star')) { tone(990, .1, 'triangle'); toyMsg('A star!'); }
      if (ev.includes('bump')) toyCheer('Bump! Steer around the clouds.', 'tap');
      if (ev.length) { const st = $('#toystat'); if (st) st.textContent = toyStatus(a); }
    }
    if (a.toy === 'carousel') { carouselStep(s, dt); const w = $('#cwheel'); if (w) w.style.setProperty('--ca', s.angle + 'deg'); }
  }
  TP.raf = requestAnimationFrame(toyFrame);
}
