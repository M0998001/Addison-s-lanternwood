// ---------- PLAYROOM GAMES (DOM + canvas) ----------
// Game picker in the Playroom and the two games: Mochi's Forest Dash and Bubble Magic. Rules live in minigames.js.
// Each game has: an illustrated card, a How-to-play card, pause/resume, Back to Playroom, Main Menu, results, replay
// and personal records. Starter play is free (no coins or tickets). Finishing counts as one "play" care action.
let PG = null;                 // the game being played: { id, mode, layout, sid, ... }
const playModeChoice = {};     // mode picked on each card this visit
const gameArt = (id, cls) => { const g = PLAY_GAMES.find(x => x.id === id); return ART_FILES.includes(g.art) ? `<img class="${cls}" src="art/${g.art}.webp" alt="" decoding="async">` : `<span class="${cls} emo" aria-hidden="true">${g.e}</span>`; };
function stopPlay() { if (PG) { PG.dead = true; cancelAnimationFrame(PG.raf); PG = null; } }
const gameRunning = () => !!(PG && !PG.dead && !PG.over);

// ---- PLAY-01: the game picker (top of the Playroom) ----
function playroomPanel() {
  const cards = PLAY_GAMES.map(g => {
    const pick = playModeChoice[g.id] && modeOpen(S, g.id, playModeChoice[g.id]) ? playModeChoice[g.id] : 'sprout';
    const rec = (S.pet.games[g.id] || {})[pick];
    const chips = PLAY_MODES.map(([m, e, n], i) => { const open = modeOpen(S, g.id, m), on = m === pick;
      return `<button class="gmode ${on ? 'on' : ''}" data-gmode="${g.id}:${m}" ${open ? '' : 'disabled'} aria-pressed="${on}" aria-label="${n} mode${open ? '' : `, locked: finish ${PLAY_MODES[i - 1][2]} first`}" title="${n}">${open ? e : '🔒'}<span class="mn"> ${n}</span></button>`; }).join('');
    const lockNote = PLAY_MODES.slice(1).find(([m]) => !modeOpen(S, g.id, m));
    const recLine = rec && rec.done ? `🏆 Best: ${g.id === 'cafe' || g.id === 'treasure' || g.id === 'music' || g.id === 'crystal' ? `${'★'.repeat(rec.best)}${rec.time ? ` · ${(rec.time / 60000).toFixed(1)} min` : ''}` : g.id === 'forestdash' ? `${rec.best} ⭐${rec.time ? ` · ${(rec.time / 1000).toFixed(0)} s` : ''}` : `${'★'.repeat(rec.best)}${rec.shots ? ` · ${rec.shots} shots` : ''}`} · played ${rec.done}×` : 'New! Free to play';
    return `<div class="gcard" role="group" aria-label="${esc(g.name)}">${gameArt(g.id, 'gcart')}<div class="gcbody"><b class="gcname">${esc(g.name)}</b><small>${esc(g.blurb)}</small>
      <div class="gmodes" role="group" aria-label="Mode">${chips}</div><small class="gcrec">${recLine}${lockNote ? ` · 🔒 ${lockNote[2]}: finish ${PLAY_MODES[PLAY_MODE_IDS.indexOf(lockNote[0]) - 1][2]} first` : ''}</small></div>
      <button class="btn gplay" data-gplay="${g.id}" aria-label="Play ${esc(g.name)} in ${PLAY_MODES.find(m => m[0] === pick)[2]} mode">▶ Play</button></div>`;
  }).join('');
  return `<div class="gpicker ${PLAY_GAMES.length >= 5 ? 'many' : ''}" style="--ng:${PLAY_GAMES.length}"><h3 class="acttitle">🎮 Games</h3>${cards}</div>`;
}
function startGame(id, mode, layout) {
  if (!PLAY_GAME_IDS.includes(id) || !modeOpen(S, id, mode)) return;
  const rec = S.pet.games[id];
  M.game = { id, mode, layout: layout === undefined ? ((rec && rec[mode] ? rec[mode].done : 0) % 3) : layout % 3, tutorial: !rec };
  mochiGo('game');
}
function playGameView() {
  const g = M.game, def = PLAY_GAMES.find(x => x.id === g.id), mode = PLAY_MODES.find(m => m[0] === g.mode);
  const lay = g.id === 'forestdash' ? DASH_LAYOUTS[g.layout] : g.id === 'cafe' ? CAFE_LAYOUTS[g.layout] : g.id === 'treasure' ? HUNT_SCENES[g.layout] : g.id === 'music' ? MUSIC_LAYOUTS[g.layout] : g.id === 'crystal' ? CRYSTAL_LAYOUTS[g.layout] : BUB_LAYOUTS[g.layout];
  if (g.id === 'crystal') return `<div class="gwrap game-crystal"><div class="ghud2"><span class="gtitle">${def.e} ${esc(lay.name)} <small>${mode[1]} ${mode[2]}</small></span><span class="gstat" id="gstat"></span>
      <button class="btn ghost small" data-gact="help" aria-label="How to play">❓</button><button class="btn ghost small" data-gact="pause" aria-label="Pause">Ⅱ Pause</button></div>
    <div class="gstage crystalstage" id="gstage"${ART_FILES.includes('crystal_bg') ? ` style="background:linear-gradient(rgba(40,30,80,.25),rgba(40,30,80,.4)),url(art/crystal_bg.webp) center/cover"` : ''}><div class="crystal" id="crystal"></div><div class="gover" id="gover"></div></div></div>`;
  if (g.id === 'music') return `<div class="gwrap game-music"><div class="ghud2"><span class="gtitle">${def.e} ${esc(lay.name)} <small>${mode[1]} ${mode[2]}</small></span><span class="gstat" id="gstat"></span>
      <button class="btn ghost small" data-gact="help" aria-label="How to play">❓</button><button class="btn ghost small" data-gact="pause" aria-label="Pause">Ⅱ Pause</button></div>
    <div class="gstage musicstage" id="gstage"${ART_FILES.includes('music_bg') ? ` style="background:linear-gradient(rgba(255,248,236,.55),rgba(255,248,236,.75)),url(art/music_bg.webp) center/cover"` : ''}><div class="music" id="music"></div><div class="gover" id="gover"></div></div></div>`;
  if (g.id === 'treasure') return `<div class="gwrap game-treasure"><div class="ghud2"><span class="gtitle">${def.e} ${esc(lay.name)} <small>${mode[1]} ${mode[2]}</small></span><span class="gstat" id="gstat"></span>
      <button class="btn ghost small" data-gact="help" aria-label="How to play">❓</button><button class="btn ghost small" data-gact="pause" aria-label="Pause">Ⅱ Pause</button></div>
    <div class="gstage huntstage" id="gstage"><div class="hunt" id="hunt"></div><div class="gover" id="gover"></div></div></div>`;
  if (g.id === 'cafe') return `<div class="gwrap game-cafe"><div class="ghud2"><span class="gtitle">${def.e} ${esc(lay.name)} <small>${mode[1]} ${mode[2]}</small></span><span class="gstat" id="gstat"></span>
      <button class="btn ghost small" data-gact="help" aria-label="How to play">❓</button><button class="btn ghost small" data-gact="pause" aria-label="Pause">Ⅱ Pause</button></div>
    <div class="gstage cafestage" id="gstage"${ART_FILES.includes('cafe_bg') ? ` style="background:linear-gradient(rgba(255,248,236,.78),rgba(255,248,236,.86)),url(art/cafe_bg.webp) center/cover"` : ''}><div class="cafe" id="cafe"></div><div class="gover" id="gover"></div></div></div>`;
  const ctl = g.id === 'forestdash'
    ? `<button class="btn amber bigjump" data-gact="jump" aria-label="Jump (or press Space)">⬆️ JUMP</button>`
    : `<div class="bubctl"><button class="btn ghost" data-gact="left" aria-label="Aim left">◀</button><button class="btn amber" data-gact="fire" aria-label="Launch the bubble (or press Space)">🫧 Launch</button><button class="btn ghost" data-gact="right" aria-label="Aim right">▶</button><button class="btn ghost" data-gact="swap" aria-label="Swap with the next bubble" title="Swap">🔄</button>${g.mode !== 'guardian' ? '<button class="btn ghost" data-gact="hint" aria-label="Help me aim" title="Help me aim">✨</button>' : ''}</div>`;
  return `<div class="gwrap game-${g.id}"><div class="ghud2"><span class="gtitle">${def.e} ${esc(lay.name)} <small>${mode[1]} ${mode[2]}</small></span><span class="gstat" id="gstat" aria-live="off"></span>
      <button class="btn ghost small" data-gact="help" aria-label="How to play">❓</button><button class="btn ghost small" data-gact="pause" aria-label="Pause">Ⅱ Pause</button></div>
    <div class="gstage" id="gstage"><canvas id="gcv" role="img" aria-label="${esc(def.name)} play area"></canvas><div class="gover" id="gover"></div></div>
    <div class="gctl">${ctl}</div></div>`;
}
// Overlay cards (tutorial, pause, results) inside the play area.
function gOverlay(html) { const o = $('#gover'); if (!o) return; o.innerHTML = html ? `<div class="gcardo" role="dialog" aria-modal="false">${html}</div>` : ''; o.classList.toggle('on', !!html); const b = o.querySelector('button'); if (b) try { b.focus({ preventScroll: true }); } catch (e) { } }
const HOWTO = {
  forestdash: [['⬆️', 'Tap JUMP (or press Space, or tap the picture) to hop.'], ['🪵', 'Hop over logs and onto tree stumps.'], ['🍄', 'Mushrooms bounce you up high. Grab the ⭐ stars!'], ['🚩', 'Flags save your place. Reach the finish!']],
  crystal: [['👆', 'Tap a crystal, then the one next to it to swap them (or swipe).'], ['💎', 'Line up 3 or more with the same symbol to clear them.'], ['⇔', 'Line up 4 for a line crystal, 5 for a burst crystal!'], ['🧊', 'Do what the goal says: collect crystals or crack all the ice.']],
  music: [['👂', 'Mochi plays a little tune. Watch the lights and listen.'], ['👆', 'Then tap the same pads in the same order.'], ['🔁', 'Oops? Mochi plays it again. Tap 👂 any time to hear it again.'], ['🎉', 'Each part gets a little longer. Play the whole song!']],
  treasure: [['📜', 'Look at the list: those are the things to find.'], ['🔍', 'Tap a thing in the picture when you spot it.'], ['🍃', 'Some are peeking out from behind leaves and grass!'], ['✨', 'Stuck? Tap Hint for a clue.']],
  cafe: [['🐰', 'A forest friend orders a dish. Look at the picture!'], ['🧺', 'Tap the glowing foods to put them in the bowl.'], ['🥄', 'Then cut, pour to the line, stir, bake or decorate, one step at a time.'], ['🍽️', 'Serve it and make your friend happy!']],
  bubblemagic: [['👆', 'Point where to shoot: touch the picture, or use ◀ ▶.'], ['🫧', 'Tap Launch (or lift your finger). Bubbles bounce off the sides.'], ['★', 'Join 3 or more with the same symbol to pop them.'], ['🐰', 'Pop the bubbles holding forest babies to rescue them all!']],
};
function showHowTo(first) {
  if (!PG) return; PG.paused = true;
  gOverlay(`<h3>${first ? 'How to play' : '❓ How to play'}</h3><ol class="howto">${HOWTO[PG.id].map(([e, t]) => `<li><span aria-hidden="true">${e}</span>${esc(t)}</li>`).join('')}</ol>
    <div class="row center"><button class="btn" data-gact="resume">${first ? "▶ Let's go!" : '▶ Keep playing'}</button></div>`);
  speak(HOWTO[PG.id].map(x => x[1]).join(' '));
}
function pauseGame() {
  if (!gameRunning() || PG.paused) return; PG.paused = true; stopSpeech();
  gOverlay(`<h3>Ⅱ Paused</h3><div class="pausebtns"><button class="btn" data-gact="resume">▶ Keep playing</button><button class="btn ghost" data-gact="restart">🔁 Start over</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button></div>`);
}
function resumeGame() { if (!PG || PG.over) return; PG.paused = false; PG.last = 0; gOverlay(''); if (PG.id === 'music') musicPlay(); } // music: hear the part again from the start
function showResults(lines, rec, btns) {
  const badges = rec ? [rec.bestScore && '🏆 New best!', rec.bestTime && '⏱️ Fastest yet!', rec.bestShots && '🎯 Fewest shots yet!', rec.unlocked && `🔓 ${PLAY_MODES.find(m => m[0] === rec.unlocked)[2]} mode is open!`].filter(Boolean) : [];
  gOverlay(`${lines}${PG && PG.changes ? careChips(PG.changes) : ''}${badges.length ? `<p class="gbadges">${badges.join('<br>')}</p>` : ''}<div class="pausebtns">${btns}</div>`);
}
// Finishing a game counts as playing with Mochi (the usual daily care XP; no coins or tickets).
function gameDone(id, mode, stats) {
  const rec = recordPlay(S, id, mode, stats), care = careAction(S, 'play');
  save(); checkTrophies(); if (PG) PG.changes = care.changes;
  return { rec, xp: care.ok ? care.xp : 0 };
}

