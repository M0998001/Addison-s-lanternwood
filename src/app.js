// ================= Lanternwood app (DOM, screens, lessons) =================
// ---------- State & saving (uses core.js) ----------
let storageObj = null; try { storageObj = window.localStorage; } catch (e) { }
const Store = createStore(storageObj || { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); }, removeItem() { }, key() { return null; }, length: 0 });
const BOOT = Store.load();
let S = BOOT.state;
let saveFailed = false;
// One place that writes progress. Called after every meaningful action, and on hide/close.
function save() {
  S.updated = Date.now();
  const r = Store.save(S);
  if (!r.ok) {
    if (!saveFailed) { saveFailed = true; setTimeout(() => toast('⚠️ Progress is not saving right now. Ask a grown-up to check ⚙️.', 4500), 50); }
    showSaveBanner();
  } else if (saveFailed) { saveFailed = false; showSaveBanner(); }
  return r.ok;
}
function showSaveBanner() {
  let b = document.getElementById('savewarn');
  if (!saveFailed) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'savewarn'; b.className = 'savewarn'; b.setAttribute('role', 'alert'); document.body.appendChild(b); }
  b.textContent = Store.lastError === 'quota' ? '⚠️ This device is out of space for saving. Grown-ups: ⚙️ → Backup.' : '⚠️ Progress is not being saved on this device. Grown-ups: ⚙️ → Backup.';
}
const flushSave = () => { save(); if (L && cur.screen === 'lesson') Store.saveLesson(L); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
window.addEventListener('pagehide', flushSave);

// ---------- Sound & speech ----------
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(freq, dur = 0.15, type = 'sine', when = 0, vol = 0.18) { if (!S.settings.sfx) return; vol *= (S.settings.sfxVol ?? 0.8) * 1.3; if (vol <= 0) return; const ac = audio(); if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq; const t = ac.currentTime + when; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05); }
const SFX = {
  good() { tone(660, .14, 'triangle'); tone(880, .14, 'triangle', .1); tone(1320, .25, 'triangle', .2); },
  bad() { tone(300, .18, 'sine'); tone(240, .25, 'sine', .14); },
  coin() { tone(1180, .08, 'square', 0, .07); tone(1580, .18, 'square', .07, .07); },
  tap() { tone(520, .06, 'triangle', 0, .1); },
  win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, .2, 'triangle', i * .12)); },
  pop() { tone(900 + Math.random() * 400, .08, 'sine', 0, .15); },
};
function enVoices() { try { return speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); } catch (e) { return []; } }
let bestVoice;
function pickVoice() {
  const vs = (() => { try { return speechSynthesis.getVoices(); } catch (e) { return []; } })();
  if (S.settings.voice) { const v = vs.find(v => v.name === S.settings.voice); if (v && voiceScore(v, navigator.onLine !== false) >= 0) return v; }
  if (bestVoice === undefined || !vs.includes(bestVoice)) bestVoice = rankVoices(vs, navigator.onLine !== false)[0] || null;
  return bestVoice;
}
// One place to set up every utterance: the best voice, her speed, and a touch of extra pitch for the
// plain voices only (it makes the natural voices sound worse).
function utter(text) {
  const u = new SpeechSynthesisUtterance(text), v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
  u.rate = S.settings.rate || 0.9; u.pitch = v && voiceQuality(v) !== 'standard' ? 1 : 1.08;
  return u;
}
function speak(text, btn) {
  // Tapping a speaker button while it is talking stops it
  if (btn && btn.classList.contains('on')) { stopSpeech(); btn.classList.remove('on'); return; }
  text = stripTags(text).replace(/_+/g, ' blank ').replace(/🔊/g, '');
  if ('speechSynthesis' in window) {
    try {
      speechSynthesis.cancel();
      const u = utter(text);
      const tok = Timers.token; Music.duck(true); u.onend = u.onerror = () => { Music.duck(false); if (btn && tok === Timers.token) btn.classList.remove('on'); }; if (btn) btn.classList.add('on');
      speechSynthesis.speak(u); return;
    } catch (e) { }
  }
}
if ('speechSynthesis' in window) { speechSynthesis.onvoiceschanged = () => { bestVoice = undefined; if (cur && cur.screen === 'settings') render(); }; speechSynthesis.getVoices(); }
// Speaks lines one after another, lighting up each line's element while it is read.
// A watchdog keeps it moving if a device never reports the end of an utterance (or has no voice).
function speakLines(lines, btn, opts = {}) {
  stopSpeech();
  const minMs = opts.minMs || 800;
  lines.forEach(l => { if (!l.els) l.els = l.el ? [l.el] : []; });
  const tok = Timers.token; let i = 0;
  const clear = () => lines.forEach(l => l.els.forEach(e => e && e.classList.remove('reading')));
  const done = () => { clear(); Music.duck(false); if (btn) btn.classList.remove('on'); };
  if (btn) btn.classList.add('on'); Music.duck(true);
  const step = () => {
    if (tok !== Timers.token) return clear();
    if (i >= lines.length) return done();
    const line = lines[i++]; let moved = false; const t0 = Date.now();
    // each line stays lit a minimum time, even if speech ends instantly (no voice / muted)
    const next = () => { if (moved) return; moved = true; Timers.later(() => { line.els.forEach(e => e && e.classList.remove('reading')); Timers.later(step, 200); }, Math.max(0, minMs - (Date.now() - t0))); };
    clear(); line.els.forEach(e => e && e.classList.add('reading')); if (line.onstart) try { line.onstart(); } catch (e) { }
    Timers.later(next, 1500 + line.text.length * 110);
    try {
      if (!('speechSynthesis' in window)) return;
      const u = utter(stripTags(line.text));
      u.onend = u.onerror = next; speechSynthesis.speak(u);
    } catch (e) { }
  };
  step();
}
function stopSpeech() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { } try { Music.duck(false); } catch (e) { } }

