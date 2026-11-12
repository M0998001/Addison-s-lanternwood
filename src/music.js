// ---------- MUSIC (generated with WebAudio, no files needed) ----------
// Tokens are eighth notes: "C5" = note, "-" = hold, "." = rest. "|" is ignored (bar marker).
const TRACKS = {
  lullaby: { name: 'Lantern Lullaby', e: '🏮', bpm: 76, voices: [
    { inst: 'lead', vol: .55, n: 'E5 . G5 . A5 - G5 . | E5 . D5 . C5 - - . | D5 . E5 . G5 - E5 . | D5 - - - . . . . | E5 . G5 . A5 - C6 . | A5 . G5 . E5 - - . | D5 . E5 . D5 - C5 . | C5 - - - . . . .' },
    { inst: 'bass', vol: .5, n: 'C3 - - - G3 - - - | A2 - - - E3 - - - | F2 - - - C3 - - - | G2 - - - D3 - - - | C3 - - - G3 - - - | A2 - - - E3 - - - | F2 - - - G2 - - - | C3 - - - G2 - - -' },
    { inst: 'box', vol: .18, n: 'C6 . . . E6 . . . | . . . . . . . . | A5 . . . C6 . . . | . . . . . . . . | C6 . . . E6 . . . | . . . . . . . . | F5 . . . B5 . . . | . . . . G6 . . .' },
  ]},
  waltz: { name: 'Firefly Waltz', e: '✨', bpm: 104, voices: [
    { inst: 'lead', vol: .5, n: 'B4 - D5 - G5 - | F#5 - E5 - D5 - | E5 - C5 - A4 - | B4 - - - - - | B4 - D5 - G5 - | A5 - G5 - E5 - | D5 - F#5 - A5 - | G5 - - - - -' },
    { inst: 'bass', vol: .45, n: 'G2 . D3 . D3 . | D2 . A2 . A2 . | C3 . G3 . G3 . | G2 . D3 . D3 . | G2 . D3 . D3 . | C3 . G3 . G3 . | D2 . A2 . A2 . | G2 . D3 . G3 .' },
  ]},
  musicbox: { name: 'Starry Music Box', e: '⭐', bpm: 88, voices: [
    { inst: 'box', vol: .5, n: 'D6 . A5 . F#5 . A5 . | B5 . A5 . F#5 - - . | E5 . F#5 . A5 . D6 . | C#6 - - - . . . . | D6 . A5 . F#5 . A5 . | B5 . D6 . E6 - - . | D6 . C#6 . A5 . E5 . | D5 - - - . . . .' },
    { inst: 'bass', vol: .4, n: 'D3 - - - A2 - - - | G2 - - - D3 - - - | E2 - - - A2 - - - | A2 - - - A2 - - - | D3 - - - A2 - - - | G2 - - - B2 - - - | A2 - - - A2 - - - | D3 - - - D3 - - -' },
  ]},
  bounce: { name: 'Forest Bounce', e: '🐸', bpm: 126, voices: [
    { inst: 'lead', vol: .45, n: 'F5 . A5 . C6 . A5 . | G5 . F5 . D5 - - . | F5 . A5 . C6 . D6 . | C6 - - - . . . . | D6 . C6 . A5 . G5 . | F5 . D5 . F5 - - . | G5 . A5 . G5 . F5 . | F5 - - - . . . .' },
    { inst: 'bass', vol: .5, n: 'F2 . C3 . F2 . C3 . | A#2 . F3 . A#2 . F3 . | F2 . C3 . F2 . C3 . | C3 . G3 . C3 . G3 . | A#2 . F3 . A#2 . F3 . | F2 . C3 . F2 . C3 . | C3 . G3 . C3 . G3 . | F2 . C3 . F2 . . .' },
    { inst: 'tick', vol: .25, n: 'x . x . x . x . | x . x . x . x . | x . x . x . x . | x . x . x . x . | x . x . x . x . | x . x . x . x . | x . x . x . x . | x . x . x . . .' },
  ]},
};
const NOTE_I = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(n) { const m = n.match(/^([A-G])(#|b)?(\d)$/); if (!m) return 0; const s = NOTE_I[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12; return 440 * Math.pow(2, (s - 69) / 12); }
function parseVoice(str) { const tk = str.split(/\s+/).filter(t => t && t !== '|'); const ev = []; tk.forEach((t, i) => { if (t === '-' || t === '.') return; let len = 1; while (tk[i + len] === '-') len++; ev.push({ i, len, f: t === 'x' ? -1 : noteFreq(t) }); }); return { len: tk.length, ev }; }
Object.values(TRACKS).forEach(t => t.voices.forEach(v => v.p = parseVoice(v.n)));

const Music = {
  bus: null, duckG: null, cur: null, step: 0, nextT: 0, timer: null, ducked: false,
  ensureBus() {
    const ac = audio(); if (!ac) return null;
    if (!this.bus) {
      this.bus = ac.createGain(); this.duckG = ac.createGain(); this.duckG.gain.value = 1;
      const delay = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); delay.delayTime.value = 0.32; fb.gain.value = 0.28; wet.gain.value = 0.22;
      this.bus.connect(this.duckG); this.bus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(this.duckG);
      this.duckG.connect(ac.destination);
    }
    this.applyVol(); return ac;
  },
  target() { // which song should be playing right now
    const st = S.settings; if (!st.music) return null;
    if (cur.screen === 'lesson' && st.lessonMusic === 'off') return null;
    if (cur.screen === 'play' && st.gameMusic && cur.p.id !== 'paint') return 'bounce';
    return st.track || 'lullaby';
  },
  applyVol() { if (!this.bus) return; const st = S.settings; let v = (st.musicVol ?? 0.5) * 0.35; if (cur.screen === 'lesson' && st.lessonMusic === 'quiet') v *= 0.45; this.bus.gain.setTargetAtTime(v, AC.currentTime, 0.15); },
  sync() { // call after any screen/setting change
    if (!AC || !userGestured) return;
    const want = this.target();
    if (want !== this.cur) { this.stop(); if (want) this.play(want); } else this.applyVol();
  },
  play(id) {
    const ac = this.ensureBus(); if (!ac) return;
    this.cur = id; this.step = 0; this.nextT = ac.currentTime + 0.1;
    clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 30);
  },
  stop() { clearInterval(this.timer); this.timer = null; this.cur = null; },
  preview(id) { const prev = S.settings.track; this.stop(); this.play(id); },
  tick() {
    const ac = AC; const t = TRACKS[this.cur]; if (!t || !ac) return;
    const dt = 60 / t.bpm / 2; // eighth note
    while (this.nextT < ac.currentTime + 0.15) {
      t.voices.forEach(v => { const pos = this.step % v.p.len; v.p.ev.forEach(e => { if (e.i === pos) this.note(v.inst, e.f, e.len * dt, this.nextT, v.vol); }); });
      this.step++; this.nextT += dt;
    }
  },
  note(inst, f, dur, t, vol) {
    const ac = AC; const g = ac.createGain(); g.connect(this.bus);
    if (inst === 'tick') { const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = 2400; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; o.connect(hp); hp.connect(g); g.gain.setValueAtTime(vol * .25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); o.start(t); o.stop(t + 0.05); return; }
    const o = ac.createOscillator();
    if (inst === 'bass') { o.type = 'sine'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setTargetAtTime(vol * 0.5, t + 0.05, 0.2); g.gain.setTargetAtTime(0.0001, t + dur * 0.9, 0.05); }
    else if (inst === 'box') { o.type = 'sine'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.6, dur)); const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = 'sine'; o2.frequency.value = f * 3; g2.gain.setValueAtTime(vol * .15, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o2.connect(g2); g2.connect(this.bus); o2.start(t); o2.stop(t + 0.35); }
    else { o.type = 'triangle'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.setTargetAtTime(vol * 0.6, t + 0.06, 0.15); g.gain.setTargetAtTime(0.0001, t + dur * 0.92, 0.06); }
    o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + Math.max(dur, 0.6) + 0.4);
  },
  duck(on) { if (!this.duckG || this.ducked === on) return; this.ducked = on; this.duckG.gain.setTargetAtTime(on ? 0.25 : 1, AC.currentTime, 0.12); },
};
let userGestured = false;
document.addEventListener('pointerdown', () => { if (!userGestured) { userGestured = true; audio(); Music.sync(); } }, { capture: true });
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.visibilityState === 'hidden') AC.suspend(); else if (userGestured) AC.resume(); });