// ---- shared loop: fixed physics steps, paused while hidden or paused, stops when the session changes ----
function gameLoop(step, draw) {
  const frame = ts => {
    if (!PG || PG.dead) return;
    if (PG.sid !== M.sid || cur.screen !== 'pet' || M.view !== 'game') return stopPlay();
    if (!PG.last || PG.paused || isHidden()) PG.last = ts;
    const dt = Math.min(0.1, (ts - PG.last) / 1000); PG.last = ts;
    if (!PG.paused && !PG.over && !isHidden()) step(dt);
    draw(); PG.raf = requestAnimationFrame(frame);
  };
  PG.raf = requestAnimationFrame(frame);
}
function fitCanvas(cv) {
  const st = $('#gstage'); if (!st || !cv) return { W: 1, H: 1 };
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(200, st.clientWidth), H = Math.max(160, st.clientHeight);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return { W, H, x };
}
const imgCache = {};
function artImage(name) { // an art/<name>.webp image, or null while missing/loading (callers draw a fallback)
  if (!ART_FILES.includes(name)) return null;
  if (!imgCache[name]) { const im = new Image(); im.src = `art/${name}.webp`; imgCache[name] = im; }
  const im = imgCache[name]; return im.complete && im.naturalWidth ? im : null;
}
let mochiSprite = null, mochiSpriteKey = '';
function mochiImage() { // Mochi as drawn in the rooms (form, fur and clothes), cached as an image
  const key = JSON.stringify([currentForm(S.pet).id, S.pet.color, S.pet.wear]);
  if (key !== mochiSpriteKey && typeof figureSvgString === 'function' && hasMochiArt()) {
    mochiSpriteKey = key; const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(figureSvgString(S.pet, 'happy')); mochiSprite = im;
  }
  return mochiSprite && mochiSprite.complete && mochiSprite.naturalWidth ? mochiSprite : null;
}
function drawStar(x, cx, cy, r, fill = '#f7c948') {
  x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = Math.max(1, r * 0.18); x.strokeStyle = '#b8862a'; x.stroke();
}
// Draw a picture at its own proportions, w wide, standing on `bottom`.
function sprite(x, im, left, bottom, w) { const h = w * im.naturalHeight / im.naturalWidth; x.drawImage(im, left, bottom - h, w, h); return h; }
// Three-slice: the ends keep their shape and the middle stretches, so a stump can be any width.
function sprite3(x, im, left, top, w, h) {
  const iw = im.naturalWidth, ih = im.naturalHeight, cap = Math.min(w / 2, h * (iw * 0.3) / ih), sc = iw * 0.3;
  x.drawImage(im, 0, 0, sc, ih, left, top, cap, h); x.drawImage(im, iw - sc, 0, sc, ih, left + w - cap, top, cap, h);
  if (w > cap * 2) x.drawImage(im, sc, 0, iw - sc * 2, ih, left + cap - 0.5, top, w - cap * 2 + 1, h);
}
const rrect = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