// ---------- Art: mascot, lanterns, pet ----------
function pipSVG(cls = '') {
  return `<svg class="${cls}" viewBox="0 0 120 120"><defs><radialGradient id="glw"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffc857" stop-opacity=".7"/><stop offset="1" stop-color="#ffc857" stop-opacity="0"/></radialGradient></defs>
  <circle cx="98" cy="78" r="24" fill="url(#glw)"/>
  <path d="M30 34 L36 14 L46 30Z M90 34 L84 14 L74 30Z" fill="#4c7a52"/>
  <ellipse cx="60" cy="68" rx="38" ry="42" fill="#6a9a62"/><ellipse cx="60" cy="80" rx="24" ry="26" fill="#f6e7c8"/>
  <path d="M40 78 q4 4 8 0 M52 86 q4 4 8 0 M64 78 q4 4 8 0 M58 94 q4 4 8 0" stroke="#d8c39a" stroke-width="2" fill="none"/>
  <circle cx="45" cy="52" r="15" fill="#fff"/><circle cx="75" cy="52" r="15" fill="#fff"/>
  <circle cx="47" cy="54" r="8" fill="#2f2540"/><circle cx="73" cy="54" r="8" fill="#2f2540"/><circle cx="50" cy="50" r="3" fill="#fff"/><circle cx="76" cy="50" r="3" fill="#fff"/>
  <path d="M55 64 L65 64 L60 72Z" fill="#f2a33a"/>
  <ellipse cx="34" cy="62" rx="5" ry="3" fill="#f2a0a8" opacity=".7"/><ellipse cx="86" cy="62" rx="5" ry="3" fill="#f2a0a8" opacity=".7"/>
  <path d="M22 70 q-6 18 10 28" stroke="#4c7a52" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M96 66 q8 2 4 12" stroke="#4c7a52" stroke-width="8" fill="none" stroke-linecap="round"/>
  <line x1="100" y1="62" x2="100" y2="68" stroke="#7a5c3e" stroke-width="2"/>
  <rect x="92" y="68" width="16" height="20" rx="6" fill="#ffcf5c" stroke="#c98f1f" stroke-width="2"/><rect x="95" y="72" width="10" height="12" rx="4" fill="#fff6c7"/>
  <path d="M46 108 l-4 6 M50 108 l0 7 M54 108 l4 6 M66 108 l-4 6 M70 108 l0 7 M74 108 l4 6" stroke="#f2a33a" stroke-width="3" stroke-linecap="round"/></svg>`;
}
// Painted Pip when the art file exists, else the drawn one
function pipArt(name, cls, size) { return ART_FILES.includes(name) ? `<img class="${cls} pipimg" src="art/${name}.webp" alt="Pip the owl" decoding="async"${size ? ` width="${size}" height="${size}"` : ''}>` : (size ? pipSVG(cls).replace('<svg', `<svg width="${size}" height="${size}"`) : pipSVG(cls)); }
function lanternSVG(n, color, locked, stars) {
  const c = locked ? '#b9aec6' : color;
  return `<svg class="lan" viewBox="0 0 62 76"><line x1="31" y1="0" x2="31" y2="8" stroke="#7a5c3e" stroke-width="2"/><rect x="21" y="7" width="20" height="6" rx="2" fill="#4a3d5c"/>
  ${locked ? '' : `<ellipse cx="31" cy="40" rx="30" ry="30" fill="${c}" opacity=".25"/>`}
  <path d="M10 22 Q31 8 52 22 Q60 40 52 58 Q31 72 10 58 Q2 40 10 22Z" fill="${c}" stroke="#4a3d5c" stroke-width="2"/>
  <path d="M20 16 Q14 40 20 64 M42 16 Q48 40 42 64 M31 13 L31 67" stroke="#4a3d5c" stroke-width="1" opacity=".35" fill="none"/>
  <rect x="23" y="64" width="16" height="6" rx="2" fill="#4a3d5c"/><line x1="31" y1="70" x2="31" y2="76" stroke="#f2a33a" stroke-width="3"/>
  <text x="31" y="47" text-anchor="middle" font-size="${locked ? 18 : 22}" font-weight="700" fill="#fff" font-family="ui-rounded,sans-serif" stroke="#4a3d5c" stroke-width="0.8">${locked ? '🔒' : n}</text></svg>`;
}
function petSVG(p, cls = '', opts = {}) {
  const col = PET_COLORS.find(c => c.id === p.color) || PET_COLORS[0];
  const acc = id => PET_ACC.find(a => a.id === id);
  const head = acc(p.wear.head), face = acc(p.wear.face), neck = acc(p.wear.neck), friend = acc(p.wear.friend);
  const happy = opts.pose === 'joy' || opts.pose === 'sleep';
  return `<svg class="${cls}" viewBox="0 0 200 200">
  <ellipse cx="100" cy="182" rx="56" ry="9" fill="#000" opacity=".12"/>
  <path d="M100 38 q-6 -20 -24 -22 q4 16 24 22Z" fill="#6fae63"/><path d="M100 38 q8 -24 30 -22 q-6 18 -30 22Z" fill="#86c47a"/>
  <path d="M100 40 C150 40 170 82 168 118 C166 160 138 178 100 178 C62 178 34 160 32 118 C30 82 50 40 100 40Z" fill="${col.c}" stroke="${col.d}" stroke-width="4"/>
  <ellipse cx="54" cy="66" rx="12" ry="20" fill="${col.c}" stroke="${col.d}" stroke-width="4" transform="rotate(-25 54 66)"/>
  <ellipse cx="146" cy="66" rx="12" ry="20" fill="${col.c}" stroke="${col.d}" stroke-width="4" transform="rotate(25 146 66)"/>
  <ellipse cx="100" cy="140" rx="40" ry="30" fill="#fff" opacity=".45"/>
  ${happy ? `<path d="M64 102 q10 -12 20 0" stroke="#2f2540" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M116 102 q10 -12 20 0" stroke="#2f2540" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : `<circle cx="74" cy="100" r="8" fill="#2f2540"/><circle cx="126" cy="100" r="8" fill="#2f2540"/><circle cx="77" cy="97" r="3" fill="#fff"/><circle cx="129" cy="97" r="3" fill="#fff"/>`}
  <ellipse cx="58" cy="118" rx="10" ry="6" fill="#f59fb0" opacity=".7"/><ellipse cx="142" cy="118" rx="10" ry="6" fill="#f59fb0" opacity=".7"/>
  ${opts.pose === 'sleep' ? `<path d="M92 122 q8 6 16 0" fill="none" stroke="#2f2540" stroke-width="3" stroke-linecap="round"/><text x="150" y="60" font-size="26">💤</text>` : opts.pose === 'eat' ? `<ellipse cx="100" cy="122" rx="10" ry="8" fill="#e86a7f" stroke="#2f2540" stroke-width="3"/>` : `<path d="M88 118 q12 14 24 0" fill="#e86a7f" stroke="#2f2540" stroke-width="3"/>`}
  <ellipse cx="76" cy="178" rx="14" ry="7" fill="${col.d}"/><ellipse cx="124" cy="178" rx="14" ry="7" fill="${col.d}"/>
  ${neck ? `<text x="100" y="168" font-size="40" text-anchor="middle">${neck.e}</text>` : ''}
  ${face ? `<text x="100" y="114" font-size="64" text-anchor="middle">${face.e}</text>` : ''}
  ${head ? `<text x="100" y="52" font-size="52" text-anchor="middle">${head.e}</text>` : ''}
  ${friend ? `<text x="170" y="60" font-size="34" text-anchor="middle" class="bob">${friend.e}</text>` : ''}
  </svg>`;
}

// ---------- Helpers ----------
// Every timeout/interval tied to a screen goes through Timers. Navigation bumps the token and clears them,
// so a delayed "next question", spoken line or game tick can never fire on the wrong screen.
const Timers = {
  token: 0, outs: new Set(), ints: new Set(),
  later(fn, ms) { const tok = this.token; const id = setTimeout(() => { this.outs.delete(id); if (tok === this.token) fn(); }, ms); this.outs.add(id); return id; },
  every(fn, ms) { const tok = this.token; const id = setInterval(() => { if (tok === this.token) fn(); else clearInterval(id); }, ms); this.ints.add(id); return id; },
  clear(id) { clearTimeout(id); clearInterval(id); this.outs.delete(id); this.ints.delete(id); },
  reset() { this.token++; this.outs.forEach(clearTimeout); this.ints.forEach(clearInterval); this.outs.clear(); this.ints.clear(); },
};
const isHidden = () => document.visibilityState === 'hidden';
const $ = sel => document.querySelector(sel);
const app = () => document.getElementById('app');
const calm = () => S.settings.calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function applyCalm() { document.body.classList.toggle('calm', !!S.settings.calm); }
// Moves keyboard/screen-reader focus to the main content of a new screen without scrolling.
function focusMain(sel) { const el = $(sel); if (el) { el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }); } catch (e) { } } }
function toast(msg, ms = 1800) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); t.innerHTML = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function addCoins(n) { S.coins = Math.max(0, S.coins + n); if (n > 0) S.totalCoins += n; }
// Modals belong to the screen that opened them and close on navigation. A modal acts at most once.
function modal(html, onClick, opts = {}) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
  let done = false;
  m.addEventListener('click', e => { if (done) return; const b = e.target.closest('[data-m]'); if (e.target === m) { if (opts.sticky) return; done = true; m.remove(); return; } if (!b) return; done = true; const r = onClick ? onClick(b.dataset.m, b, m) : null; if (r === false) done = false; else m.remove(); });
  document.body.appendChild(m); return m;
}
function closeModals() { document.querySelectorAll('.modal').forEach(m => m.remove()); }
function confirmBuy(name, e, price, then) {
  if (S.coins < price) { modal(`<div class="bigemoji">${e}</div><h3>${esc(name)}</h3><p style="font-size:20px">You need <b>${price - S.coins}</b> more 🪙.<br>Finish lessons to earn coins!</p><button class="btn" data-m="ok">OK</button>`); SFX.bad(); return; }
  modal(`<div class="bigemoji">${e}</div><h3>Buy ${esc(name)}?</h3><p style="font-size:20px">It costs <b>${price} 🪙</b>. You have ${S.coins} 🪙.</p><div class="row center"><button class="btn ghost" data-m="no">Not now</button><button class="btn amber" data-m="yes">Yes, buy it!</button></div>`, k => { if (k === 'yes') { if (!spendCoins(S, price)) { SFX.bad(); return; } SFX.coin(); then(); save(); checkTrophies(); render(); } });
}
function confetti() {
  if (calm()) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
  const x = c.getContext('2d'); const cols = ['#f4b942', '#e9839b', '#4f9fa0', '#86b47a', '#8b55c9', '#fff'];
  const P = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4, r: 4 + Math.random() * 6, a: Math.random() * 6, c: R.pick(cols) }));
  let f = 0; (function step() { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.a += .1; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (f++ < 200) requestAnimationFrame(step); else c.remove(); })();
}
function checkTrophies() {
  const got = [];
  TROPHIES.forEach(t => { if (!S.trophies.includes(t.id) && t.test(S)) { S.trophies.push(t.id); got.push(t); } });
  if (got.length) { save(); Timers.later(() => { SFX.win(); toast(`🏆 New trophy: ${got.map(t => t.e + ' ' + t.name).join(', ')}`, 3200); }, 600); }
}
// Mochi never loses anything while Addison is away (no heart decay). Kept as a no-op for old callers.
function tickPet() { }

// ---------- Time limit ----------
// Learning-time counter. Grown-up screens (PIN entry and the dashboard) never count and are never interrupted,
// so a parent can always get in to change the limit. A lesson already in progress may finish; the rest screen
// lifts itself after midnight or when a grown-up raises/clears the limit.
const GROWNUP_SCREENS = ['pin', 'parent', 'report'];
setInterval(() => {
  if (isHidden() || GROWNUP_SCREENS.includes(cur.screen)) return;
  if (S.time.day !== today()) { S.time = { day: today(), sec: 0 }; save(); }
  if (cur.screen === 'rest') { if (!timeUp()) go('home'); return; }
  S.time.sec++;
  dayEntry(S)[timeCategory()]++;
  if (cur.screen === 'play' && gameLimitUp()) endGameForLimit();
  if (S.time.sec % 30 === 0) save();
  if (timeUp() && !['lesson', 'results'].includes(cur.screen)) go('rest');
}, 1000);
// Learning vs games vs everything else (shop, pet, village…), for the grown-ups' weekly view
// Mochi time is split into care (rooms, feeding, cooking, bath, dressing) and play (playroom, adventures); it never counts
// toward the ticket-game limit. A separate Mochi play limit is an owner decision and is not added here.
function timeCategory() {
  if (['levels', 'lesson', 'results', 'teach'].includes(cur.screen)) return 'learn';
  if (cur.screen === 'play') return 'play';
  if (cur.screen === 'pet') return typeof mochiTimeKind === 'function' ? mochiTimeKind() : 'petcare';
  return 'other';
}
function gameLimitUp() { return S.settings.gameLimit > 0 && (S.daily[today()] || {}).play >= S.settings.gameLimit * 60; }
function timeUp() { return S.settings.limit > 0 && S.time.day === today() && S.time.sec >= S.settings.limit * 60; }

// ---------- Router ----------
let cur = { screen: 'home', p: {} };
function go(screen, p = {}) {
  Timers.reset(); stopSpeech(); closeModals(); stopGame(); document.querySelectorAll('.confetti').forEach(c => c.remove());
  if (typeof resetMochi === 'function' && (cur.screen === 'pet' || screen === 'pet')) resetMochi(screen === 'pet' ? p : {}); // a care activity never outlives its screen
  if (cur.screen === 'pin' && screen !== 'pin') resetPinEntry();
  if (GROWNUP_SCREENS.includes(cur.screen) && !GROWNUP_SCREENS.includes(screen)) parentAuth = false;
  if (cur.screen === 'lesson' && screen !== 'lesson') L = null;
  if ((screen === 'parent' || screen === 'report') && !parentAuth) { screen = 'pin'; p = {}; }
  const allowed = ['parent', 'pin', 'report', 'rest', 'results'].includes(screen) || (screen === 'lesson' && p.resume);
  if (timeUp() && !allowed) { screen = 'rest'; p = {}; }
  cur = { screen, p }; render(); window.scrollTo(0, 0); Music.sync(); showSaveBanner(); showUpdateBanner();
}
// A re-render of the same screen (a small update) keeps the scroll position and the focused control, so
// keyboard and switch users don't lose their place. A new screen (go) starts at the top instead.
let lastRendered = null;
function focusKey(el) {
  const at = [...el.attributes].filter(x => x.name === 'id' || x.name.startsWith('data-'));
  return at.length ? el.tagName.toLowerCase() + at.map(x => `[${x.name}="${(window.CSS && CSS.escape) ? CSS.escape(x.value) : x.value.replace(/"/g, '')}"]`).join('') : null;
}
function render() {
  const same = lastRendered === cur, y = window.scrollY, a = document.activeElement;
  const key = same && a && a !== document.body && app().contains(a) ? focusKey(a) : null;
  const f = SCREENS[cur.screen]; app().innerHTML = f(cur.p); if (AFTER[cur.screen]) AFTER[cur.screen](cur.p);
  lastRendered = cur;
  if (!same) return;
  if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
  if (key) { let el = null; try { el = app().querySelector(key); } catch (e) { } if (el && !el.disabled) try { el.focus({ preventScroll: true }); } catch (e) { } }
}
const inLesson = () => cur.screen === 'lesson';
const AFTER = {};

