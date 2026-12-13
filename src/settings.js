// ---------- SETTINGS (kid-friendly, no PIN) ----------
SCREENS.settings = () => {
  const st = S.settings;
  const tog = (k) => `<button class="tog ${st[k] ? 'on' : ''}" data-s="${k}" aria-label="toggle ${k}"></button>`;
  const seg = (attr, opts, curv) => `<div class="seg">${opts.map(([v, n]) => `<button data-${attr}="${v}" class="${String(curv) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const songs = Object.entries(TRACKS).filter(([id]) => id !== 'bounce').map(([id, t]) => `<button class="song ${st.track === id ? 'on' : ''}" data-song="${id}"><span>${t.e}</span>${t.name}</button>`).join('');
  const voices = enVoices();
  const online = navigator.onLine !== false, ranked = rankVoices(voices, online), using = (() => { try { return pickVoice(); } catch (e) { return null; } })();
  const qLabel = v => ({ premium: '⭐ ', enhanced: '✨ ', standard: '' }[voiceQuality(v)]);
  const vsel = ranked.length ? `<select id="voice" aria-label="Voice"><option value="">Automatic (best voice)</option>${ranked.map(v => `<option value="${esc(v.name)}" ${st.voice === v.name ? 'selected' : ''}>${qLabel(v)}${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select>` : '<span style="font-size:15px;color:var(--ink2)">Uses this device\'s voice</span>';
  const hasGood = ranked.some(v => voiceQuality(v) !== 'standard');
  const vtip = `<p style="font-size:14px;color:var(--ink2);margin:6px 0 0">${using ? `Now using: <b>${esc(using.name)}</b>${voiceQuality(using) !== 'standard' ? ` (${voiceQuality(using)})` : ''}. ` : ''}${hasGood ? '⭐ and ✨ are the most natural voices.' : 'For a much more natural voice on iPad or iPhone, a grown-up can open the Settings app → Accessibility → Spoken Content → Voices → English and download an Enhanced or Premium voice (like Ava or Zoe). Lanternwood will use it automatically.'}</p>`;
  return topbar('🎵 Settings<small>Make Lanternwood just right</small>') + `
  <div class="set"><h3>🎶 Music</h3>
    <div class="setrow"><span class="lbl">Background music</span>${tog('music')}</div>
    <div class="setrow"><span class="lbl">Pick a song <small style="color:var(--ink2)">(tap to listen)</small></span><div class="songs">${songs}</div></div>
    <div class="setrow"><span class="lbl">Music volume</span><input type="range" id="mvol" min="0" max="1" step="0.05" value="${st.musicVol}"></div>
    <div class="setrow"><span class="lbl">Music during lessons</span>${seg('lm', [['normal', 'Normal'], ['quiet', 'Quiet'], ['off', 'Off']], st.lessonMusic)}</div>
    <div class="setrow"><span class="lbl">Bouncy music in games 🐸</span>${tog('gameMusic')}</div>
  </div>
  <div class="set"><h3>🐾 ${esc(S.pet.name)}</h3>
    <div class="setrow"><span class="lbl">${esc(S.pet.name)} cheers me on during lessons</span>${tog('mochiInLessons')}</div>
    <div class="setrow"><span class="lbl">${esc(S.pet.name)} talks out loud</span>${tog('mochiVoice')}</div>
  </div>
  <div class="set"><h3>🌙 Calm mode</h3>
    <div class="setrow"><span class="lbl">Less movement (no bouncing, sparkles or confetti)</span>${tog('calm')}</div>
  </div>
  <div class="set"><h3>🔔 Sound effects</h3>
    <div class="setrow"><span class="lbl">Dings, pops and cheers</span>${tog('sfx')}</div>
    <div class="setrow"><span class="lbl">Sound effects volume</span><input type="range" id="svol" min="0" max="1" step="0.05" value="${st.sfxVol}"></div>
  </div>
  <div class="set"><h3>🗣️ Read-aloud voice</h3>
    <div class="setrow"><span class="lbl">Read every question out loud automatically</span>${tog('autoRead')}</div>
    <div class="setrow"><span class="lbl">Talking speed</span>${seg('rate', [[0.75, '🐢 Slow'], [0.9, 'Normal'], [1.05, '🐇 Quick']], st.rate)}</div>
    <div class="setrow"><span class="lbl">Voice</span>${vsel}<button class="btn small amber" data-s="testvoice">🔊 Test</button></div>
    ${vtip}
  </div>
  <div class="set"><h3>👨‍👩‍👧 Grown-ups</h3>
    <div class="setrow"><span class="lbl">Progress, levels, time limits and coins (PIN needed)</span><button class="btn small ghost" data-go="pin">⚙️ Grown-up settings</button></div>
    <p style="font-size:14px;color:var(--ink2);margin:6px 0 0">No sound on iPad or iPhone? Turn off Silent mode (the switch on the side, or in Control Center) and turn up the volume.</p>
  </div>`;
};
AFTER.settings = () => {
  const mv = $('#mvol'), sv = $('#svol'), vs = $('#voice');
  mv.addEventListener('input', () => { S.settings.musicVol = +mv.value; Music.sync(); });
  mv.addEventListener('change', save);
  sv.addEventListener('input', () => { S.settings.sfxVol = +sv.value; });
  sv.addEventListener('change', () => { save(); SFX.good(); });
  if (vs) vs.addEventListener('change', () => { S.settings.voice = vs.value; save(); speak(`Hi ${S.name}! This is my voice.`); });
};
HANDLERS.settings = t => {
  const st = S.settings;
  if (t.dataset.s === 'testvoice') return speak(`Hi ${S.name}! Which word rhymes with cat?`);
  if (t.dataset.s) { st[t.dataset.s] = !st[t.dataset.s]; if (t.dataset.s === 'sfx' && st.sfx) SFX.good(); }
  else if (t.dataset.song) { st.track = t.dataset.song; st.music = true; }
  else if (t.dataset.lm) st.lessonMusic = t.dataset.lm;
  else if (t.dataset.rate) { st.rate = +t.dataset.rate; speak('This is how fast I talk.'); }
  else return;
  save(); applyCalm(); render(); Music.sync();
};
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => { if (cur.screen === 'settings') render(); });