// ================= Forest Dash =================
function startDash() {
  const g = M.game, c = makeCourse(g.layout, g.mode, Date.now() % 100000 + 1);
  PG = { id: 'forestdash', mode: g.mode, sid: M.sid, c, st: dashStart(c), paused: false, over: false, acc: 0, jump: false, fx: [], hudT: 0, cam: 0 };
  const L = DASH_LAYOUTS[c.layout];
  const step = dt => {
    PG.acc += dt;
    while (PG.acc >= DASH.step) {
      dashStep(c, PG.st, { jump: PG.jump }, DASH.step); PG.jump = false; PG.acc -= DASH.step;
      for (const ev of PG.st.events) dashEvent(ev);
      if (PG.st.done) return dashFinish();
    }
    PG.hudT -= dt; if (PG.hudT <= 0) { PG.hudT = 0.15; const s = $('#gstat'); if (s) s.innerHTML = `⭐ ${PG.st.got.size}/${c.stars.length} <span class="gprog"><i style="width:${Math.min(100, PG.st.x / c.finish * 100)}%"></i></span>`; }
  };
  const draw = () => {
    const { W, H, x } = fitCanvas($('#gcv')); if (!x) return;
    const U = Math.min(H / 7, W / 8), gy = H - U * 1.3, st = PG.st, calmish = calm();
    PG.cam += ((st.x - W / U * 0.28) - PG.cam) * (calmish ? 1 : 0.25); const cam = Math.max(0, PG.cam);
    const sx = wx => (wx - cam) * U, sy = wy => gy - wy * U;
    // sky and scenery (parallax)
    const bg = artImage('dash_bg');
    if (bg) { // every other copy is mirrored, so the scenery repeats without a seam
      const bw = H * bg.naturalWidth / bg.naturalHeight, scroll = cam * U * 0.3, first = Math.floor(scroll / bw);
      for (let i = first, k = first * bw - scroll; k < W; i++, k += bw) { if (i % 2) { x.save(); x.translate(k + bw, 0); x.scale(-1, 1); x.drawImage(bg, 0, 0, bw, H); x.restore(); } else x.drawImage(bg, k, 0, bw, H); } }
    else { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, L.sky[0]); gr.addColorStop(1, L.sky[1]); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(120,180,110,.45)'; for (let k = -1; k < W / (U * 6) + 2; k++) { const hx = k * U * 6 - ((cam * U * 0.3) % (U * 6)); x.beginPath(); x.ellipse(hx, gy, U * 4, U * 2.2, 0, Math.PI, 0); x.fill(); } }
    // ground with gaps (a little creek)
    x.fillStyle = L.ground; let gx = sx(cam - 1);
    const gaps = c.gaps.filter(gp => sx(gp.x + gp.w) > 0 && sx(gp.x) < W);
    for (const gp of gaps) { x.fillRect(gx, gy, sx(gp.x) - gx, H - gy); x.fillStyle = '#7cc3e6'; x.fillRect(sx(gp.x), gy + U * 0.35, gp.w * U, H - gy); x.fillStyle = L.ground; gx = sx(gp.x + gp.w); }
    x.fillRect(gx, gy, W - gx + 1, H - gy); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, gy, W, U * 0.12);
    const vis = o => sx(o.x + (o.w || 1)) > -U && sx(o.x) < W + U;
    // checkpoints and finish
    for (const cp of c.checkpoints) if (vis({ x: cp, w: 1 })) { const fl = artImage('dash_flag'), on = st.cp >= cp;
      if (fl) { const fh = U * 1.9; x.drawImage(fl, sx(cp) - U * 0.2, sy(0) - fh, fh * fl.naturalWidth / fl.naturalHeight, fh); } else { x.fillStyle = '#6b5a4a'; x.fillRect(sx(cp), sy(1.8), U * 0.12, U * 1.8); x.fillStyle = on ? '#f08aa8' : '#ddd'; x.beginPath(); x.moveTo(sx(cp) + U * 0.12, sy(1.8)); x.lineTo(sx(cp) + U * 0.9, sy(1.55)); x.lineTo(sx(cp) + U * 0.12, sy(1.3)); x.fill(); }
      if (on) drawStar(x, sx(cp) + U * 0.5, sy(2.2), U * 0.18, '#ffe27a'); }
    if (vis({ x: c.finish, w: 2 })) { const fx0 = sx(c.finish); x.fillStyle = '#8a6a4a'; x.fillRect(fx0, sy(3), U * 0.18, U * 3); x.fillRect(fx0 + U * 2, sy(3), U * 0.18, U * 3);
      for (let k = 0; k < 6; k++) { x.fillStyle = k % 2 ? '#fff' : '#f08aa8'; x.fillRect(fx0 + k * U * 0.36, sy(3), U * 0.36, U * 0.45); } drawStar(x, fx0 + U * 1.1, sy(3.5), U * 0.35); }
    // stumps, logs, mushrooms
    const stumpI = artImage('dash_stump'), logI = artImage('dash_log'), mushI = artImage('dash_mushroom');
    for (const o of c.solids) if (vis(o)) { if (stumpI) sprite3(x, stumpI, sx(o.x) - U * 0.06, sy(o.h) - U * 0.12, o.w * U + U * 0.12, o.h * U + U * 0.2); else { x.fillStyle = '#a07650'; rrect(x, sx(o.x), sy(o.h), o.w * U, o.h * U + 2, U * 0.12); x.fill(); x.fillStyle = '#d9b48a'; rrect(x, sx(o.x), sy(o.h), o.w * U, U * 0.25, U * 0.12); x.fill(); } }
    for (const o of c.logs) if (vis(o)) { if (logI) { const lh = (o.h + 0.15) * U, lw = lh * logI.naturalWidth / logI.naturalHeight; x.drawImage(logI, sx(o.x + o.w / 2) - lw / 2, sy(0) - lh + U * 0.05, lw, lh); } else { x.fillStyle = '#9b6b43'; rrect(x, sx(o.x), sy(o.h), o.w * U, o.h * U, U * 0.2); x.fill(); x.fillStyle = '#e2c08f'; x.beginPath(); x.ellipse(sx(o.x) + o.w * U * 0.5, sy(o.h) + U * 0.18, o.w * U * 0.32, U * 0.12, 0, 0, 7); x.fill(); } }
    for (const o of c.mush) if (vis(o)) { if (mushI) sprite(x, mushI, sx(o.x) - U * 0.15, sy(0) + U * 0.05, o.w * U + U * 0.3); else { x.fillStyle = '#fff3e0'; x.fillRect(sx(o.x) + o.w * U * 0.35, sy(o.h), o.w * U * 0.3, o.h * U); x.fillStyle = '#e8545a'; x.beginPath(); x.ellipse(sx(o.x) + o.w * U / 2, sy(o.h), o.w * U * 0.6, U * 0.5, 0, Math.PI, 0); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(sx(o.x) + o.w * U * 0.35, sy(o.h) - U * 0.25, U * 0.09, 0, 7); x.arc(sx(o.x) + o.w * U * 0.7, sy(o.h) - U * 0.2, U * 0.08, 0, 7); x.fill(); } }
    // stars
    const starI = artImage('dash_star'), t = performance.now() / 1000;
    c.stars.forEach((s, i) => { if (st.got.has(i) || !vis({ x: s.x - 0.5, w: 1 })) return; const bob = calmish ? 0 : Math.sin(t * 3 + i) * 0.06;
      if (starI) x.drawImage(starI, sx(s.x) - U * 0.32, sy(s.y + bob) - U * 0.32, U * 0.64, U * 0.64); else drawStar(x, sx(s.x), sy(s.y + bob), U * 0.3); });
    // Mochi
    const mi = mochiImage(), mw = U * 1.35, mx = sx(st.x + DASH.w / 2), my = sy(st.y);
    x.save(); x.translate(mx, my);
    if (!calmish) { if (!st.grounded) x.rotate(Math.max(-0.25, Math.min(0.25, -st.vy * 0.02))); else x.translate(0, -Math.abs(Math.sin(st.t * 12)) * U * 0.06); }
    if (st.stun > 0 && Math.floor(st.t * 10) % 2) x.globalAlpha = 0.55;
    if (mi) x.drawImage(mi, -mw / 2, -mw * 0.98, mw, mw); else { x.fillStyle = '#9edcc0'; x.beginPath(); x.ellipse(0, -U * 0.45, U * 0.45, U * 0.45, 0, 0, 7); x.fill(); x.fillStyle = '#5aa86a'; x.beginPath(); x.ellipse(0, -U * 0.98, U * 0.12, U * 0.22, 0.4, 0, 7); x.fill(); }
    x.restore();
    // sparkles
    PG.fx = PG.fx.filter(f => (f.t -= 1 / 60) > 0); for (const f of PG.fx) { x.globalAlpha = Math.max(0, f.t * 2); x.font = `${U * 0.5}px sans-serif`; x.fillText(f.e, sx(f.x), sy(f.y + (0.5 - f.t))); x.globalAlpha = 1; }
    // gentle hint for the first obstacles of a Sprout run
    if (PG.mode === 'sprout' && PG.st.x < 40 && !PG.over) { const th = dashThreat(c, st); if (th && th.d >= 0 && th.d < dashJumpLead(th.h - st.y, c.speed) + 1.2) { x.font = `bold ${U * 0.42}px system-ui, sans-serif`; x.fillStyle = '#2f2540'; x.textAlign = 'center'; x.fillText('Jump!', mx, sy(st.y + 2.1)); x.textAlign = 'start'; } }
  };
  gameLoop(step, draw);
  if (M.game.tutorial) showHowTo(true);
}
function dashEvent(ev) {
  const st = PG.st;
  if (ev === 'star') { SFX.pop(); PG.fx.push({ e: '✨', x: st.x + 0.4, y: st.y + 1.2, t: 0.5 }); }
  if (ev === 'jump') SFX.tap();
  if (ev === 'boing') { SFX.pop(); PG.fx.push({ e: '🎵', x: st.x, y: st.y + 1, t: 0.5 }); }
  if (ev === 'checkpoint') { SFX.good(); PG.fx.push({ e: '🚩', x: st.x + 0.3, y: st.y + 1.6, t: 0.6 }); }
  if (ev === 'bump' || ev === 'fall') { SFX.tap(); if (PG.mode !== 'sprout') mochiSayGame(ev === 'fall' ? 'Splash! Back to the flag.' : 'Oops! Back to the flag.'); }
}
function mochiSayGame(t) { const s = $('#gstat'); speak(t); if (s) { s.setAttribute('aria-live', 'polite'); setTimeout(() => s && s.setAttribute('aria-live', 'off'), 1500); } }
function dashFinish() {
  const { c, st } = PG; PG.over = true; SFX.win(); if (!calm() && typeof confetti === 'function') confetti();
  const rating = dashRating(c, st), { rec, xp } = gameDone('forestdash', PG.mode, { score: st.got.size, time: st.t * 1000 });
  showResults(`<h3>🏁 You made it!</h3><p class="grate" aria-label="${rating} of 3 stars">${'★'.repeat(rating)}${'☆'.repeat(3 - rating)}</p>
    <p>⭐ ${st.got.size} of ${c.stars.length} stars · ⏱️ ${st.t.toFixed(0)} s${st.bumps + st.falls ? ` · ${st.bumps + st.falls} oops` : ' · no bumps!'}${xp ? `<br>💚 +${xp} friendship XP` : ''}</p>`, rec,
    `<button class="btn" data-gact="again">🔁 Play again</button><button class="btn amber" data-gact="next">➡️ Next course</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`);
  speak(`You made it! You got ${st.got.size} stars!`);
}