function topbar(title, back = 'home', extra = '') {
  return `<div class="topbar">${back ? `<button class="iconbtn" data-go="${back}" aria-label="Back">⬅️</button>` : ''}<div class="title">${title}</div>${extra}
  <span class="pill"><span class="ico">🪙</span>${S.coins}</span><span class="pill" title="Game tickets"><span class="ico">🎟️</span>${S.tickets}</span></div>`;
}

const SCREENS = {};
// ---------- HOME ----------
const GREETS = n => [`Hi ${n}! Pick a lesson to earn coins.`, `Welcome back, ${n}! The lanterns are glowing for you.`, `Ready to learn, ${n}? Every lesson earns a game ticket!`, `${n}, you're a superstar learner!`, `Let's light up a new lantern today, ${n}!`];
SCREENS.home = () => {
  const subj = SUBJECTS.map(s => { const pr = S.prog[s.key]; const done = Object.keys(pr.best).filter(k => pr.best[k] >= PASS).length; const img = ART_FILES.includes('region_' + s.key); return `<button class="card subj ${img ? 'hasart' : ''}" style="--tint:${s.tint}" data-subj="${s.key}" aria-label="${s.name}, level ${Math.min(pr.unlocked, 10)} of 10">${img ? `<img class="sart" src="art/region_${s.key}.webp" alt="" decoding="async">` : ''}<span class="se">${s.emoji}</span><span class="sn">${s.name}</span><span class="sl">${s.region} · Level ${Math.min(pr.unlocked, 10)} of 10</span><span class="bar"><i style="width:${done * 10}%"></i></span></button>`; }).join('');
  const rec = recommendation(S);
  const suggest = rec ? `<div class="suggest card"><span class="se">${rec.kind === 'assigned' ? '📌' : rec.kind === 'practice' ? '💪' : '🔁'}</span><div class="stext"><b>Pip suggests: ${esc(rec.label)}</b><small>${esc(rec.why)}</small></div><button class="btn amber" data-start="${rec.subj}:${rec.lvl}" data-kind="${rec.kind}">Let's go ➜</button></div>` : '';
  return `<div class="topbar"><div class="title">${esc(S.name)}'s Lanternwood<small>A magical place to learn</small></div>
    <span class="pill"><span class="ico">🪙</span>${S.coins}</span><span class="pill"><span class="ico">🎟️</span>${S.tickets}</span>
    <button class="iconbtn gear" id="gear" aria-label="Grown-ups (hold)">⚙️</button></div>
  <div class="hero">${pipArt('pip_hello', 'mascot bob')}<div class="bubble">${R.pick(GREETS(esc(S.name)))}</div></div>
  ${suggest}<div class="grid subjects">${subj}</div>
  <div class="sectionh">✨ Fun Zone</div>
  <div class="grid treats">
    <button class="card treat" data-go="games"><span class="te">🎮</span>Games<small>${S.tickets} ticket${S.tickets === 1 ? '' : 's'}</small></button>
    <button class="card treat" data-go="shop"><span class="te">🛍️</span>Prize Shop<small>Spend your coins</small></button>
    <button class="card treat" data-go="pet"><span class="te">${typeof mochiSvg === 'function' && typeof MOCHI_ART === 'object' && MOCHI_ART['stage-1-idle'] ? `<span class="homemochi">${mochiSvg(formStage(currentForm(S.pet)), 'happy', S.pet.color)}</span>` : '🐾'}</span>${esc(S.pet.name)}<small>💚 Friend level ${petLevel(S.pet.xp)}</small></button>
    <button class="card treat" data-go="stickers"><span class="te">📒</span>Sticker Book<small>${Object.keys(S.stickers).length}/${STICKERS.length}</small></button>
    <button class="card treat" data-go="village"><span class="te">🏡</span>My Village<small>${S.village.plots.filter(Boolean).length}/12 spots</small></button>
    <button class="card treat" data-go="settings"><span class="te">🎵</span>Settings<small>Music, sounds, voice</small></button>
  </div>`;
};
AFTER.home = () => {
  // hold-to-open grown-up gear
  const g = $('#gear'); let t = null;
  const start = e => { e.preventDefault(); g.style.background = 'rgba(255,255,255,.6)'; t = Timers.later(() => { g.style.background = ''; go('pin'); }, 1800); };
  const end = () => { Timers.clear(t); g.style.background = ''; };
  g.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => g.addEventListener(ev, end));
  g.addEventListener('click', () => toast('Grown-ups: press and hold ⚙️'));
};

