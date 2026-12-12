// ---------- MINI GAMES ----------
let G = null;
function stopGame() { if (G) { G.dead = true; cancelAnimationFrame(G.raf); Timers.clear(G.timer); G = null; } }
// Game clocks tick only while the app is visible, so switching apps pauses the game.
function endGame(id, score, label = 'points', relaxed = false) {
  if (!G || G.ended) return; G.ended = true;
  const prev = S.bestGame[id] || 0; const isBest = !relaxed && score > prev;
  let bonus = 0; if (isBest && score > 0) { S.bestGame[id] = score; bonus = 5; addCoins(bonus); }
  save(); stopGame();
  if (isBest && score > 0) { confetti(); SFX.win(); } else SFX.coin();
  modal(`<div class="bigemoji">${isBest && score > 0 ? '🏆' : '🌟'}</div><h3>${score} ${label}!</h3><p style="font-size:20px">${isBest && score > 0 ? `New best score! +${bonus} 🪙` : `Your best is ${prev}.`}</p><div class="row center"><button class="btn ghost" data-m="home">🏠 Home</button><button class="btn amber" data-m="games">🎮 Games</button><button class="btn" data-m="learn">📚 Earn more tickets</button></div>`, k => { go(k === 'learn' ? 'home' : k); });
}
SCREENS.play = ({ id }) => {
  const g = GAMES.find(x => x.id === id);
  if (id === 'paint') return topbar(`${g.e} ${g.name}`, 'games') + `<div id="paintwrap"></div>`;
  return topbar(`${g.e} ${g.name}`, 'games') + `<div class="gamearea" id="ga"><div class="ghud"><span class="pill">⏱️ <span id="gt">45</span></span><div class="target reading" id="gtarget">Get ready…</div><span class="pill">⭐ <span id="gs">0</span></span></div></div>`;
};
AFTER.play = ({ id }) => { ({ words: wordsGame, sums: sumsGame, picnic: picnicGame, sort: sortGame, paint: paintGame, then: thenGame })[id](); };
function hiLevel(subj) { return S.prog[subj].unlocked; }