// ================= Bubble Magic =================
const BKIND = t => BUB.kinds[t] || ['rainbow', '✦', '#fff'];
function startBubbles() {
  const g = M.game, seed = Date.now() % 100000 + 1, bd = makeBoard(g.layout, g.mode, seed), rnd = bubRng(seed + 7);
  PG = { id: 'bubblemagic', mode: g.mode, sid: M.sid, bd, rnd, angle: 0, cur: nextKind(bd, rnd), next: nextKind(bd, rnd), curRainbow: false, flying: null, anims: [], paused: false, over: false, aiming: false, layout: g.layout };
  const cv = $('#gcv');
  const geo = (W, H) => { const U = Math.min(W / (BUB.cols + 0.5), H / (BUB.lose * BUB.rowH + 2.6)), ox = (W - U * (BUB.cols + 0.5)) / 2; return { U, ox, oy: U * 0.15 }; };
  PG.geo = geo;
  const step = dt => {
    if (PG.flying) {
      const f = PG.flying; f.d += dt * 28;
      while (f.seg < f.path.length - 1 && f.d >= f.lens[f.seg]) { f.d -= f.lens[f.seg]; f.seg++; }
      if (f.seg >= f.path.length - 1) { PG.flying = null; landBubble(f); }
    }
    PG.anims = PG.anims.filter(a => (a.t += dt) < a.life);
  };
  const draw = () => {
    const { W, H, x } = fitCanvas($('#gcv')); if (!x) return;
    const { U, ox, oy } = geo(W, H), bd = PG.bd, P = (ux, uy) => [ox + ux * U, oy + uy * U];
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, ['#dff3e4', '#d9ecff', '#efe2cf'][PG.layout]); gr.addColorStop(1, '#fdf6e8'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = '#8a6a4a'; x.fillRect(ox - U * 0.2, 0, U * (BUB.cols + 0.9), oy + U * 0.12); // the branch everything hangs from
    // danger line
    const [, ly] = P(0, BUB.lose * BUB.rowH + 0.05); x.setLineDash([U * 0.2, U * 0.2]); x.strokeStyle = bd.mode === 'sprout' ? 'rgba(90,150,90,.35)' : 'rgba(224,104,90,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(ox, ly); x.lineTo(ox + U * (BUB.cols + 0.5), ly); x.stroke(); x.setLineDash([]);
    bd.rows.forEach((row, r) => row.forEach((b, c) => { if (!b) return; const p = bubCenter(bd, r, c), [cx, cy] = P(p.x, p.y); drawBubble(x, cx, cy, U * 0.48, b); }));
    for (const a of PG.anims) { const k = a.t / a.life, [cx, cy] = P(a.x, a.y + (a.drop ? k * k * 6 : 0)); x.globalAlpha = 1 - k; drawBubble(x, cx, cy, U * 0.48 * (a.drop ? 1 : 1 + k * 0.6), a.b); x.globalAlpha = 1;
      if (a.b.c) { const [tx, ty] = P(a.x, a.y - k * 2); x.font = `${U * 0.6}px sans-serif`; x.textAlign = 'center'; x.fillText('💚', tx, ty); x.textAlign = 'start'; } }
    // aim guide
    const L0 = BUB_LAUNCH(), [lx, lyy] = P(L0.x, L0.y);
    if (!PG.flying && !PG.over) {
      const assist = BUB_MODES[bd.mode].assist, sh = traceShot(bd, PG.angle); let left = assist === 'full' ? 999 : assist === 'short' ? 3.5 : 1.4;
      x.fillStyle = 'rgba(60,50,90,.45)';
      for (let i = 0; i < sh.path.length - 1 && left > 0; i++) { const a = sh.path[i], b = sh.path[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y); for (let d = 0.4; d < len && left > 0; d += 0.45, left -= 0.45) { const [dx, dy] = P(a.x + (b.x - a.x) * d / len, a.y + (b.y - a.y) * d / len); x.beginPath(); x.arc(dx, dy, U * 0.07, 0, 7); x.fill(); } }
      if (assist === 'full' && sh.cell) { const p = bubCenter(bd, sh.cell[0], sh.cell[1]), [gx, gy] = P(p.x, p.y); x.globalAlpha = 0.35; drawBubble(x, gx, gy, U * 0.48, { t: PG.curRainbow ? -2 : PG.cur }); x.globalAlpha = 1; }
    }
    // launcher: Mochi, the current bubble and the next one
    const mi = mochiImage(); if (mi) x.drawImage(mi, lx - U * 2.6, lyy - U * 1.3, U * 1.9, U * 1.9);
    if (!PG.flying) drawBubble(x, lx, lyy, U * 0.48, { t: PG.curRainbow ? -2 : PG.cur });
    else { const f = PG.flying, a = f.path[f.seg], b = f.path[f.seg + 1], k = f.d / f.lens[f.seg], [fx, fy] = P(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k); drawBubble(x, fx, fy, U * 0.48, { t: f.rainbow ? -2 : f.t }); }
    drawBubble(x, lx + U * 2, lyy + U * 0.2, U * 0.32, { t: PG.bd.rainbow ? -2 : PG.next }); x.font = `bold ${U * 0.28}px system-ui, sans-serif`; x.fillStyle = '#5a4870'; x.textAlign = 'center'; x.fillText('next', lx + U * 2, lyy + U * 0.75); x.textAlign = 'start';
  };
  PG.redrawHud = () => { const s = $('#gstat'), M2 = BUB_MODES[bd.mode]; if (s) s.innerHTML = `${bd.rescued.map(c2 => critterIcon(c2)).join('')}${'<span class="gslot">?</span>'.repeat(Math.max(0, bd.critters - bd.rescued.length))}${M2.shots ? ` · 🫧 ${M2.shots - bd.shots} left` : ''}`; };
  PG.redrawHud(); gameLoop(step, draw);
  // aiming by pointing at the picture; lifting the finger launches
  const aimAt = e => { const r = cv.getBoundingClientRect(), { U, ox, oy } = geo(r.width, r.height), L0 = BUB_LAUNCH(); const ux = (e.clientX - r.left - ox) / U, uy = (e.clientY - r.top - oy) / U; if (uy > L0.y - 0.3) return false; PG.angle = Math.max(-1.35, Math.min(1.35, Math.atan2(ux - L0.x, L0.y - uy))); return true; };
  cv.addEventListener('pointerdown', e => { if (!gameRunning() || PG.paused) return; e.preventDefault(); PG.aiming = aimAt(e); try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
  cv.addEventListener('pointermove', e => { if (PG && PG.aiming) aimAt(e); else if (PG && e.pointerType === 'mouse' && !PG.paused) aimAt(e); });
  cv.addEventListener('pointerup', e => { if (PG && PG.aiming) { PG.aiming = false; if (aimAt(e)) fireBubble(); } });
  cv.addEventListener('pointercancel', () => { if (PG) PG.aiming = false; });
  if (M.game.tutorial) showHowTo(true);
}
const critterIcon = c => { const em = (BUB_CRITTERS.find(z => z[0] === c) || [, '🐾'])[1]; return ART_FILES.includes('bub_' + c) ? `<img class="gcrit" src="art/bub_${c}.webp" alt="${c}">` : `<span class="gcrit" role="img" aria-label="${c}">${em}</span>`; };
function drawBubble(x, cx, cy, r, b) {
  if (b.s) { x.fillStyle = '#9a96a8'; x.beginPath(); x.arc(cx, cy, r * 0.95, 0, 7); x.fill(); x.strokeStyle = '#6d6880'; x.lineWidth = r * 0.12; x.stroke(); x.beginPath(); x.moveTo(cx - r * 0.4, cy - r * 0.2); x.lineTo(cx, cy + r * 0.1); x.lineTo(cx + r * 0.3, cy - r * 0.3); x.stroke(); return; }
  const k = b.t === -2 ? null : BKIND(b.t), crit = b.c;
  if (!k) { const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); ['#f7c948', '#f08aa8', '#b48ef0', '#6fb7ef', '#7cc77a'].forEach((c, i) => g.addColorStop(i / 4, c)); x.fillStyle = g; }
  else x.fillStyle = crit ? '#fffaf0' : k[2];
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  x.lineWidth = crit ? r * 0.22 : r * 0.1; x.strokeStyle = crit && k ? k[2] : 'rgba(47,37,64,.35)'; x.stroke();
  if (crit) {
    const im = artImage('bub_' + crit); if (im) x.drawImage(im, cx - r * 0.72, cy - r * 0.72, r * 1.44, r * 1.44);
    else { x.font = `${r * 1.05}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((BUB_CRITTERS.find(z => z[0] === crit) || [, '🐾'])[1], cx, cy + r * 0.05); }
    // its symbol on a little badge, so the kind never depends on color alone
    x.fillStyle = k[2]; x.beginPath(); x.arc(cx + r * 0.62, cy - r * 0.62, r * 0.36, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `bold ${r * 0.46}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k[1], cx + r * 0.62, cy - r * 0.6);
  } else { x.fillStyle = '#fff'; x.font = `bold ${r * 0.95}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k ? k[1] : '✦', cx, cy + r * 0.04); }
  x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.22, r * 0.13, -0.6, 0, 7); x.fill();
  x.textAlign = 'start'; x.textBaseline = 'alphabetic';
}
function fireBubble() {
  if (!gameRunning() || PG.paused || PG.flying || PG.id !== 'bubblemagic') return;
  const sh = traceShot(PG.bd, PG.angle); if (!sh.cell) return;
  const lens = []; for (let i = 0; i < sh.path.length - 1; i++) lens.push(Math.max(1e-6, Math.hypot(sh.path[i + 1].x - sh.path[i].x, sh.path[i + 1].y - sh.path[i].y)));
  PG.flying = { path: sh.path, lens, seg: 0, d: 0, cell: sh.cell, t: PG.cur, rainbow: PG.curRainbow }; SFX.tap();
}
function landBubble(f) {
  const bd = PG.bd, res = placeBubble(bd, f.cell, f.t, f.rainbow);
  for (const [r, c] of res.popped) { const p = bubCenter(bd, r, c); PG.anims.push({ x: p.x, y: p.y, b: { t: f.t }, t: 0, life: 0.3 }); }
  // popped/dropped cells are already empty; draw them from what was there (kind isn't needed for the fade)
  for (const [r, c] of res.dropped) { const p = bubCenter(bd, r, c); PG.anims.push({ x: p.x, y: p.y, b: { t: 0 }, t: 0, life: 0.6, drop: true }); }
  for (const cr of res.rescued) { const p = bubCenter(bd, 0, 3); PG.anims.push({ x: p.x, y: p.y + 4, b: { t: 0, c: cr }, t: 0, life: 0.9 }); }
  if (res.popped.length) SFX.pop(); if (res.rescued.length) { SFX.good(); speak(res.rescued.length > 1 ? 'You rescued them!' : `You rescued the ${res.rescued[0]}!`); }
  if (res.fizzled) speak('Fizz! Try aiming higher.');
  PG.curRainbow = false;
  if (bd.rainbow) { bd.rainbow = false; PG.cur = PG.next; PG.curRainbow = true; PG.next = nextKind(bd, PG.rnd); speak('A rainbow bubble! It matches anything.'); }
  else { PG.cur = PG.next; PG.next = nextKind(bd, PG.rnd); }
  if (!PG.curRainbow && !bd.rows.flat().some(b => b && !b.s && b.t === PG.cur)) PG.cur = nextKind(bd, PG.rnd);
  PG.redrawHud();
  if (res.won) return bubbleFinish(true);
  if (res.lost) return bubbleFinish(false);
}
function bubbleFinish(won) {
  const bd = PG.bd; PG.over = true;
  if (!won) { SFX.tap(); showResults(`<h3>🌿 So close!</h3><p>${bd.rows.slice(BUB.lose).some(r => r.some(Boolean)) ? 'The branches reached the line.' : 'Out of bubbles.'} You rescued ${bd.rescued.length} of ${bd.critters}. Try again?</p>`, null,
    `<button class="btn" data-gact="again">🔁 Try again</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`); speak('So close! Try again?'); return; }
  SFX.win(); if (!calm() && typeof confetti === 'function') confetti();
  const rating = 1 + (bd.shots <= bd.critters * 9 ? 1 : 0) + (bd.shots <= bd.critters * 5 ? 1 : 0);
  const { rec, xp } = gameDone('bubblemagic', PG.mode, { score: rating, shots: bd.shots });
  showResults(`<h3>🎉 Everyone is safe!</h3><p class="grate" aria-label="${rating} of 3 stars">${'★'.repeat(rating)}${'☆'.repeat(3 - rating)}</p><p>${bd.rescued.map(critterIcon).join('')}<br>🫧 ${bd.shots} shots${xp ? `<br>💚 +${xp} friendship XP` : ''}</p>`, rec,
    `<button class="btn" data-gact="again">🔁 Play again</button><button class="btn amber" data-gact="next">➡️ Next board</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`);
  speak('Hooray! Everyone is safe!');
}

// ---- input ----
function gameAction(a) {
  if (!PG) return;
  if (a === 'pause') return PG.paused ? resumeGame() : pauseGame();
  if (a === 'hhint') return huntHintShow();
  if (a === 'chint') return crystalShowHint(false);
  if (a === 'mreplay') { if (PG.id === 'music' && !PG.paused && !PG.over && !PG.listening) musicPlay(); return; }
  if (a === 'resume') return resumeGame();
  if (a === 'help') { if (!PG.over) showHowTo(false); return; }
  if (a === 'restart' || a === 'again') { const g = M.game; g.tutorial = false; return startGame(g.id, g.mode, g.layout); }
  if (a === 'next') { const g = M.game; return startGame(g.id, g.mode, g.layout + 1); }
  if (!gameRunning() || PG.paused) return;
  if (a === 'jump' && PG.id === 'forestdash') PG.jump = true;
  if (PG.id === 'bubblemagic') {
    if (a === 'left') PG.angle = Math.max(-1.35, PG.angle - 0.07);
    if (a === 'right') PG.angle = Math.min(1.35, PG.angle + 0.07);
    if (a === 'fire') fireBubble();
    if (a === 'swap' && !PG.flying && !PG.curRainbow) { [PG.cur, PG.next] = [PG.next, PG.cur]; SFX.tap(); }
    if (a === 'hint' && !PG.flying) { PG.angle = bestAim(PG.bd, PG.cur).angle; SFX.tap(); }
  }
}
// The jump button reacts on touch-down (no click delay); other buttons go through the normal click handler.
document.addEventListener('pointerdown', e => {
  if (cur.screen !== 'pet' || M.view !== 'game' || !PG) return;
  const b = e.target.closest && e.target.closest('[data-gact="jump"]'); if (b) { e.preventDefault(); gameAction('jump'); return; }
  if (PG.id === 'forestdash' && e.target.id === 'gcv') { e.preventDefault(); gameAction('jump'); }
});
document.addEventListener('keydown', e => {
  if (cur.screen !== 'pet' || M.view !== 'game' || !PG || e.target.matches('input, textarea, select')) return;
  const k = e.key;
  if (k === 'Escape' || k === 'p' || k === 'P') { gameAction('pause'); e.preventDefault(); return; }
  if (PG.id === 'forestdash' && (k === ' ' || k === 'ArrowUp' || k === 'w')) { if (!e.repeat) gameAction('jump'); e.preventDefault(); }
  if (PG.id === 'bubblemagic') { const m = { ArrowLeft: 'left', ArrowRight: 'right', ' ': 'fire', ArrowUp: 'fire', s: 'swap' }[k]; if (m) { gameAction(m); e.preventDefault(); } }
});
document.addEventListener('visibilitychange', () => { if (isHidden() && gameRunning()) pauseGame(); });
function afterGameRender() { stopPlay(); if (M.game.id === 'forestdash') startDash(); else if (M.game.id === 'cafe') startCafe(); else if (M.game.id === 'treasure') startHunt(); else if (M.game.id === 'music') startMusic(); else if (M.game.id === 'crystal') startCrystal(); else startBubbles(); }

// ================= Mochi's Café =================
// A DOM game (no canvas): one customer at a time, one step at a time, every step with its own picture, words and voice.
const CAFE_ICONS = { gather: '🧺', slice: '🔪', pour: '🥛', stir: '🥄', bake: '♨️', decorate: '✨', serve: '🍽️' };
const critterName = c => ({ bunny: 'Bunny', hedgehog: 'Hedgehog', fox: 'Fox', owl: 'Owlet', squirrel: 'Squirrel' })[c] || 'Friend';
const ingrE = id => (COOK_INGREDIENTS.find(i => i.id === id) || { e: '❔' }).e, ingrN = id => (COOK_INGREDIENTS.find(i => i.id === id) || { name: id }).name;
const FRAC_SIGN = { 0.25: '¼', 0.5: '½', 0.75: '¾', 1: 'full' };
function startCafe() {
  const g = M.game, d = makeCafeDay(g.layout, g.mode, Date.now() % 100000 + 1);
  PG = { id: 'cafe', mode: g.mode, sid: M.sid, d, paused: false, over: false, pour: 0, holding: false, baking: false, ready: false, card: false, t0: performance.now(), pausedMs: 0 };
  Timers.every(() => { // pouring while the button is held (and the time clock for records)
    if (!PG || PG.id !== 'cafe' || PG.paused || PG.over || isHidden()) return;
    if (PG.holding && !PG.ready) { PG.pour = Math.min(1.12, PG.pour + 0.35 * 0.05); const c = $('#cupfill'); if (c) c.style.height = Math.min(100, PG.pour * 100) + '%'; if (PG.pour >= 1.1) { PG.holding = false; cafeSay('Whoa, it spilled! Tap Start over.'); } }
  }, 50);
  cafeDraw(true);
  if (g.tutorial) showHowTo(true);
}
function cafeSay(t) { const b = $('#cafemsg'); if (b) b.textContent = t; speak(t); }
function stepText(st, o) {
  const w = critterName(o.who);
  const item = st.item ? ingrN(st.item).toLowerCase() : '';
  return { gather: `Put the things for ${RECIPES.find(r => r.id === o.recipe).name} in the bowl.`, slice: `Cut the ${item} into ${st.n} pieces.`, pour: `Pour the milk ${FRACTION_NAMES[st.fill]} to the line.`, stir: `Stir ${st.n} times.`, bake: 'Bake it in the oven!', decorate: `Put ${st.n} ${item} on top.`, serve: `Give it to ${w}!` }[st.k];
}
function cafeDraw(say) {
  const box = $('#cafe'); if (!box || !PG) return; const d = PG.d, o = cafeOrder(d); if (!o) return;
  const st = cafeStep(d), r = RECIPES.find(x => x.id === o.recipe), face = ART_FILES.includes('bub_' + o.who) ? `<img class="cfface" src="art/bub_${o.who}.webp" alt="">` : `<span class="cfface emo">${(BUB_CRITTERS.find(c => c[0] === o.who) || [, '🐾'])[1]}</span>`;
  const queue = d.orders.map((q, i) => `<span class="cq ${i < d.at ? 'done' : i === d.at ? 'now' : ''}" aria-hidden="true">${i < d.at ? '💚' : (BUB_CRITTERS.find(c => c[0] === q.who) || [, '🐾'])[1]}</span>`).join('');
  const steps = o.steps.map((s, i) => `<span class="cstep ${i < d.step ? 'done' : i === d.step ? 'now' : ''}" title="${s.k}">${i < d.step ? '✔' : CAFE_ICONS[s.k]}</span>`).join('');
  let work = '';
  const next = PG.ready ? `<button class="btn amber cnext" data-cact="next">${st.k === 'serve' ? (d.at + 1 >= d.orders.length ? '🎉 Finish' : '➡️ Next friend') : '✔ Next step'}</button>` : '';
  if (st.k === 'gather') {
    const showNeed = CAFE_MODES[d.mode].glow || PG.card;
    const need = Object.entries(o.items).map(([id, n]) => { const g = d.got[id] || 0; return `<span class="cneed ${g >= n ? 'ok' : ''}">${ingrE(id)} ${g}/${n}${g >= n ? ' ✓' : ''}</span>`; }).join('');
    const bowl = Object.entries(d.got).flatMap(([id, n]) => Array(n).fill(ingrE(id))).join('');
    work = `<div class="crow">${showNeed ? `<div class="cneeds" aria-label="You need">${need}</div>` : `<button class="btn ghost small" data-cact="card">📖 Recipe card</button>`}<div class="cbowl" aria-label="In the bowl">${bowl || '<small>bowl</small>'}</div></div>
      <div class="cshelf" role="group" aria-label="Pantry">${COOK_INGREDIENTS.map(i => `<button class="cing ${showNeed && o.items[i.id] && (d.got[i.id] || 0) < o.items[i.id] ? 'glow' : ''}" data-cing="${i.id}" ${PG.ready ? 'disabled' : ''}><span>${i.e}</span><small>${esc(i.name)}</small></button>`).join('')}</div>`;
  } else if (st.k === 'slice') {
    const cuts = d.progress, pieces = cuts + 1;
    work = `<button class="cbig cslice" data-cact="tap" aria-label="Cut (${pieces} of ${st.n} pieces)" ${PG.ready ? 'disabled' : ''}><span class="cfood">${ingrE(st.item)}</span>${Array.from({ length: cuts }, (_, k) => `<i class="ccut" style="left:${(k + 1) * 100 / st.n}%"></i>`).join('')}</button><p class="ccount">${pieces} of ${st.n} pieces</p>`;
  } else if (st.k === 'pour') {
    work = `<div class="crow cpourrow"><div class="ccup" aria-label="Cup, filled ${Math.round(Math.min(1, PG.pour) * 100)} percent; the line is at ${FRAC_SIGN[st.fill]}"><i id="cupfill" style="height:${Math.min(100, PG.pour * 100)}%"></i><b class="cline" style="bottom:${st.fill * 100}%"><span>${FRAC_SIGN[st.fill]}</span></b></div>
      <div class="cpourbtns"><button class="btn" data-cact="pour" ${PG.ready ? 'disabled' : ''}>🥛 Hold to pour</button><button class="btn ghost" data-cact="drop" ${PG.ready ? 'disabled' : ''}>💧 A little</button><button class="btn ghost" data-cact="empty" ${PG.ready ? 'disabled' : ''}>↺ Start over</button><button class="btn amber" data-cact="check" ${PG.ready ? 'disabled' : ''}>✔ Done pouring</button></div></div>`;
  } else if (st.k === 'stir') {
    work = `<div class="cbig cstir" id="cstir" role="img" aria-label="Bowl: stir around with your finger">🥣<span class="cspoon" style="transform:rotate(${d.progress * 90}deg)">🥄</span></div><p class="ccount">${d.progress} of ${st.n} stirs</p><button class="btn" data-cact="tap" ${PG.ready ? 'disabled' : ''}>🥄 Stir</button>`;
  } else if (st.k === 'bake') {
    work = `<div class="cbig coven ${PG.baking ? 'hot' : ''}" role="img" aria-label="Oven">🔲<span>${PG.ready ? '🧁' : PG.baking ? '♨️' : ''}</span></div><button class="btn" data-cact="bake" ${PG.baking || PG.ready ? 'disabled' : ''}>♨️ Bake!</button>`;
  } else if (st.k === 'decorate') {
    const spots = Array.from({ length: st.n }, (_, k) => { const a = k / st.n * Math.PI * 2, on = k < d.progress; return `<button class="cspot ${on ? 'on' : ''}" data-cact="tap" style="left:${50 + Math.cos(a) * 30}%;top:${50 + Math.sin(a) * 30}%" aria-label="Topping spot ${k + 1}" ${on || PG.ready ? 'disabled' : ''}>${on ? ingrE(st.item) : '＋'}</button>`; }).join('');
    work = `<div class="cplate">${dishPic(r, 'dishpic cdish')}${spots}</div><p class="ccount">${d.progress} of ${st.n} ${ingrE(st.item)}</p>`;
  } else {
    work = `<div class="cserve">${dishPic(r, 'dishpic big')}</div>${PG.ready ? '' : `<button class="btn amber" data-cact="serve">🍽️ Give it to ${critterName(o.who)}</button>`}`;
  }
  box.innerHTML = `<div class="cafetop"><div class="cfriend">${face}<div class="cbubble"><b>${esc(r.name)}, please!</b>${dishPic(r, 'dishpic csmall')}</div></div><div class="cqueue" aria-label="Customer ${d.at + 1} of ${d.orders.length}">${queue}</div></div>
    <div class="csteps" aria-label="Step ${d.step + 1} of ${o.steps.length}">${steps}</div><p class="cmsg" id="cafemsg" aria-live="polite">${esc(stepText(st, o))}</p>
    <div class="cwork">${work}</div>${next}`;
  const s = $('#gstat'); if (s) s.textContent = `${d.at + 1}/${d.orders.length} friends`;
  if (say) speak(stepText(st, o));
  if (st.k === 'stir') bindStir();
}
function bindStir(cb, sel = '#cstir') { // circular stirring: every full turn of a finger around the bowl counts as one stir
  const el = $(sel); const busy = () => cb ? false : (!PG || PG.paused || PG.ready); if (!el) return; let last = null, acc = 0;
  const ang = e => { const r = el.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  el.addEventListener('pointerdown', e => { if (busy()) return; last = ang(e); acc = 0; try { el.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (last === null || busy()) return; let a = ang(e), da = a - last; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; acc += Math.abs(da); last = a;
    const sp = el.querySelector('.cspoon'); if (sp) sp.style.transform = `rotate(${a * 180 / Math.PI + 90}deg)`;
    if (acc >= Math.PI * 2) { acc -= Math.PI * 2; cb ? cb() : cafeAction('tap'); } });
  ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, () => { last = null; }));
}
function cafeAction(a, t) {
  if (!PG || PG.id !== 'cafe' || PG.over || PG.paused) return;
  const d = PG.d, st = cafeStep(d), o = cafeOrder(d); if (!st) return;
  if (a === 'next' && PG.ready) {
    PG.ready = false; PG.pour = 0; PG.card = false; PG.baking = false;
    const r = cafeNext(d); if (r === 'day') return cafeFinish();
    SFX.tap(); return cafeDraw(true);
  }
  if (PG.ready) return;
  const done = () => { PG.ready = true; SFX.good(); cafeDraw(false); };
  if (a === 'ing' && st.k === 'gather') {
    const id = t.dataset.cing, res = cafeGather(d, id);
    if (res === 'wrong') { SFX.tap(); cafeSay(`Hmm, no ${ingrN(id).toLowerCase()} in this one. ${CAFE_MODES[d.mode].glow ? 'Look for the glowing ones!' : 'Tap 📖 Recipe card for help.'}`); return; }
    if (res === 'enough') { cafeSay(`That's enough ${ingrN(id).toLowerCase()}!`); return; }
    SFX.pop(); speak(ingrN(id)); if (res === 'done') { cafeSay('All in the bowl!'); return done(); } return cafeDraw(false);
  }
  if (a === 'card') { PG.card = true; SFX.tap(); return cafeDraw(false); }
  if (a === 'tap' && ['slice', 'stir', 'decorate'].includes(st.k)) { SFX.pop(); if (cafeTap(d)) { cafeSay({ slice: 'Nice cutting!', stir: 'All mixed!', decorate: 'So pretty!' }[st.k]); return done(); } if (st.k === 'stir' && $('#cstir')) { const n = $('#cafe .ccount'); if (n) n.textContent = `${d.progress} of ${st.n} stirs`; return; } return cafeDraw(false); }
  if (st.k === 'pour') {
    if (a === 'drop') { PG.pour = Math.min(1.12, PG.pour + 1 / 16); SFX.tap(); return cafeDraw(false); }
    if (a === 'empty') { PG.pour = 0; PG.holding = false; return cafeDraw(false); }
    if (a === 'check') {
      if (cafePourOk(st.fill, PG.pour)) { PG.pour = st.fill; cafeSay('Right on the line!'); return done(); }
      d.mistakes++; SFX.tap(); return cafeSay(PG.pour < st.fill ? 'A little more!' : 'Too much! Tap Start over.');
    }
  }
  if (a === 'bake' && st.k === 'bake' && !PG.baking) {
    PG.baking = true; SFX.tap(); cafeDraw(false); cafeSay('Into the warm oven…');
    const sid = M.sid; Timers.later(() => { if (!PG || PG.sid !== sid || PG.id !== 'cafe') return; PG.baking = false; cafeSay('Ding! All done!'); done(); }, calm() ? 600 : 1600);
  }
  if (a === 'serve' && st.k === 'serve') {
    PG.ready = true; SFX.win(); cafeDraw(false);
    cafeSay(`${R.pick(['Yum!', 'Mmm, delicious!', 'Thank you, Mochi!'])} ${critterName(o.who)} loves it!`);
    if (!calm()) { const b = $('.cserve'); if (b) { b.insertAdjacentHTML('beforeend', '<span class="chearts" aria-hidden="true">💚💛💗</span>'); } }
  }
}
function cafeFinish() {
  const d = PG.d; PG.over = true; SFX.win(); if (!calm() && typeof confetti === 'function') confetti();
  const rating = cafeRating(d), secs = (performance.now() - PG.t0) / 1000;
  const { rec, xp } = gameDone('cafe', PG.mode, { score: rating, time: secs * 1000 });
  showResults(`<h3>☕ The café is closed. Great job, chef!</h3><p class="grate" aria-label="${rating} of 3 stars">${'★'.repeat(rating)}${'☆'.repeat(3 - rating)}</p><p>💚 ${d.served} happy friends${d.mistakes ? '' : ' · not one mix-up!'}${xp ? `<br>💚 +${xp} friendship XP` : ''}</p>`, rec,
    `<button class="btn" data-gact="again">🔁 Play again</button><button class="btn amber" data-gact="next">➡️ Next café</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`);
  speak(`The café is closed. You made ${d.served} friends happy!`);
}
// Hold-to-pour reacts to the finger going down and up.
document.addEventListener('pointerdown', e => { if (!PG || PG.id !== 'cafe' || PG.paused || PG.ready) return; if (e.target.closest && e.target.closest('[data-cact="pour"]')) { PG.holding = true; e.preventDefault(); } });
['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, () => { if (PG && PG.id === 'cafe' && PG.holding) { PG.holding = false; cafeDraw(false); } }));

// ================= Treasure Hunt =================
// The scene is a picture with the objects placed on top (in % of the picture); leaves/grass tufts are drawn over some
// of them but let taps through. A tap anywhere is checked against the objects (minimum 26 px around each).
const huntInfo = id => HUNT_ITEMS.find(i => i[0] === id);
const huntPic = (id, cls = '') => ART_FILES.includes('hunt_' + id) ? `<img class="hpic ${cls}" src="art/hunt_${id}.webp" alt="" draggable="false">` : `<span class="hpic emo ${cls}" aria-hidden="true">${huntInfo(id)[1]}</span>`;
function startHunt() {
  const g = M.game, h = makeHunt(g.layout, g.mode, Date.now() % 100000 + 1);
  PG = { id: 'treasure', mode: g.mode, sid: M.sid, h, paused: false, over: false, t0: performance.now() };
  huntDraw(); speak(`Find the ${h.list.map(id => huntInfo(id)[2]).join(', ')}!`);
  const sc = $('#hscene');
  sc.addEventListener('pointerdown', e => {
    if (!PG || PG.id !== 'treasure' || PG.paused || PG.over) return;
    const r = sc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const res = huntTap(PG.h, x, y, 26 / r.height);
    if (res.k === 'found') {
      SFX.good(); const el = sc.querySelector(`[data-hid="${res.id}"]`); if (el) el.classList.add('found');
      const chip = $(`#hlist [data-hl="${res.id}"]`); if (chip) chip.classList.add('got');
      speak(`You found the ${huntInfo(res.id)[2]}!`); huntStat();
      if (res.done) Timers.later(() => huntFinish(), 700);
    } else if (res.k === 'decoy') { SFX.tap(); speak(`That's a ${huntInfo(res.id)[2]}, but it's not on the list.`); ripple(sc, x, y, '❔'); }
    else if (res.k === 'miss') { ripple(sc, x, y, '·'); }
  });
  if (g.tutorial) showHowTo(true);
}
function ripple(sc, x, y, e) { const s = document.createElement('span'); s.className = 'hripple'; s.textContent = e; s.style.left = (x * 100) + '%'; s.style.top = (y * 100) + '%'; sc.appendChild(s); Timers.later(() => s.remove(), 600); }
function huntStat() { const s = $('#gstat'); if (s && PG) s.textContent = `🔍 ${PG.h.found.length}/${PG.h.list.length}`; }
function huntDraw() {
  const box = $('#hunt'); if (!box || !PG) return; const h = PG.h, sc = HUNT_SCENES[h.scene], M2 = HUNT_MODES[h.mode];
  const bg = ART_FILES.includes('hunt_' + sc.id) ? `<img class="hbg" src="art/hunt_${sc.id}.webp" alt="" draggable="false">` : `<div class="hbg" style="background:linear-gradient(${sc.sky[0]},${sc.sky[1]})">${huntFiller(h)}</div>`;
  const cov = it => { if (!it.cover) return ''; const k = it.cover.k, w = it.s * 100, pic = it.cover.side === 0 ? 'grass' : 'leaves';
    const art = ART_FILES.includes('hunt_' + pic) ? `<img src="art/hunt_${pic}.webp" alt="" draggable="false">` : `<span>${pic === 'grass' ? '🌿' : '🍃'}</span>`;
    const pos = it.cover.side === 0 ? `left:${it.x * 100}%;top:${(it.y + it.s * (0.5 - k)) * 100}%;transform:translate(-50%,0)` : `left:${(it.x + (it.cover.side === 1 ? -1 : 1) * it.s / 1.5 * (0.5 - k)) * 100}%;top:${it.y * 100}%;transform:translate(${it.cover.side === 1 ? '-100%' : '0'},-50%)${it.cover.side === 2 ? ' scaleX(-1)' : ''}`;
    return `<span class="hcover ${pic}" style="${pos};width:${w * 1.1 / 1.5}%" aria-hidden="true">${art}</span>`; };
  const items = h.items.map(it => `<span class="hitem ${it.found ? 'found' : ''}" data-hid="${it.id}" style="left:${it.x * 100}%;top:${it.y * 100}%;width:${it.s * 100 / 1.5}%;height:${it.s * 100}%;--hs:${it.s / 0.1}">${huntPic(it.id)}</span>${cov(it)}`).join('');
  const list = h.list.map(id => `<span class="hchip ${M2.list === 'shape' ? 'shape' : ''} ${h.found.includes(id) ? 'got' : ''}" data-hl="${id}">${huntPic(id)}<small>${esc(huntInfo(id)[2])}</small></span>`).join('');
  box.innerHTML = `<div class="hscene" id="hscene" role="img" aria-label="${esc(sc.name)}: find the hidden things">${bg}${items}</div>
    <div class="hside"><div class="hlist" id="hlist" aria-label="Things to find">${list}</div>${M2.hint ? '<button class="btn ghost" data-gact="hhint">✨ Hint</button>' : ''}</div>`;
  huntStat();
}
// Without the painted scene: a bed of flowers and leaves so things still have somewhere to hide.
function huntFiller(h) { const rnd = bubRng(h.scene * 99 + 5), set = ['🌼', '🍀', '🌸', '🌱', '🌾', '🪨'];
  let s = ''; for (let i = 0; i < 60; i++) { const x = rnd() * 100, y = HUNT_SCENES[h.scene].zone[1] * 100 - 5 + rnd() * (100 - HUNT_SCENES[h.scene].zone[1] * 100); s += `<span class="hfill" style="left:${x}%;top:${y}%">${set[Math.floor(rnd() * set.length)]}</span>`; } return s; }
function huntHintShow() {
  if (!PG || PG.id !== 'treasure' || PG.paused || PG.over) return; const it = huntHint(PG.h); if (!it) return;
  const sc = $('#hscene'), ring = document.createElement('span'); ring.className = 'hring'; ring.style.left = (it.x * 100) + '%'; ring.style.top = (it.y * 100) + '%'; ring.style.width = ring.style.height = '0';
  ring.style.setProperty('--r', (it.s * 1.6 * sc.clientHeight) + 'px'); sc.appendChild(ring); Timers.later(() => ring.remove(), 2200);
  SFX.tap(); speak(`Look here for the ${huntInfo(it.id)[2]}.`);
}
function huntFinish() {
  if (!PG || PG.id !== 'treasure' || PG.over) return;
  const h = PG.h; PG.over = true; SFX.win(); if (!calm() && typeof confetti === 'function') confetti();
  const rating = huntRating(h), secs = (performance.now() - PG.t0) / 1000;
  const { rec, xp } = gameDone('treasure', PG.mode, { score: rating, time: secs * 1000 });
  showResults(`<h3>🔍 You found them all!</h3><p class="grate" aria-label="${rating} of 3 stars">${'★'.repeat(rating)}${'☆'.repeat(3 - rating)}</p><p>${h.list.map(id => huntInfo(id)[1]).join(' ')}<br>⏱️ ${Math.round(secs)} s${xp ? `<br>💚 +${xp} friendship XP` : ''}</p>`, rec,
    `<button class="btn" data-gact="again">🔁 Play again</button><button class="btn amber" data-gact="next">➡️ Next place</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`);
  speak('You found them all!');
}

// ================= Music Party =================
// Sounds are made right here with the Web Audio API (no sound files). With sound effects off, the lights still play.
function musicNoise(dur, hp) {
  if (!S.settings.sfx) return; const ac = audio(); if (!ac) return;
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.value = 0.35 * (S.settings.sfxVol ?? 0.8); src.connect(f); f.connect(g); g.connect(ac.destination); src.start();
}
function playPad(L, k) {
  const [, f] = L.pads[k];
  if (L.kind === 'xylo') { tone(f, .4, 'sine', 0, .2); tone(f * 2, .12, 'triangle', 0, .05); }
  else if (L.kind === 'bell') { tone(f, 1.1, 'sine', 0, .16); tone(f * 2.76, .45, 'sine', 0, .04); tone(f * 5.4, .2, 'sine', 0, .02); }
  else if (f > 0) { tone(f, f < 100 ? .35 : .15, f < 100 ? 'sine' : 'triangle', 0, f < 100 ? .35 : .18); if (f < 100) tone(f * 1.5, .08, 'sine', 0, .12); }
  else musicNoise(f === 0 ? .12 : .22, f === 0 ? 1200 : 4000); // clap / shaker
}
function startMusic() {
  const g = M.game, m = makeMusic(g.layout, g.mode, Date.now() % 100000 + 1);
  PG = { id: 'music', mode: g.mode, sid: M.sid, m, L: MUSIC_LAYOUTS[m.layout], paused: false, over: false, listening: true, play: 0 };
  musicDraw(); if (g.tutorial) showHowTo(true); else Timers.later(() => musicPlay(), 700);
}
function musicDraw() {
  const box = $('#music'); if (!box || !PG) return; const m = PG.m, L = PG.L;
  const dots = m.rounds.map((_, i) => `<span class="mdot ${i < m.round ? 'done' : i === m.round ? 'now' : ''}"></span>`).join('');
  box.innerHTML = `<div class="mstage"><div class="mmochi ${PG.dance ? 'dance' : ''}" aria-hidden="true">${hasMochiArt() ? mochiFigure(S.pet, PG.happy ? 'happy' : 'idle') : '🎵'}</div>
      <div class="mstatus"><p class="mmsg" id="mmsg" aria-live="polite">${PG.listening ? '👂 Listen…' : `Your turn! ${m.pos} of ${(m.rounds[m.round] || []).length}`}</p><div class="mdots" aria-label="Song part ${m.round + 1} of ${m.rounds.length}">${dots}</div>${S.settings.sfx ? '' : '<small>🔇 Sounds are off: watch the lights!</small>'}</div></div>
    <div class="mpads mpads-${L.kind}" role="group" aria-label="${esc(L.name)}">${m.pads.map(k => { const [n, , c, sym] = L.pads[k];
      return `<button class="mpad" data-mpad="${k}" style="--pc:${c}${L.kind === 'xylo' ? `;--ph:${100 - k * 8}%` : ''}" aria-label="${esc(n)} ${sym}" ${PG.listening ? 'disabled' : ''}><span class="msym">${sym}</span><small>${esc(n)}</small><kbd>${k + 1}</kbd></button>`; }).join('')}</div>
    <div class="row center"><button class="btn ghost" data-gact="mreplay" ${PG.listening ? 'disabled' : ''}>👂 Play it again</button></div>`;
  const s = $('#gstat'); if (s) s.textContent = `🎵 ${Math.min(m.round + 1, m.rounds.length)}/${m.rounds.length}`;
}
function lightPad(k, ms = 380) { const b = document.querySelector(`[data-mpad="${k}"]`); if (!b) return; b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), ms); }
function musicPlay() {
  if (!PG || PG.id !== 'music' || PG.over || PG.paused) return;
  const seq = PG.m.rounds[PG.m.round], gap = MUSIC_MODES[PG.m.mode].gap, sid = M.sid, play = ++PG.play;
  PG.listening = true; PG.happy = false; PG.dance = false; PG.m.pos = 0; musicDraw(); speak('Listen!');
  const ok = () => PG && PG.sid === sid && PG.play === play && !PG.paused && !PG.over;
  seq.forEach((k, i) => Timers.later(() => { if (!ok()) return; playPad(PG.L, k); lightPad(k, gap * 0.6); }, 600 + i * gap));
  Timers.later(() => { if (!ok()) return; PG.listening = false; musicDraw(); speak('Your turn!'); }, 600 + seq.length * gap);
}
function musicTapPad(k) {
  if (!PG || PG.id !== 'music' || PG.paused || PG.over || PG.listening) return;
  playPad(PG.L, k); lightPad(k, 250);
  const r = musicTap(PG.m, k), sid = M.sid;
  if (r === 'ok') { const msg = $('#mmsg'); if (msg) msg.textContent = `Your turn! ${PG.m.pos} of ${PG.m.rounds[PG.m.round].length}`; return; }
  if (r === 'oops') { PG.listening = true; musicDraw(); const msg = $('#mmsg'); if (msg) msg.textContent = 'Oops! Listen again…'; speak('Oops! Listen again.'); Timers.later(() => { if (PG && PG.sid === sid) musicPlay(); }, 1100); return; }
  PG.happy = true; PG.dance = !calm(); PG.listening = true; musicDraw(); SFX.good();
  if (r === 'round') { const msg = $('#mmsg'); if (msg) msg.textContent = R.pick(['🎉 Yes!', '🎶 Beautiful!', '⭐ You got it!']); Timers.later(() => { if (PG && PG.sid === sid) musicPlay(); }, 1400); return; }
  musicFinish();
}
function musicFinish() {
  const m = PG.m; PG.over = true; SFX.win(); if (!calm() && typeof confetti === 'function') confetti();
  const rating = musicRating(m), { rec, xp } = gameDone('music', PG.mode, { score: rating });
  showResults(`<h3>🎵 What a song!</h3><p class="grate" aria-label="${rating} of 3 stars">${'★'.repeat(rating)}${'☆'.repeat(3 - rating)}</p><p>You played all ${m.rounds.length} parts${m.mistakes ? '' : ' without a slip'}!${xp ? `<br>💚 +${xp} friendship XP` : ''}</p>`, rec,
    `<button class="btn" data-gact="again">🔁 Play again</button><button class="btn amber" data-gact="next">➡️ Next instrument</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`);
  speak('What a song! You did it!');
}
document.addEventListener('keydown', e => { if (cur.screen === 'pet' && M.view === 'game' && PG && PG.id === 'music' && /^[1-6]$/.test(e.key)) { const k = +e.key - 1; if (PG.m.pads.includes(k)) { musicTapPad(k); e.preventDefault(); } } });