// ---------- LEVELS ----------
SCREENS.levels = ({ subj }) => {
  const s = SUBJ[subj], pr = S.prog[subj];
  const cards = s.levels.map((L, i) => { const n = i + 1, locked = n > pr.unlocked, best = pr.best[n]; return `<button class="card lvl ${locked ? 'locked' : ''}" data-lvl="${n}" ${locked ? 'data-locked="1"' : ''}>${lanternSVG(n, s.color, locked)}<span class="ln">${esc(L.title)}</span><span class="ld">${esc(L.desc)}</span>${best !== undefined ? `<span class="best">${best >= PASS ? '⭐' : ''} Best: ${best}/10</span>` : (locked ? '' : '<span class="best">New!</span>')}</button>`; }).join('');
  const top = Math.min(pr.unlocked, s.levels.length);
  const teachRow = (teachIdFor(subj, top) ? `<button class="btn small ghost" data-teach="${top}">📖 Learn with Pip: ${esc(s.levels[top - 1].title)}</button>${top > 1 ? '<button class="btn small ghost" data-act="teachpick">📚 Other lessons with Pip</button>' : ''}` : '') + (subj === 'health' ? '<button class="btn small ghost" data-act="breatheopen">🌬️ Breathe with Pip</button>' : '');
  const banner = ART_FILES.includes('region_' + subj) ? `<div class="regionbanner"><img src="art/region_${subj}.webp" alt="" decoding="async"><span>${s.region}</span></div>` : '';
  return topbar(`${s.emoji} ${s.name}<small>Score 8 out of 10 to light the next lantern</small>`) + banner + (teachRow ? `<div class="row" style="margin-bottom:12px">${teachRow}</div>` : '') + `<div class="grid levels">${cards}</div>`;
};

