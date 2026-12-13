// ---------- CARE-02: Mochi's personality (blinks, idle moves, reactions) ----------
// Everything here is decoration: it never blocks a button, never waits for anything, and stops in calm mode.
// Reactions come from MOCHI_REACT (pet.js); finishCare sets M.react, and tapping Mochi skips it.
function skipReaction() {
  stopSpeech(); Timers.reset(); Object.assign(M, { busy: false, mood: null, say: null, react: null }); render();
}
// Tiny sounds for reactions (sound effects setting applies through tone()).
function reactSound(kind) {
  if (calm()) return;
  if (kind === 'chew') [0, .18, .36].forEach(t => tone(220, .07, 'triangle', t, .08));
  else if (kind === 'shake') [0, .1, .2].forEach(t => tone(900 + t * 600, .05, 'sine', t, .06));
  else if (kind === 'yawn') { tone(330, .5, 'sine', 0, .06); tone(260, .5, 'sine', .3, .05); }
  else if (kind === 'jump' || kind === 'hop') { tone(500, .08, 'triangle', 0, .08); tone(750, .1, 'triangle', .09, .08); }
}
// Idle variety: every few seconds, if nothing is going on, Mochi stretches, sways, looks around or does a little bounce.
let idleKick = 0;
function startIdles() {
  Timers.every(() => {
    if (cur.screen !== 'pet' || calm() || isHidden() || M.busy || M.act || M.sleeping || M.react || !(isRoom(M.view) || M.view === 'home')) return;
    const fig = document.querySelector('#petsvg .mfig'); if (!fig || fig.className.includes('idle-')) return;
    const kind = MOCHI_IDLES[(idleKick++ + Math.floor(Math.random() * MOCHI_IDLES.length)) % MOCHI_IDLES.length];
    fig.classList.add('idle-' + kind); setTimeout(() => fig.classList.remove('idle-' + kind), 1800);
  }, 6500);
}
// After a lesson, the next visit to Mochi starts with a cheer (once).
function learnCheer() {
  if (!M.learned) return; M.learned = false;
  if (!(isRoom(M.view) || M.view === 'home') || M.busy || M.act) return;
  M.react = 'cheer'; M.mood = 'happy'; M.busy = true; render(); mochiSay(R.pick(MOCHI_REACT.learn.say)); reactSound('jump');
  Timers.later(() => { Object.assign(M, { busy: false, mood: null, react: null, say: null }); if (cur.screen === 'pet') render(); }, 2200);
}