// Generic floating-lantern game
// Relaxed mode (grown-up setting): no countdown, a Done button ends the game; best scores and
// the best-score bonus are only for timed play, so untimed play can't farm coins.
function relaxedHud(finish) {
  $('#gt').textContent = '∞';
  const b = document.createElement('button'); b.className = 'btn small amber'; b.textContent = '✓ Done'; b.setAttribute('data-act', 'gdone');
  b.addEventListener('click', finish); $('.ghud').appendChild(b);
}
// Mini-games read each lantern aloud as it appears (🔊 in the corner turns it off/on).
function sayShort(text) {
  if (!('speechSynthesis' in window)) return;
  try { const t = String(text).replace(/×/g, ' times ').replace(/−/g, ' minus ').replace(/\+/g, ' plus '); const u = utter(t); u.rate = Math.min(1.2, u.rate + 0.1); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { }
}
function voiceToggle() {
  const b = document.createElement('button'); b.className = 'iconbtn gvoice'; b.setAttribute('data-act', 'gvoice');
  const draw = () => { b.textContent = S.settings.gameVoice ? '🔊' : '🔇'; b.setAttribute('aria-label', S.settings.gameVoice ? 'Stop reading lanterns aloud' : 'Read lanterns aloud'); };
  draw(); b.addEventListener('click', () => { S.settings.gameVoice = !S.settings.gameVoice; if (!S.settings.gameVoice) stopSpeech(); save(); draw(); });
  $('.ghud').insertBefore(b, $('.ghud .target'));
}
function floatGame({ id, seconds = 45, rounds, big = false }) {
  const ga = $('#ga'); const st = { score: 0, t: seconds };
  G = { dead: false, raf: 0, timer: 0 };
  G.finish = () => endGame(id, st.score, 'points', S.settings.relaxedGames);
  voiceToggle();
  let round = null, roundEnds = 0, floaters = [], lastSpawn = 0;
  const newRound = () => { round = rounds(); roundEnds = performance.now() + 15000; $('#gtarget').innerHTML = round.title; speak(round.say || round.title); floaters.forEach(f => f.el.remove()); floaters = []; };
  newRound();
  if (S.settings.relaxedGames) relaxedHud(G.finish);
  else G.timer = Timers.every(() => { if (isHidden()) return; st.t--; $('#gt').textContent = st.t; if (st.t <= 0) endGame(id, st.score); }, 1000);
  const W = () => ga.clientWidth, H = () => ga.clientHeight;
  function spawn() {
    const good = R.chance(0.45); const item = good ? R.pick(round.good) : R.pick(round.bad);
    const el = document.createElement('div'); el.className = 'floater';
    const m = /^(\p{Extended_Pictographic}\S*)\s+(.+)$/u.exec(item); const show = m ? m[1] : item, word = m ? m[2] : item;
    el.innerHTML = `<div class="lan ${big || /^\p{Extended_Pictographic}/u.test(show) ? 'big' : ''}" aria-label="${esc(word)}">${show}</div>`;
    if (S.settings.gameVoice) sayShort(word);
    ga.appendChild(el);
    const f = { el, good, x: 10 + Math.random() * (W() - 140), y: H() + 10, sp: (40 + Math.random() * 30) * (H() / 600) * (1 + st.score * 0.01), wob: Math.random() * 6, hit: false };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); if (f.hit) return; f.hit = true;
      if (f.good) { st.score++; $('#gs').textContent = st.score; SFX.pop(); el.classList.add('pop'); setTimeout(() => el.remove(), 350); }
      else { SFX.bad(); el.querySelector('.lan').style.filter = 'grayscale(1)'; el.style.animation = 'shake .35s'; setTimeout(() => { f.hit = false; }, 400); f.sp *= 1.8; f.hit = true; }
    });
    floaters.push(f);
  }
  function step(ts) {
    if (G.dead) return;
    if (ts - lastSpawn > 900) { spawn(); lastSpawn = ts; }
    if (ts > roundEnds) newRound();
    floaters = floaters.filter(f => { f.y -= f.sp / 60; f.wob += 0.03; const x = f.x + Math.sin(f.wob) * 14; f.el.style.transform = `translate(${x}px,${f.y}px)`; if (f.y < -140) { f.el.remove(); return false; } return f.el.isConnected; });
    G.raf = requestAnimationFrame(step);
  }
  G.raf = requestAnimationFrame(step);
}
function wordsGame() {
  const lv = hiLevel('reading');
  floatGame({
    id: 'words', rounds: () => {
      const kind = lv <= 2 ? R.pick(['rhyme', 'letter', 'sight']) : R.pick(['rhyme', 'sight', 'sight', 'letter']);
      if (kind === 'rhyme') { const fams = Object.keys(FAMILIES); const f = R.pick(fams); const [a, ...rest] = R.shuffle(FAMILIES[f]); return { title: `Words that rhyme with <span class="hl">${a}</span>`, say: `Tap the words that rhyme with ${a}`, good: rest, bad: fams.filter(x => x !== f).flatMap(x => FAMILIES[x]) }; }
      if (kind === 'letter') { const letters = Object.keys(BEGIN); const L = R.pick(letters); return { title: `Pictures that start with <span class="hl">${L}</span>`, say: `Tap the pictures that start with ${L}`, good: BEGIN[L], bad: letters.filter(x => x !== L).flatMap(x => BEGIN[x]) }; }
      const list = SIGHT[Math.min(4, Math.floor((lv - 1) / 2))]; const w = R.pick(list); return { title: `Find the word <span class="hl">${w}</span>`, say: `Tap every lantern that says ${w}`, good: [w], bad: R.sample(list.filter(x => x !== w), 12) };
    }
  });
}
function sumsGame() {
  const lv = hiLevel('math');
  floatGame({
    id: 'sums', rounds: () => {
      const mult = lv >= 8 && R.chance(0.5); const T = mult ? R.pick([6, 8, 10, 12, 12, 16, 18, 20, 24, 30]) : R.int(lv <= 2 ? 4 : 8, lv <= 2 ? 10 : lv <= 4 ? 20 : 50);
      const good = [], bad = [];
      for (let i = 0; i < 12; i++) {
        if (mult) { const ds = []; for (let d = 2; d <= 10; d++) if (T % d === 0 && T / d <= 10) ds.push(d); const d = R.pick(ds); good.push(`${d} × ${T / d}`); const a = R.int(2, 9), b = R.int(2, 9); if (a * b !== T) bad.push(`${a} × ${b}`); }
        else { const a = R.int(0, T); good.push(R.chance(0.7) || T > 30 ? `${a} + ${T - a}` : `${T + a} − ${a}`); let c = R.int(0, T), d = R.int(1, Math.max(2, Math.ceil(T / 2))); if (c + d === T) d++; bad.push(`${c} + ${d}`); }
      }
      return { title: `Make <span class="hl">${T}</span>`, say: `Tap the fireflies that make ${T}`, good, bad };
    }
  });
}
function picnicGame() {
  floatGame({ id: 'picnic', big: true, rounds: () => { const which = R.chance(0.6) ? 'everyday' : R.pick(['fruit', 'vegetable', 'grain', 'protein', 'dairy']); if (which === 'everyday') return { title: 'Catch the <span class="hl">everyday foods</span>', say: 'Tap the healthy everyday foods for the picnic!', good: FOODS_HT['everyday food'], bad: FOODS_HT['sometimes treat'] }; return { title: `Catch the <span class="hl">${which}s</span>`, say: `Tap the ${which}s`, good: FOOD_GROUPS[which], bad: Object.keys(FOOD_GROUPS).filter(k => k !== which).flatMap(k => FOOD_GROUPS[k]).concat(FOODS_HT['sometimes treat'].slice(0, 3)) }; } });
}
function sortGame() {
  const ga = $('#ga'); let score = 0, t = 60; G = { dead: false, raf: 0, timer: 0 };
  const sets = [{ name: 'Where does it live?', groups: HABITATS }, { name: 'Living or not?', groups: LIVING }, { name: 'Solid, liquid or gas?', groups: STATES }, { name: 'What kind of animal?', groups: ANIMAL_GROUPS }];
  const lv = hiLevel('science');
  const avail = sets.filter((s, i) => i === 1 || (i === 2 && lv >= 4) || (i === 0 && lv >= 3) || (i === 3 && lv >= 5));
  let set, item, bins, streak = 0;
  ga.insertAdjacentHTML('beforeend', '<div class="sortitem" id="si"></div><div class="sortbins" id="sb"></div>');
  function newSet() { set = R.pick(avail); bins = R.sample(Object.keys(set.groups), Math.min(4, Object.keys(set.groups).length)); $('#gtarget').textContent = set.name; $('#sb').style.gridTemplateColumns = `repeat(${bins.length},1fr)`; const icon = { ocean: '🌊', desert: '🏜️', forest: '🌲', 'polar (icy)': '🧊', jungle: '🌴', 'living thing': '🌱', 'nonliving thing': '🪨', solid: '🧱', liquid: '💧', gas: '💨', mammal: '🐾', bird: '🪶', fish: '🫧', reptile: '🦎', insect: '🐜', amphibian: '🐸' }; $('#sb').innerHTML = bins.map(b => `<button data-bin="${b}"><span>${icon[b] || '❓'}</span>${b}</button>`).join(''); speak(set.name); }
  function newItem() { const g = R.pick(bins); const it = R.pick(set.groups[g]); const [e, ...nm] = it.split(' '); item = { g }; $('#si').innerHTML = `<div class="bigemoji">${e}</div>${nm.join(' ')}`; if (S.settings.gameVoice) Timers.later(() => sayShort(nm.join(' ')), 600); }
  newSet(); newItem();
  $('#sb').addEventListener('click', e => { const b = e.target.closest('[data-bin]'); if (!b || !G || G.dead) return; if (b.dataset.bin === item.g) { score++; streak++; $('#gs').textContent = score; SFX.good(); if (streak % 6 === 0) newSet(); newItem(); } else { streak = 0; SFX.bad(); b.style.animation = 'shake .35s'; setTimeout(() => b.style.animation = '', 400); } });
  G.finish = () => endGame('sort', score, 'points', S.settings.relaxedGames);
  voiceToggle();
  $('#gt').textContent = t;
  if (S.settings.relaxedGames) relaxedHud(G.finish);
  else G.timer = Timers.every(() => { if (isHidden()) return; t--; $('#gt').textContent = t; if (t <= 0) endGame('sort', score); }, 1000);
}
// ---------- Paint Studio: brush, fill, stamps, coloring pages, undo/redo, gallery, download ----------
// Coloring pages are line art from /art (coloring_*.webp) or drawn in code. The lines sit on their own layer
// (multiplied over the paint), so painting never covers them and Fill stops at them.
const COLOR_PAGES = [
  { id: 'blank', name: 'Blank', e: '⬜' },
  { id: 'coloring_pip', name: 'Pip', e: '🦉', file: 'coloring_pip' },
  { id: 'coloring_garden', name: 'Lantern garden', e: '🏮', file: 'coloring_garden' },
  { id: 'coloring_cottage', name: 'Cozy cottage', e: '🏡', file: 'coloring_cottage' },
  { id: 'draw_lantern', name: 'Lantern & stars', e: '⭐', draw: (x, w, h) => {
    const cx = w / 2, cy = h * 0.55, r = Math.min(w, h) * 0.28;
    x.beginPath(); x.ellipse(cx, cy, r * 0.8, r, 0, 0, 7); x.stroke();
    for (const k of [-0.45, 0, 0.45]) { x.beginPath(); x.ellipse(cx, cy, r * 0.8 * Math.abs(k) + 1, r, 0, 0, 7); if (k) x.stroke(); }
    x.strokeRect(cx - r * 0.35, cy - r - 18, r * 0.7, 18); x.strokeRect(cx - r * 0.35, cy + r, r * 0.7, 16);
    x.beginPath(); x.moveTo(cx, cy - r - 18); x.lineTo(cx, 8); x.stroke();
    const star = (sx, sy, sr) => { x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? sr * 0.45 : sr; x.lineTo(sx + rr * Math.cos(a), sy + rr * Math.sin(a)); } x.closePath(); x.stroke(); };
    star(w * 0.15, h * 0.2, 34); star(w * 0.85, h * 0.25, 28); star(w * 0.82, h * 0.8, 36); star(w * 0.17, h * 0.78, 26);
    x.beginPath(); x.arc(w * 0.5 - r * 1.6, h * 0.12 + 30, 30, 0.6, 5.7); x.arc(w * 0.5 - r * 1.6 + 14, h * 0.12 + 26, 24, 5.4, 0.9, true); x.stroke();
  } },
  { id: 'draw_fish', name: 'Happy fish', e: '🐟', draw: (x, w, h) => {
    const cx = w * 0.45, cy = h * 0.5, rx = w * 0.26, ry = h * 0.26;
    x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(cx + rx - 6, cy); x.lineTo(cx + rx + w * 0.16, cy - ry * 0.8); x.lineTo(cx + rx + w * 0.16, cy + ry * 0.8); x.closePath(); x.stroke();
    x.beginPath(); x.arc(cx - rx * 0.5, cy - ry * 0.25, 16, 0, 7); x.stroke();
    x.beginPath(); x.arc(cx - rx * 0.62, cy + ry * 0.2, 22, 0.2, 1.6); x.stroke();
    for (const k of [-0.1, 0.25, 0.6]) { x.beginPath(); x.moveTo(cx + rx * k, cy - ry * 0.95); x.quadraticCurveTo(cx + rx * k + 30, cy, cx + rx * k, cy + ry * 0.95); x.stroke(); }
    for (const [bx, by, br] of [[0.12, 0.2, 18], [0.16, 0.38, 12], [0.1, 0.55, 22], [0.88, 0.12, 14]]) { x.beginPath(); x.arc(w * bx, h * by, br, 0, 7); x.stroke(); }
    x.beginPath(); x.moveTo(0, h * 0.93); for (let k = 0; k <= 8; k++) x.quadraticCurveTo(w * (k + 0.5) / 8, h * 0.85, w * (k + 1) / 8, h * 0.93); x.stroke();
  } },
];
const PAINT_HISTORY = 10;
function paintGame() {
  const wrap = $('#paintwrap'); let secs = 180; G = { dead: false, raf: 0, timer: 0 };
  const cols = ['#2f2540', '#e3463c', '#f28b2c', '#f6d03f', '#4caf5a', '#3d7fd9', '#8b55c9', '#f28cc0', '#8a5a36', '#9fd8f5', '#b8e07a', '#ffffff'];
  const colNames = ['black', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'brown', 'sky blue', 'lime', 'white'];
  const stamps = ['⭐', '🌸', '❤️', '🦋', '🌙', '🍄', '☁️', '🐟'];
  const pages = COLOR_PAGES.filter(p => !p.file || ART_FILES.includes(p.file));
  const toolBtn = (t, label) => `<button class="btn small ghost" data-tool="${t}" aria-pressed="${t === 'fill'}">${label}</button>`;
  wrap.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><span class="pill">⏱️ <span id="pt">3:00</span></span>
    <div class="row paintbar">${toolBtn('brush', '🖌️ Brush')}${toolBtn('fill', '🪣 Fill')}${toolBtn('stamp', '🌸 Stamps')}${toolBtn('erase', '🧽 Eraser')}
    <select id="bsize" aria-label="Brush size"><option value="6">Thin</option><option value="14" selected>Medium</option><option value="30">Thick</option></select></div></div>
    <div class="row paintbar" style="margin-top:6px"><button class="btn small ghost" data-act="pundo" aria-label="Undo">↩️ Undo</button><button class="btn small ghost" data-act="predo" aria-label="Redo">↪️ Redo</button>
    <button class="btn small ghost" data-act="ppages">📄 Pages</button><button class="btn small rose" data-act="pclear">🗑️ Clear</button><button class="btn small" data-act="psave">💾 Save</button><button class="btn small ghost" data-act="pdown">⬇️ Download</button></div>
    <div class="palette" id="pal">${cols.map((c, i) => `<button data-col="${c}" style="background:${c}" class="${i === 1 ? 'on' : ''}" aria-label="${colNames[i]}"></button>`).join('')}</div>
    <div class="palette" id="stp" style="display:none">${stamps.map((s, i) => `<button data-st="${s}" style="background:#fff;font-size:24px" class="${i === 0 ? 'on' : ''}">${s}</button>`).join('')}</div>
    <div class="paintstack"><canvas class="paint" id="cv"></canvas><canvas class="paint lines" id="lv" aria-hidden="true"></canvas></div>
    <div id="gal"></div>`;
  const cv = $('#cv'), lv = $('#lv'), ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth, h = Math.round(Math.min(window.innerHeight * 0.58, w * 0.72));
  for (const c of [cv, lv]) { c.style.height = h + 'px'; c.width = Math.round(w * ratio); c.height = Math.round(h * ratio); }
  const x = cv.getContext('2d', { willReadFrequently: true }), lx = lv.getContext('2d', { willReadFrequently: true });
  x.scale(ratio, ratio); lx.scale(ratio, ratio); x.lineCap = x.lineJoin = 'round';
  let col = cols[1], tool = 'fill', stamp = stamps[0], last = null, page = 'blank', mask = null, undo = [], redo = [];
  const W = cv.width, H = cv.height;
  const whiteOut = () => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.restore(); };
  const snap = () => { undo.push(x.getImageData(0, 0, W, H)); if (undo.length > PAINT_HISTORY) undo.shift(); redo = []; };
  const setPage = id => {
    page = id; const p = pages.find(z => z.id === id) || pages[0];
    lx.save(); lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, W, H); lx.restore(); mask = null;
    const done = () => { const d = lx.getImageData(0, 0, W, H).data; mask = new Uint8Array(W * H); for (let k = 0; k < W * H; k++) mask[k] = d[k * 4 + 3] > 60 && d[k * 4] + d[k * 4 + 1] + d[k * 4 + 2] < 300 ? 1 : 0; };
    if (p.draw) { lx.fillStyle = '#fff'; lx.fillRect(0, 0, w, h); lx.strokeStyle = '#111'; lx.lineWidth = 6; lx.lineCap = lx.lineJoin = 'round'; p.draw(lx, w, h); done(); }
    else if (p.file) { const im = new Image(); im.onload = () => { if (G.dead) return; const sc = Math.min(w / im.width, h / im.height); lx.fillStyle = '#fff'; lx.fillRect(0, 0, w, h); lx.drawImage(im, (w - im.width * sc) / 2, (h - im.height * sc) / 2, im.width * sc, im.height * sc); done(); }; im.src = `art/${p.file}.webp`; }
  };
  // Fill: spreads over pixels like the one tapped, stopping at coloring-page lines.
  const fillAt = (px, py) => {
    const sx = Math.floor(px * ratio), sy = Math.floor(py * ratio); if (sx < 0 || sy < 0 || sx >= W || sy >= H) return;
    if (mask && mask[sy * W + sx]) return;
    const img = x.getImageData(0, 0, W, H), d = img.data, i0 = (sy * W + sx) * 4, r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2];
    const fr = parseInt(col.slice(1, 3), 16), fg = parseInt(col.slice(3, 5), 16), fb = parseInt(col.slice(5, 7), 16);
    if (Math.abs(fr - r0) + Math.abs(fg - g0) + Math.abs(fb - b0) < 12) return;
    const like = k => { if (mask && mask[k]) return false; const j = k * 4; return Math.abs(d[j] - r0) + Math.abs(d[j + 1] - g0) + Math.abs(d[j + 2] - b0) < 90; };
    const seen = new Uint8Array(W * H), stack = [sy * W + sx];
    while (stack.length) {
      let k = stack.pop(); const yy = Math.floor(k / W); let xl = k - yy * W;
      while (xl > 0 && !seen[k - 1] && like(k - 1)) { k--; xl--; }
      let up = false, dn = false;
      for (; xl < W && !seen[k] && like(k); k++, xl++) {
        seen[k] = 1; const j = k * 4; d[j] = fr; d[j + 1] = fg; d[j + 2] = fb; d[j + 3] = 255;
        if (yy > 0) { const u = k - W; if (!seen[u] && like(u)) { if (!up) { stack.push(u); up = true; } } else up = false; }
        if (yy < H - 1) { const v = k + W; if (!seen[v] && like(v)) { if (!dn) { stack.push(v); dn = true; } } else dn = false; }
      }
    }
    x.putImageData(img, 0, 0);
  };
  const composite = (outW) => { const sc = document.createElement('canvas'); sc.width = outW; sc.height = Math.round(outW * H / W); const c = sc.getContext('2d'); c.drawImage(cv, 0, 0, sc.width, sc.height); c.globalCompositeOperation = 'multiply'; c.drawImage(lv, 0, 0, sc.width, sc.height); return sc; };
  const drawGallery = () => { $('#gal').innerHTML = S.gallery.length ? `<div class="sectionh">🖼️ My Gallery <small>(${S.gallery.length} of ${GALLERY_MAX})</small></div><div class="row">${S.gallery.map((g, k) => `<button class="galitem" data-gal="${k}" aria-label="Painting ${k + 1}"><img src="${g}" alt=""></button>`).join('')}</div>` : ''; };
  const downloadURL = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  const stamp_ = () => `lanternwood-painting-${today()}.png`;
  whiteOut(); setPage('blank'); drawGallery();
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = pos(e); snap();
    if (tool === 'fill') { fillAt(p[0], p[1]); SFX.pop(); last = null; return; }
    if (tool === 'stamp') { x.font = `${(+$('#bsize').value) * 3 + 20}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(stamp, p[0], p[1]); SFX.pop(); last = null; return; }
    last = p; x.beginPath(); x.arc(p[0], p[1], (+$('#bsize').value) / 2 * (tool === 'erase' ? 2 : 1), 0, 7); x.fillStyle = tool === 'erase' ? '#fff' : col; x.fill();
  });
  cv.addEventListener('pointermove', e => { if (!last) return; const p = pos(e); x.strokeStyle = tool === 'erase' ? '#fff' : col; x.lineWidth = +$('#bsize').value * (tool === 'erase' ? 2 : 1); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => cv.addEventListener(ev, () => last = null));
  const saveArt = () => { const url = composite(320).toDataURL('image/jpeg', 0.7); S.gallery.unshift(url); S.gallery = S.gallery.slice(0, GALLERY_MAX); save(); SFX.win(); toast('🖼️ Saved to your gallery!'); drawGallery(); };
  G.paint = { fillAt, setPage, saveArt, state: () => ({ undo: undo.length, redo: redo.length, page, tool }), pixel: (px, py) => Array.from(x.getImageData(Math.floor(px * ratio), Math.floor(py * ratio), 1, 1).data) };
  wrap.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.col) { col = b.dataset.col; if (tool === 'stamp' || tool === 'erase') tool = 'brush'; $('#pal').querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b)); $('#stp').style.display = 'none'; $('#pal').style.display = ''; markTool(); speak(b.getAttribute('aria-label')); return; }
    if (b.dataset.st) { stamp = b.dataset.st; $('#stp').querySelectorAll('button').forEach(z => z.classList.toggle('on', z === b)); return; }
    if (b.dataset.gal !== undefined) {
      const k = +b.dataset.gal, url = S.gallery[k]; if (!url) return;
      return modal(`<img src="${url}" alt="Your painting" style="width:100%;border-radius:14px;background:#fff"><div class="row center" style="margin-top:10px"><button class="btn" data-m="down">⬇️ Download</button><button class="btn rose" data-m="del">🗑️ Remove</button><button class="btn ghost" data-m="x">Close</button></div>`, m => {
        if (m === 'down') downloadURL(url, `lanternwood-painting-${k + 1}.jpg`);
        if (m === 'del') { S.gallery.splice(k, 1); save(); drawGallery(); }
      });
    }
    const act = b.dataset.act;
    if (act === 'pundo' && undo.length) { redo.push(x.getImageData(0, 0, W, H)); x.putImageData(undo.pop(), 0, 0); SFX.tap(); return; }
    if (act === 'predo' && redo.length) { undo.push(x.getImageData(0, 0, W, H)); x.putImageData(redo.pop(), 0, 0); SFX.tap(); return; }
    if (act === 'pclear') return modal('<div class="bigemoji">🗑️</div><h3>Clear your whole painting?</h3><div class="row center"><button class="btn ghost" data-m="no">Keep it</button><button class="btn rose" data-m="yes">Clear</button></div>', m => { if (m === 'yes') { snap(); whiteOut(); } });
    if (act === 'psave') return saveArt();
    if (act === 'pdown') return composite(Math.min(W, 1600)).toBlob(bl => { const u = URL.createObjectURL(bl); downloadURL(u, stamp_()); setTimeout(() => URL.revokeObjectURL(u), 4000); }, 'image/png');
    if (act === 'ppages') return modal(`<h3>📄 Pick a page</h3><div class="pagepick">${pages.map(p => `<button class="btn ghost" data-m="${p.id}">${p.e} ${esc(p.name)}</button>`).join('')}</div><p class="small muted">Picking a page starts a new painting. Undo brings the old one back.</p>`, m => { if (m && pages.some(p => p.id === m)) { snap(); whiteOut(); setPage(m); if (m !== 'blank') { tool = 'fill'; markTool(); } } });
    const tl = b.dataset.tool; if (!tl) return;
    tool = tl; $('#stp').style.display = tl === 'stamp' ? '' : 'none'; $('#pal').style.display = tl === 'stamp' ? 'none' : ''; markTool();
  });
  const markTool = () => wrap.querySelectorAll('[data-tool]').forEach(z => z.setAttribute('aria-pressed', z.dataset.tool === tool));
  G.finish = () => { stopGame(); go('games'); };
  if (S.settings.relaxedGames) { const pt = $('#pt'); if (pt) pt.textContent = '∞'; }
  // Time's up (or the day's game time is used up): offer to save the painting, then back to Games.
  const wrapUp = title => { stopGame(); modal(`<div class="bigemoji">🎨</div><h3>${title}</h3><p style="font-size:19px">Save your painting before you go?</p><div class="row center"><button class="btn" data-m="save">💾 Save it</button><button class="btn ghost" data-m="games">Done</button></div>`, k => { if (k === 'save') saveArt(); go('games'); }); };
  G.limitEnd = () => wrapUp('Games are done for today!');
  if (!S.settings.relaxedGames) G.timer = Timers.every(() => { if (isHidden()) return; secs--; const el = $('#pt'); if (!el) return stopGame(); el.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; if (secs <= 0) wrapUp("Time's up, artist!"); }, 1000);
}