// ---------- LESSON ----------
// L holds the whole lesson (exact questions, position and answers). It is saved after every answer, so
// closing the app mid-lesson resumes at the same question with the same score.
let L = null; // L.sel = index of the selected (not yet checked) choice; never saved
const CHEERS = ['Great job!', 'You got it!', 'Super!', 'Awesome!', 'Yes! Way to go!', 'Brilliant!', 'Correct!', 'Nice thinking!', 'Wonderful!', 'You\'re a star!'];
const OOPS = ['Good try!', 'Almost!', 'Nice try!', 'Oops, not quite.'];
function startLesson(subj, lvl, opts = {}) {
  if (timeUp()) return go('rest');
  if (!opts.skipTeach && shouldTeach(subj, lvl)) return openTeach(subj, lvl);
  const levels = SUBJ[subj].levels;
  let qs;
  try { qs = buildLesson(levels[lvl - 1].gens(), QCOUNT, levels.slice(0, lvl - 1).reverse().map(x => x.gens())); }
  catch (e) { console.error(e); SFX.bad(); toast('🦉 Pip couldn\'t get this lantern ready. Please try another one!', 3500); return; }
  L = { id: newLessonId(), subj, lvl, qs, i: 0, marks: [], hinted: [], answered: false, typed: '', started: Date.now(), kind: opts.kind || 'lesson' };
  Store.saveLesson(L);
  go('lesson');
}
function resumeLesson() {
  const saved = Store.loadLesson();
  if (!saved) return false;
  if (!validLessonSnapshot(saved, S)) { Store.clearLesson(); return false; }
  L = Object.assign({ hinted: [] }, saved, { answered: false, typed: '' });
  if (L.marks[L.i] === true || L.marks[L.i] === false) L.i++; // the last question was already answered
  if (L.i >= QCOUNT) { finishLesson(); return true; }
  go('lesson', { resume: true });
  Timers.later(() => toast(`👋 Welcome back! Picking up at question ${L.i + 1} of ${QCOUNT}.`, 2600), 300);
  return true;
}
SCREENS.lesson = () => {
  const q = L.qs[L.i], s = SUBJ[L.subj];
  const dots = L.qs.map((_, k) => `<i class="${k < L.i ? (L.marks[k] ? 'ok' : 'no') : k === L.i ? 'cur' : ''}" aria-hidden="true"></i>`).join('');
  let body;
  if (q.type === 'mc') {
    const n = q.choices.length;
    const isNum = q.style === 'num';
    const readBtn = canReadAnswers(q)
      ? `<button class="btn amber readans" data-act="readans" aria-label="Read the answers out loud">🔊 Read the answers</button>`
      : `<button class="btn ghost readans" disabled title="These answers would give it away if read out loud">🔇 Read these yourself</button>`;
    const gone = (L.removed || [])[L.i];
    body = `<div class="choices ${n === 3 ? 'n3' : ''}" role="group" aria-label="Answers">${q.choices.map((c, k) => `<button class="choice ${isNum ? 'num' : ''}${k === gone ? ' gone' : ''}" data-ch="${k}" aria-pressed="false"${k === gone ? ' disabled aria-label="Not this one"' : ''}>${c.label}</button>`).join('')}</div>
    <div class="lessonactions" id="acts">${readBtn}${hasHint(q) ? hintBtn() : ''}<button class="btn checkbtn" data-act="check" disabled>✔ Check</button></div>`;
  } else if (q.type === 'order') {
    if (!L.built) L.built = [];
    body = `<div id="build">${buildArea(q)}</div>
    <div class="lessonactions" id="acts"><button class="btn amber readans" data-act="readtiles" aria-label="Read the tiles out loud">🔊 Read the tiles</button><button class="btn ghost" data-act="unbuild">↩️ Undo</button><button class="btn checkbtn" data-act="check" ${L.built.length === q.tiles.length ? '' : 'disabled'}>✔ Check</button></div>`;
  } else if (q.type === 'clock') {
    if (!L.clock) L.clock = q.start;
    body = `<div id="clockset">${clockArea(q)}</div>
    <div class="lessonactions" id="acts"><button class="btn checkbtn" data-act="check">✔ Check</button></div>`;
  } else {
    body = `<div class="numdisp" id="nd">${L.typed || '&nbsp;'}</div><div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-d="${d}">${d}</button>`).join('')}<button data-d="del" aria-label="Delete">⌫</button><button data-d="0">0</button><button data-d="ok" aria-label="Check answer" style="background:var(--moss);color:#fff">✔</button></div>${q.hint && S.settings.hints !== false ? `<div class="lessonactions" id="acts">${hintBtn()}</div>` : ''}`;
  }
  return `<div class="lessonwrap"><div class="topbar"><button class="iconbtn" data-act="quit" aria-label="Quit lesson">✖️</button><div class="dots" role="img" aria-label="Question ${L.i + 1} of ${QCOUNT}">${dots}</div><span class="pill">${s.emoji} ${L.lvl}</span></div>${lessonMochi()}
  <div class="qcard"><div class="qtop"><div class="qtext reading">${q.prompt}</div><button class="speak" data-act="say" aria-label="Read to me">🔊</button></div>
  ${q.visual ? `<div class="visual">${q.visual}</div>` : ''}<div id="hintbox">${L.hinted[L.i] && q.hint ? hintBox(q) : ''}</div>${body}<div id="fb" aria-live="polite"></div></div></div>`;
};
// Tap-to-build: tiles go into the slots in the order she taps them; tap a placed tile (or Undo) to take it back.
function buildArea(q) {
  const used = new Set(L.built), cls = `tile ${q.style === 'letters' ? 'letter' : ''}`;
  const slots = q.tiles.map((_, k) => k < L.built.length ? `<button class="${cls} placed" data-unplace="${k}" aria-label="${esc(q.tiles[L.built[k]])}, tap to take back">${esc(q.tiles[L.built[k]])}</button>` : `<span class="slot" aria-hidden="true"></span>`).join(q.sep.includes('→') ? '<span class="arrow" aria-hidden="true">→</span>' : '');
  return `<div class="buildslots ${q.style === 'letters' ? 'letters' : ''}" aria-label="Your answer">${slots}</div>
  <div class="tiles" role="group" aria-label="Tiles">${q.tiles.map((t, k) => `<button class="${cls}" data-tile="${k}" ${used.has(k) || L.answered ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>`;
}
function placeTile(k) {
  const q = L.qs[L.i]; if (L.answered || L.built.includes(k)) return;
  L.built.push(k); SFX.tap(); if (S.settings.gameVoice !== false) sayTile(q.tiles[k]);
  $('#build').innerHTML = buildArea(q); $('[data-act=check]').disabled = L.built.length !== q.tiles.length;
}
function unplaceTile(pos) {
  const q = L.qs[L.i]; if (L.answered || !L.built.length) return;
  L.built.splice(pos == null ? L.built.length - 1 : pos, 1); SFX.tap();
  $('#build').innerHTML = buildArea(q); $('[data-act=check]').disabled = true;
}
const sayTile = t => speak(t.length === 1 ? t.toUpperCase() : t);
// Set-the-clock: − / + for the hour and the minutes, and a live clock face.
function clockArea(q) {
  const [h, m] = L.clock.split(':').map(Number);
  return `<div class="visual">${clockSVG(h, m)}</div><div class="clockctl">
    <div class="cgroup"><span>Hour</span><button class="btn small" data-clk="h-" aria-label="Hour back">−</button><b>${h}</b><button class="btn small" data-clk="h+" aria-label="Hour forward">+</button></div>
    <div class="cgroup"><span>Minutes</span><button class="btn small" data-clk="m-" aria-label="Minutes back">−</button><b>${String(m).padStart(2, '0')}</b><button class="btn small" data-clk="m+" aria-label="Minutes forward">+</button></div></div>`;
}
function turnClock(dir) {
  const q = L.qs[L.i]; if (L.answered) return;
  let [h, m] = L.clock.split(':').map(Number);
  if (dir[0] === 'h') h = dir[1] === '+' ? h % 12 + 1 : (h + 10) % 12 + 1;
  else { m += dir[1] === '+' ? q.step : -q.step; if (m >= 60) { m = 0; h = h % 12 + 1; } if (m < 0) { m = 60 - q.step; h = (h + 10) % 12 + 1; } }
  L.clock = fmtTime(h, m); SFX.tap(); $('#clockset').innerHTML = clockArea(q);
}
const hintBtn = () => `<button class="btn ghost" data-act="hint" aria-label="Show a hint">💡 Hint</button>`;
function hintBox(q) { return `<div class="hintcard"><div class="hinttext">💡 ${esc(hintText(q.hint))}</div>${lanternFrame(q.hint)}<div class="center"><button class="btn small amber" data-act="hintcount">🔢 Count with me</button></div></div>`; }
// Math questions get a lantern picture; any other question with 3+ answers gets one wrong answer taken away.
const hasHint = q => S.settings.hints !== false && (!!q.hint || (q.type === 'mc' && q.choices.length >= 3));
function showHint() {
  const q = L.qs[L.i]; if (!hasHint(q) || L.answered || L.hinted[L.i]) return;
  L.hinted[L.i] = true;
  if (q.hint) { Store.saveLesson(L); $('#hintbox').innerHTML = hintBox(q); return speak(hintText(q.hint)); }
  const k = hintRemoves(q); (L.removed || (L.removed = []))[L.i] = k;
  if (L.sel === k) { L.sel = null; const c = $('[data-act=check]'); if (c) c.disabled = true; }
  Store.saveLesson(L);
  const b = document.querySelector(`[data-ch="${k}"]`);
  if (b) { b.classList.remove('sel'); b.classList.add('gone'); b.disabled = true; b.setAttribute('aria-label', 'Not this one'); }
  const hb = $('[data-act=hint]'); if (hb) hb.disabled = true;
  $('#hintbox').innerHTML = `<div class="hintcard"><div class="hinttext">💡 Pip took away one answer that isn't right. Think about the others!</div></div>`;
  speak("Here's a hint. I took away one answer that isn't right.");
}
function hintCount(q) {
  const h = q.hint, els = [...document.querySelectorAll('#hintbox .ml, #practice .ml')].filter(e => !e.classList.contains('empty') && !e.classList.contains('gone'));
  els.forEach(e => { e.classList.remove('counted'); e.querySelector('.mln').textContent = ''; });
  const lines = els.map((e, i) => ({ text: String(i + 1), els: [e], onstart: () => { e.classList.add('counted'); e.querySelector('.mln').textContent = i + 1; } }));
  if (h.kind === 'missing') { const empties = [...document.querySelectorAll('#hintbox .ml.empty, #practice .ml.empty')]; empties.forEach((e, j) => lines.push({ text: String(h.a + j + 1), els: [e], onstart: () => { e.classList.add('counted'); e.querySelector('.mln').textContent = h.a + j + 1; } })); }
  speakLines(lines, null, { minMs: 500 });
}
// "Try one like it": a practice question after a mistake. Practice never changes the score or mastery.
// Which generators made this lesson's questions: pool 0 is the level, then easier levels as fallbacks.
function lessonPools() { const lv = SUBJECTS.find(s => s.key === L.subj).levels; return [lv[L.lvl - 1], ...lv.slice(0, L.lvl - 1).reverse()]; }
function likeFor(q) { if (q.hint) return similarQ(q); const pool = lessonPools()[q.pool || 0]; return pool && q.gi != null ? likeQ(q, pool.gens()) : null; }
function showPractice() {
  const q = L.qs[L.i]; if (!L.answered) return;
  const p = likeFor(q); if (!p) return;
  L.practiceQ = p; L.practiceSel = null; L.practiceDone = false;
  if (!q.hint) {
    const isNum = p.style === 'num';
    $('#practicebox').innerHTML = `<div class="hintcard" id="practice"><div class="hinttext">🔁 Practice (doesn't count)</div><div class="qtext reading" style="font-size:22px">${p.prompt}</div>${p.visual ? `<div class="visual">${p.visual}</div>` : ''}
      <div class="choices ${p.choices.length === 3 ? 'n3' : ''}" role="group" aria-label="Practice answers">${p.choices.map((c, k) => `<button class="choice ${isNum ? 'num' : ''}" data-pch="${k}" aria-pressed="false">${c.label}</button>`).join('')}</div>
      <div class="lessonactions">${p.readChoices !== false || S.settings.readAnswers !== 'smart' ? '<button class="btn small amber" data-act="preadans">🔊 Read the answers</button>' : ''}<button class="btn small checkbtn" data-act="pcheck" disabled>✔ Check</button></div><div id="pfb" aria-live="polite"></div></div>`;
    return speak(p.say);
  }
  $('#practicebox').innerHTML = `<div class="hintcard" id="practice"><div class="hinttext">🔁 Practice (doesn't count): <b>${esc(p.prompt)}</b></div>${lanternFrame(p.hint)}
    <div class="choices n3" role="group" aria-label="Practice answers">${p.choices.map((c, k) => `<button class="choice num" data-pch="${k}" aria-pressed="false">${c.label}</button>`).join('')}</div>
    <div class="lessonactions"><button class="btn small amber" data-act="preadans">🔊 Read the answers</button><button class="btn small amber" data-act="hintcount">🔢 Count with me</button><button class="btn small checkbtn" data-act="pcheck" disabled>✔ Check</button></div><div id="pfb" aria-live="polite"></div></div>`;
  speak(p.say);
}
AFTER.lesson = () => { const q = L.qs[L.i]; focusMain('.qtext'); if (q.autoSay || S.settings.autoRead) Timers.later(() => speak(q.say, $('.speak')), 250); };
function answer(ok, chosenEl) {
  if (!L || L.answered) return; L.answered = true;
  Timers.reset(); stopSpeech(); // stop "Read the answers" if it is still going
  document.querySelectorAll('.choice').forEach(b => { b.classList.remove('sel', 'reading'); b.removeAttribute('aria-pressed'); b.disabled = true; });
  const q = L.qs[L.i]; L.marks[L.i] = ok;
  Store.saveLesson(L); mochiReact(ok);
  const fb = $('#fb');
  if (q.type === 'mc') {
    document.querySelectorAll('.choice').forEach((b, k) => { const v = q.choices[k].value; if (v === q.answer) b.classList.add('right'); else if (b === chosenEl) b.classList.add('wrong'); else b.classList.add('dim'); });
  } else if (q.type === 'order') {
    document.querySelectorAll('#build button').forEach(b => b.disabled = true);
    const sl = document.querySelector('.buildslots'); if (sl) sl.classList.add(ok ? 'right' : 'wrong');
  } else if (q.type === 'clock') {
    document.querySelectorAll('[data-clk]').forEach(b => b.disabled = true);
  } else { const nd = $('#nd'); nd.style.borderColor = ok ? 'var(--good)' : 'var(--bad)'; }
  const acts = $('#acts'); if (acts) acts.remove();
  const nextBtn = `${!ok && (q.hint || (q.gi != null && q.type === 'mc')) ? '<div id="practicebox"><div class="center" style="margin-top:10px"><button class="btn ghost" data-act="trylike">🔁 Try one like it</button></div></div>' : ''}<div class="center" style="margin-top:12px"><button class="btn" data-act="next">${L.i + 1 < QCOUNT ? 'Next ➜' : 'See my score ➜'}</button></div>`;
  if (ok) {
    SFX.good(); const c = R.pick(CHEERS);
    fb.innerHTML = `<div class="feedback good"><span class="fe">🌟</span><b>${c}</b></div>${nextBtn}`;
  } else {
    SFX.bad();
    const ansLabel = q.type === 'mc' ? q.choices.find(c => c.value === q.answer).label : q.type === 'order' ? esc(q.answer.split('|').join(q.sep)) : esc(q.answer);
    const showAns = q.type === 'order' || q.type === 'clock' ? `The answer is <b>${ansLabel}</b>.` : q.type === 'num' ? `The answer is <b>${esc(q.answer)}</b>.` : (q.style === 'swatch' || q.style === 'emoji') ? 'The right one has the green border.' : `The answer is <b>${stripTags(ansLabel)}</b>.`;
    fb.innerHTML = `<div class="feedback bad"><span class="fe">🦉</span><div>${R.pick(OOPS)} ${showAns} ${q.explain ? `<br>${esc(q.explain)}` : ''}</div></div>${nextBtn}`;
    if (q.explain) Timers.later(() => speak(R.pick(OOPS) + ' ' + q.explain), 400);
  }
}
// Tapping a choice only selects it; she can change her mind until she taps Check.
function selectChoice(k) {
  if (!L || L.answered || (L.removed && L.removed[L.i] === k)) return;
  L.sel = k; SFX.tap();
  document.querySelectorAll('.choice').forEach((b, j) => { b.classList.toggle('sel', j === k); b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
  const c = $('[data-act=check]'); if (c) c.disabled = false;
}
// Reads every choice in turn, lighting each one up as it is spoken. Stops on navigation like all speech.
// Every text answer can be read aloud. A grown-up can choose 'smart' to skip question types where hearing
// the answers gives them away (sight-word recognition, spelling choices, homophones…).
const canReadAnswers = q => q.readChoices !== false || S.settings.readAnswers !== 'smart';
// Reads a set of answer buttons in turn, lighting each one ("…or 12?").
function readButtons(btns, texts, btn) { speakLines(texts.map((t, k) => ({ text: (k === texts.length - 1 && k > 0 ? 'or, ' : '') + t + '?', el: btns[k] })), btn); }
function readAnswers(btn) {
  const q = L && L.qs[L.i]; if (!q || q.type !== 'mc' || !canReadAnswers(q)) return;
  const btns = [...document.querySelectorAll('.choice')];
  const lines = q.choices.map((c, k) => ({ text: (k === q.choices.length - 1 && k > 0 ? 'or, ' : '') + choiceSpeech(c) + '?', el: btns[k] }));
  speakLines(lines, btn);
}
// Advances only from the question it was scheduled for, so a double tap or late timer can't skip one.
function nextQ(id, at) {
  if (cur.screen !== 'lesson' || !L || L.id !== id || L.i !== at || !L.answered) return;
  L.i++; L.answered = false; L.typed = ''; L.sel = null; L.built = null; L.clock = null; L.practiceQ = null; L.practiceDone = false; L.practiceSel = null;
  Store.saveLesson(L);
  if (L.i >= L.qs.length) finishLesson(); else { Timers.reset(); stopSpeech(); render(); }
}
function finishLesson() {
  const r = applyLessonResult(S, { id: L.id, subj: L.subj, lvl: L.lvl, marks: L.marks });
  if (!r.duplicate && typeof M === 'object') M.learned = true; // CARE-02: Mochi cheers next time you visit
  const done = { subj: L.subj, lvl: L.lvl };
  if (r.duplicate) { Store.clearLesson(); L = null; return go('levels', { subj: done.subj }); }
  const outcomes = L.qs.map((q, k) => ({ skill: q.skill, ok: L.marks[k] === true, hinted: !!L.hinted[k] }));
  const newly = recordSkillOutcomes(S, L.subj, L.lvl, outcomes); logLesson(S, outcomes);
  r.masteryXp = awardMasteryXp(S, newly);
  if (S.assignment && S.assignment.subj === L.subj && S.assignment.lvl === L.lvl) S.assignment.doneDay = today();
  save(); Store.clearLesson(); checkTrophies();
  if (newly.length) Timers.later(() => toast(`🌟 Skill mastered: ${newly.map(id => esc(skillInfo(id).name)).join(', ')}!`, 3500), 1200);
  go('results', Object.assign(done, r));
}
SCREENS.results = ({ score, coins, passed, perfect, unlocked, subj, lvl, petXp, masteryXp }) => {
  const s = SUBJ[subj];
  const stars = score >= 10 ? '⭐⭐⭐' : score >= PASS ? '⭐⭐' : score >= 5 ? '⭐' : '';
  const msg = perfect ? 'PERFECT! Every single one!' : passed ? 'You did it!' : 'Good practice!';
  const sub = unlocked ? `🏮 You lit up <b>Level ${lvl + 1}</b>!` : passed ? 'Lantern still glowing bright!' : `Get ${PASS} right to light the next lantern. You can do it!`;
  return `<div class="result"><div class="card" style="text-align:center;padding:24px">
  ${pipArt(passed ? 'pip_cheer' : 'pip_hello', 'mascot bob', 140)}
  <div class="stars">${stars || '💪'}</div><h2>${msg}</h2><p style="font-size:24px;margin:4px">You got <b>${score} out of ${QCOUNT}</b></p><p style="font-size:19px">${sub}</p>
  ${petXp && petXp.xp ? `<p class="petxp" style="font-size:18px;margin:6px 0">${typeof hasMochiArt === 'function' && hasMochiArt() ? `<span class="rmochi" aria-hidden="true">${mochiFigure(S.pet, 'happy')}</span>` : '🐾'} ${esc(S.pet.name)} learned with you! <b>+${petXp.xp + (masteryXp || 0)} friendship XP</b>${petXp.levelUp ? ` · Friend level ${petXp.level}!` : ''}${petXp.newForm ? `<br>🌟 ${esc(S.pet.name)} is growing into <b>${esc(petXp.newForm.name)}</b>! Visit ${esc(S.pet.name)} to see.` : ''}</p>` : ''}
  <div class="earn"><span class="pill">🪙 +${coins}${perfect ? ' <small>(+' + PERFECT_BONUS_COINS + ' perfect bonus)</small>' : ''}</span><span class="pill">🎟️ +1 game ticket</span></div>
  <div class="row center">
    <button class="btn amber" data-go="games">🎮 Play a game</button>
    ${unlocked ? `<button class="btn" data-start="${subj}:${lvl + 1}">Next level ➜</button>` : `<button class="btn" data-start="${subj}:${lvl}">${passed ? 'Play again' : 'Try again'} 🔁</button>`}
    <button class="btn ghost" data-go="levels" data-subj2="${subj}">${s.emoji} Levels</button>
  </div></div></div>`;
};
AFTER.results = p => { if (p.passed) { confetti(); SFX.win(); } speak(p.perfect ? `Perfect score! You earned ${p.coins} coins!` : p.passed ? `You did it! ${p.score} out of 10. You earned ${p.coins} coins!` : `Good practice! You got ${p.score} out of 10. Try again to light the next lantern!`); };

// ---------- REST ----------
SCREENS.rest = () => `<div class="rest"><div>${pipSVG('mascot bob').replace('<svg', '<svg width="160" height="160"')}<h1 style="font-size:40px;margin:10px">Time to rest!</h1><p style="font-size:22px">Pip is sleepy and the lanterns are dimming.<br>Great learning today, ${esc(S.name)}! 🌙</p><p style="opacity:.7">Grown-ups: hold ⚙️ to change the time limit.</p><button class="iconbtn gear" id="gear" style="margin:auto">⚙️</button></div></div>`;
AFTER.rest = AFTER.home;

// ---------- Global click delegation ----------
document.addEventListener('click', e => {
  audio();
  const t = e.target.closest('button, [data-go], [data-subj]'); if (!t) return;
  if (t.dataset.go) { SFX.tap(); if (t.dataset.go === 'levels') return go('levels', { subj: t.dataset.subj2 }); return go(t.dataset.go, t.dataset.pview ? { view: t.dataset.pview, from: t.dataset.pfrom } : {}); }
  if (t.dataset.subj && cur.screen === 'home') { SFX.tap(); return go('levels', { subj: t.dataset.subj }); }
  if (t.dataset.lvl && cur.screen === 'levels') { if (t.dataset.locked) { SFX.bad(); toast('🔒 Finish the lantern before this one first!'); return; } return startLesson(cur.p.subj, +t.dataset.lvl); }
  if (t.dataset.start) { const [s, l] = t.dataset.start.split(':'); return startLesson(s, +l, { kind: t.dataset.kind }); }
  if (t.dataset.teach && cur.screen === 'levels') return openTeach(cur.p.subj, +t.dataset.teach);
  if (t.dataset.act === 'breatheopen' && cur.screen === 'levels') return go('breathe');
  if (t.dataset.act === 'teachpick' && cur.screen === 'levels') {
    const subj = cur.p.subj, s = SUBJ[subj], n = Math.min(S.prog[subj].unlocked, s.levels.length);
    return modal(`<h3>📚 Learn with Pip</h3><div style="display:flex;flex-direction:column;gap:8px;max-height:60vh;overflow:auto">${s.levels.slice(0, n).map((l, i) => `<button class="btn small ghost" data-m="${i + 1}">${i + 1}. ${esc(l.title)}</button>`).join('')}</div><div class="row center" style="margin-top:10px"><button class="btn ghost" data-m="x">Close</button></div>`, k => { if (k && k !== 'x' && cur.screen === 'levels') openTeach(subj, +k); });
  }
  if (cur.screen === 'lesson' && L) {
    const q = L.qs[L.i];
    if (t.dataset.act === 'say') return speak(q.say, t);
    if (t.dataset.act === 'next') return nextQ(L.id, L.i);
    if (t.dataset.act === 'quit') { const id = L.id, subj = L.subj; modal('<h3>Leave this lesson?</h3><p style="font-size:19px">You won\'t get coins for this one.</p><div class="row center"><button class="btn ghost" data-m="stay">Keep going</button><button class="btn rose" data-m="leave">Leave</button></div>', k => { if (k === 'leave' && L && L.id === id) { Store.clearLesson(); go('levels', { subj }); } }); return; }
    if (t.dataset.ch !== undefined && !L.answered) return selectChoice(+t.dataset.ch);
    if (t.dataset.act === 'check' && !L.answered && L.sel != null) { const k = L.sel; return answer(q.choices[k].value === q.answer, document.querySelector(`[data-ch="${k}"]`)); }
    if (t.dataset.act === 'readans') return readAnswers(t);
    if (t.dataset.tile !== undefined) return placeTile(+t.dataset.tile);
    if (t.dataset.unplace !== undefined) return unplaceTile(+t.dataset.unplace);
    if (t.dataset.act === 'unbuild') return unplaceTile(null);
    if (t.dataset.clk) return turnClock(t.dataset.clk);
    if (t.dataset.act === 'readtiles' && q.type === 'order') { const bs = [...document.querySelectorAll('[data-tile]')]; return speakLines(q.tiles.map((x, k) => ({ text: x.length === 1 ? x.toUpperCase() : x, el: bs[k] })), t); }
    if (t.dataset.act === 'check' && !L.answered && q.type === 'order' && L.built.length === q.tiles.length) return answer(L.built.map(k => q.tiles[k]).join('|') === q.answer);
    if (t.dataset.act === 'check' && !L.answered && q.type === 'clock') return answer(L.clock === q.answer);
    if (t.dataset.act === 'hint') return showHint();
    if (t.dataset.act === 'hintcount') return hintCount(L.practiceQ && $('#practice') ? L.practiceQ : q);
    if (t.dataset.act === 'trylike') return showPractice();
    if (t.dataset.act === 'preadans' && L.practiceQ) return readButtons([...document.querySelectorAll('[data-pch]')], L.practiceQ.choices.map(choiceSpeech), t);
    if (t.dataset.pch !== undefined && L.practiceQ && !L.practiceDone) { L.practiceSel = +t.dataset.pch; document.querySelectorAll('[data-pch]').forEach((b, j) => { b.classList.toggle('sel', j === L.practiceSel); b.setAttribute('aria-pressed', j === L.practiceSel); }); $('[data-act=pcheck]').disabled = false; SFX.tap(); return; }
    if (t.dataset.act === 'pcheck' && L.practiceQ && L.practiceSel != null && !L.practiceDone) {
      const p = L.practiceQ, ok = p.choices[L.practiceSel].value === p.answer; L.practiceDone = true;
      document.querySelectorAll('[data-pch]').forEach((b, j) => { b.classList.remove('sel'); b.disabled = true; if (p.choices[j].value === p.answer) b.classList.add('right'); else if (j === L.practiceSel) b.classList.add('wrong'); else b.classList.add('dim'); });
      $('[data-act=pcheck]').disabled = true;
      const al = stripTags(p.choices.find(c => c.value === p.answer).label) || esc(p.answer);
      $('#pfb').innerHTML = ok ? `<div class="feedback good"><span class="fe">🌟</span><b>You've got it!</b></div>` : `<div class="feedback bad"><span class="fe">🦉</span><div>The answer is <b>${al}</b>. ${p.hint ? "Let's count it." : esc(p.explain || '')}</div></div>`;
      if (ok) { SFX.good(); speak("You've got it!"); } else { SFX.bad(); if (p.hint) hintCount(p); else if (p.explain) speak(p.explain); }
      return;
    }
    if (t.dataset.d && !L.answered) {
      const d = t.dataset.d; SFX.tap();
      if (d === 'del') L.typed = L.typed.slice(0, -1);
      else if (d === 'ok') { if (L.typed) answer(String(+L.typed) === q.answer); return; }
      else if (L.typed.length < 4) L.typed += d;
      $('#nd').innerHTML = L.typed || '&nbsp;'; return;
    }
  }
  if (HANDLERS[cur.screen]) HANDLERS[cur.screen](t, e);
});
const HANDLERS = {};

// ---------- App updates (service worker) ----------
// A new version waits until a grown-up or child taps "Update" outside a lesson; progress is saved first.
let swWaiting = null, reloadPending = false;
function showUpdateBanner() {
  let b = document.getElementById('updbar');
  const show = swWaiting && !['lesson', 'play', 'pin'].includes(cur.screen) && !(typeof mochiBusy === 'function' && mochiBusy());
  if (!show) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.id = 'updbar'; b.className = 'updbar'; b.addEventListener('click', applyUpdate); document.body.appendChild(b); }
  b.textContent = '✨ A new version of Lanternwood is ready. Tap to update.';
}
function applyUpdate() { if (!swWaiting || inLesson() || (typeof mochiBusy === 'function' && mochiBusy())) return; save(); reloadPending = true; swWaiting.postMessage({ type: 'SKIP_WAITING' }); }
function registerSW() {
  try {
    if (!('serviceWorker' in navigator)) return;
    if (!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
    navigator.serviceWorker.register('sw.js').then(reg => {
      const check = w => { if (w && navigator.serviceWorker.controller) { swWaiting = w; showUpdateBanner(); } };
      if (reg.waiting) check(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') check(w); }); });
      document.addEventListener('visibilitychange', () => { if (!isHidden()) reg.update().catch(() => { }); });
    }).catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloadPending && !inLesson()) location.reload(); });
  } catch (e) { }
}

// ---------- Boot ----------
// Keyboard: 1–4 pick an answer, Enter checks or goes on, H shows a hint, Esc closes a popup.
document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea, select')) return;
  if (e.key === 'Escape') { const m = document.querySelector('.modal'); if (m) m.remove(); return; }
  if (cur.screen !== 'lesson' || !L) return;
  const q = L.qs[L.i];
  if (/^[1-4]$/.test(e.key) && q.type === 'mc' && !L.answered && +e.key <= q.choices.length) { selectChoice(+e.key - 1); e.preventDefault(); }
  else if (q.type === 'num' && /^[0-9]$/.test(e.key)) { const b = $(`[data-d="${e.key}"]`); if (b) b.click(); }
  else if (q.type === 'num' && e.key === 'Backspace') { const b = $('[data-d=del]'); if (b) b.click(); }
  else if (e.key === 'Enter') { const b = $('[data-act=next]') || (q.type === 'num' ? $('[data-d=ok]') : $('[data-act=check]:not([disabled])')); if (b && !b.disabled) { b.click(); e.preventDefault(); } }
  else if (e.key.toLowerCase() === 'h') { const b = $('[data-act=hint]'); if (b) b.click(); }
});
// The daily game limit ends the game in progress exactly once, timed or relaxed (Paint Studio included).
// It uses the game's own ending, so scores and the best-score bonus follow the normal rules and no ticket is given back or taken.
function endGameForLimit() {
  if (!G || G.ended || G.limitHit) return; G.limitHit = true;
  toast('🎮 Games are done for today!', 3000);
  const end = G.limitEnd || G.finish; if (end) end();
}

function boot() {
  applyCalm();
  if (S.time.day !== today()) S.time = { day: today(), sec: 0 };
  if (BOOT.status !== 'fresh' && BOOT.status !== 'nostorage') save(); // writes migrated/normalized state (v1 copy kept separately)
  if (BOOT.status === 'nostorage') { saveFailed = true; }
  if (!resumeLesson()) go('home');
  if (BOOT.message) modal(`<div class="bigemoji">🦉</div><h3>A note for grown-ups</h3><p style="font-size:18px">${esc(BOOT.message)}</p><button class="btn" data-m="ok">OK</button>`);
  showSaveBanner();
  registerSW();
}