// ================= Crystal Quest =================
// Tap a crystal, then a neighbor to swap (or swipe from one to the other). Matched crystals sparkle away and new ones drop in.
const SP_MARK = { 'line-h': '⇔', 'line-v': '⇕', burst: '✸' };
function startCrystal() {
  const g = M.game, b = makeCrystal(g.layout, g.mode, Date.now() % 100000 + 1), Mo = CRYSTAL_MODES[g.mode];
  PG = { id: 'crystal', mode: g.mode, sid: M.sid, b, sel: null, paused: false, over: false, hints: Mo.hints, idle: 0, fx: [] };
  crystalDraw();
  Timers.every(() => { if (!PG || PG.id !== 'crystal' || PG.paused || PG.over || isHidden()) return; if (++PG.idle === 7 && CRYSTAL_MODES[PG.b.mode].autoHint) crystalShowHint(true); }, 1000);
  const grid = $('#crystal'); // the container stays when the board is redrawn, so swipes keep working
  grid.addEventListener('pointerdown', e => { if (!PG) return; const t = e.target.closest('[data-cx]'); PG.down = t ? t.dataset.cx : null; PG.swiped = false; });
  grid.addEventListener('pointerup', e => {
    if (!PG || !PG.down) return; const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest && el.closest('[data-cx]');
    if (t && t.dataset.cx !== PG.down) { const a = PG.down.split(',').map(Number), c = t.dataset.cx.split(',').map(Number); PG.down = null; PG.swiped = true; crystalTry(a, c); }
    else PG.down = null;
  });
  if (g.tutorial) showHowTo(true);
}
function crystalGoalHtml(b) {
  if (b.goal.collect) return Object.entries(b.goal.collect).map(([k, n]) => { const K = BUB.kinds[k], got = Math.min(n, b.collected[k] || 0); return `<span class="cgoal ${got >= n ? 'ok' : ''}" style="--gc:${K[2]}"><b>${K[1]}</b> ${got}/${n}</span>`; }).join('');
  const left = b.ice.flat().filter(Boolean).length; return `<span class="cgoal ${left ? '' : 'ok'}" style="--gc:#bfe6ff"><b>🧊</b> ${left} left</span>`;
}
function crystalDraw() {
  const box = $('#crystal'); if (!box || !PG) return; const b = PG.b, Mo = CRYSTAL_MODES[b.mode];
  const cells = b.cells.map((row, r) => row.map((x, c) => {
    const at = `grid-area:${r + 1}/${c + 1}`; // fixed places, so the sparkles drawn on top never push crystals around
    if (!x) return `<span class="ccell hole" style="${at}"></span>`;
    if (x.rock) return `<span class="ccell rock" style="${at}" aria-label="rock">🪨</span>`;
    const K = BUB.kinds[x.k], sel = PG.sel && PG.sel[0] === r && PG.sel[1] === c;
    return `<button class="ccell gem ${sel ? 'sel' : ''} ${b.ice[r][c] ? 'ice' : ''}" data-cx="${r},${c}" style="--gc:${K[2]};${at}" aria-label="${K[0]}${x.sp ? ' special' : ''}${b.ice[r][c] ? ', under ice' : ''}"><span class="csym">${K[1]}</span>${x.sp ? `<i class="csp">${SP_MARK[x.sp]}</i>` : ''}</button>`;
  }).join('')).join('');
  box.innerHTML = `<div class="cbar"><div class="cgoals" aria-label="Goal">${crystalGoalHtml(b)}</div><span class="cmoves">${Mo.moves ? `👣 ${Mo.moves - b.moves} moves` : `👣 ${b.moves}`}</span>
      <button class="btn ghost small" data-gact="chint" ${PG.hints <= 0 ? 'disabled' : ''}>✨ Hint${PG.hints !== Infinity ? ` (${PG.hints})` : ''}</button><button class="btn ghost small cpause" data-gact="pause" aria-label="Pause">Ⅱ</button></div>
    <div class="cgrid" id="cgrid" style="--w:${b.w};--h:${b.h}">${cells}</div>`;
  const s = $('#gstat'); if (s) s.innerHTML = crystalGoalHtml(b);
}
function crystalTap(t) {
  if (!PG || PG.id !== 'crystal' || PG.paused || PG.over) return;
  if (PG.swiped) { PG.swiped = false; return; } // the swipe already swapped
  const p = t.dataset.cx.split(',').map(Number);
  if (!PG.sel) { PG.sel = p; SFX.tap(); return crystalDraw(); }
  if (PG.sel[0] === p[0] && PG.sel[1] === p[1]) { PG.sel = null; return crystalDraw(); }
  if (Math.abs(PG.sel[0] - p[0]) + Math.abs(PG.sel[1] - p[1]) !== 1) { PG.sel = p; SFX.tap(); return crystalDraw(); }
  const a = PG.sel; PG.sel = null; crystalTry(a, p);
}
function crystalTry(a, c) {
  PG.idle = 0; const res = crystalSwap(PG.b, a, c);
  if (!res.ok) { SFX.tap(); crystalDraw(); [a, c].forEach(([r, cc]) => { const el = document.querySelector(`[data-cx="${r},${cc}"]`); if (el) { el.classList.add('nope'); } }); return; }
  crystalDraw(); SFX.pop();
  const all = res.steps.flatMap(s => s.cleared), grid = $('#cgrid');
  if (!calm() && grid) for (const [r, cc] of all.slice(0, 40)) { const sp = document.createElement('span'); sp.className = 'cspark'; sp.textContent = '✨'; sp.style.gridRow = r + 1; sp.style.gridColumn = cc + 1; grid.appendChild(sp); setTimeout(() => sp.remove(), 600); }
  if (res.steps.length > 1) speak(R.pick(['Wow!', 'Amazing!', 'Sparkly!']));
  if (res.steps.some(s => s.made.length)) SFX.good();
  if (res.won) return Timers.later(() => crystalFinish(true), 500);
  if (res.lost) return Timers.later(() => crystalFinish(false), 500);
}
function crystalShowHint(auto) {
  if (!PG || PG.id !== 'crystal' || PG.paused || PG.over) return;
  if (!auto) { if (PG.hints <= 0) return; PG.hints--; crystalDraw(); }
  const mv = crystalHint(PG.b); if (!mv) return;
  for (const [r, c] of mv) { const el = document.querySelector(`[data-cx="${r},${c}"]`); if (el) el.classList.add('hint'); }
  if (!auto) speak('Try swapping these two!');
}
function crystalFinish(won) {
  if (!PG || PG.over) return; const b = PG.b; PG.over = true;
  if (!won) { SFX.tap(); showResults(`<h3>💎 So close!</h3><p>Out of moves. Try again? Tip: ✨ Hint shows a good swap.</p>`, null, `<button class="btn" data-gact="again">🔁 Try again</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`); speak('So close! Try again?'); return; }
  SFX.win(); if (!calm() && typeof confetti === 'function') confetti();
  const rating = crystalRating(b), { rec, xp } = gameDone('crystal', PG.mode, { score: rating, shots: b.moves });
  showResults(`<h3>💎 The cave is shining!</h3><p class="grate" aria-label="${rating} of 3 stars">${'★'.repeat(rating)}${'☆'.repeat(3 - rating)}</p><p>👣 ${b.moves} moves${xp ? `<br>💚 +${xp} friendship XP` : ''}</p>`, rec,
    `<button class="btn" data-gact="again">🔁 Play again</button><button class="btn amber" data-gact="next">➡️ Next cave</button><button class="btn ghost" data-mview="playroom">⬅️ Back to Playroom</button>`);
  speak('The cave is shining!');
}