function thenGame() {
  const OLD = ['🕯️ candle', '🐴 horse and wagon', '📜 scroll', '🪶 feather pen', '⛵ sailing ship', '☎️ old phone', '📻 old radio', '🏺 clay pot', '🪣 well bucket', '🛞 wagon wheel'], NEW = ['📱 cell phone', '💻 computer', '🚗 car', '✈️ airplane', '💡 light bulb', '📺 TV', '🚰 faucet', '🎮 video game', '🚀 rocket', '🎧 headphones'];
  const SYMS = ['🦅 bald eagle', '🗽 Statue of Liberty', '🔔 Liberty Bell', '🇺🇸 flag', '🏛️ White House', '🎆 fireworks'], NOTSYM = ['🍕 pizza', '🐧 penguin', '🎸 guitar', '🚲 bike', '🌵 cactus', '🦒 giraffe', '🍩 donut', '⚽ soccer ball'];
  const HELP = ['🧑‍🚒 firefighter', '👮 police officer', '🧑‍⚕️ doctor', '🧑‍🏫 teacher', '🧑‍🌾 farmer', '🧑‍🍳 chef', '🧑‍✈️ pilot'], NOTHELP = ['🦄 unicorn', '🐉 dragon', '👻 ghost', '🤖 robot', '🧚 fairy', '🦖 dinosaur'];
  const lv = hiLevel('history');
  floatGame({ id: 'then', big: true, rounds: () => {
    const k = R.pick(lv >= 5 ? ['old', 'new', 'sym', 'help'] : lv >= 3 ? ['old', 'new', 'help'] : ['old', 'new']);
    if (k === 'old') return { title: 'Catch things from <span class="hl">LONG AGO</span>', say: 'Tap the things from long ago!', good: OLD, bad: NEW };
    if (k === 'new') return { title: 'Catch things from <span class="hl">TODAY</span>', say: 'Tap the things we use today!', good: NEW, bad: OLD };
    if (k === 'sym') return { title: 'Catch the <span class="hl">American symbols</span>', say: 'Tap the American symbols!', good: SYMS, bad: NOTSYM };
    return { title: 'Catch the <span class="hl">community helpers</span>', say: 'Tap the community helpers!', good: HELP, bad: NOTHELP };
  } });
}
