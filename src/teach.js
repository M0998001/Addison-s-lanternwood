// ---------- TEACH: Pip shows, then she tries (Phase 2 pilot: adding, math levels 2–3) ----------
// Teaching is optional practice: it never changes scores, coins or mastery. It can be skipped and replayed.
const TEACH_FOR = { 'math:2': 'add10', 'math:3': 'add20' };
const TEACH = {
  add10: {
    title: 'Adding with lanterns', steps: [
      { art: 'pip_hello', text: n => `Hi ${n}! Adding means putting two groups together and counting them all. Let me show you!` },
      { art: 'pip_count', demo: { a: 3, b: 2 }, text: () => 'Here are 3 gold lanterns and 2 purple lanterns. Tap "Count with me" and we will count them all.' },
      { art: 'pip_count', demo: { a: 4, b: 5 }, text: () => '4 gold and 5 purple. Let\'s count them together!' },
      { tryMax: 10, text: () => 'Your turn! Count the lanterns, then pick the answer.' },
      { tryMax: 10, text: () => 'One more! You can tap "Count with me" if you want help.' },
      { art: 'pip_cheer', text: n => `Wonderful, ${n}! You are ready. Let's light your lantern!` },
    ]
  },
  add20: {
    title: 'Counting on to 20', steps: [
      { art: 'pip_hello', text: n => `Hi ${n}! Bigger numbers? No problem. Pip has a trick called counting on.` },
      { art: 'pip_count', demo: { a: 7, b: 5, countOn: true }, text: () => '7 gold and 5 purple. We already know there are 7 gold, so start at 7 and count on: 8, 9, 10, 11, 12!' },
      { art: 'pip_count', demo: { a: 10, b: 4, countOn: true }, text: () => 'A full row is 10. Start at 10 and count on the purple ones!' },
      { tryMax: 20, text: () => 'Your turn! Start at the gold number and count on.' },
      { tryMax: 20, text: () => 'One more! Tap "Count with me" if you want help.' },
      { art: 'pip_cheer', text: n => `Amazing counting, ${n}! Let's light your lantern!` },
    ]
  },
};
const teachIdFor = (subj, lvl) => TEACH_FOR[`${subj}:${lvl}`] || null;
function shouldTeach(subj, lvl) {
  const id = teachIdFor(subj, lvl); if (!id) return false;
  const mode = S.settings.teach;
  return mode === 'always' || (mode === 'first' && !S.seenTeach.includes(id));
}
// Art comes from /art when it exists (see ART_FILES, filled in by build.py); otherwise Pip is drawn in code.
function artImg(name, cls = '') { return ART_FILES.includes(name) ? `<img class="art ${cls}" src="art/${name}.webp" alt="" decoding="async">` : `<div class="art ${cls}">${pipSVG('bob')}</div>`; }

let T = null; // {id, subj, lvl, step, tryQ, sel, solved, assisted}
function openTeach(subj, lvl) { const id = teachIdFor(subj, lvl); if (!id) return startLesson(subj, lvl, { skipTeach: true }); T = { id, subj, lvl, step: 0 }; go('teach'); }
function finishTeach(toLesson) {
  if (!T) return;
  if (!S.seenTeach.includes(T.id)) { S.seenTeach.push(T.id); save(); }
  const { subj, lvl } = T; T = null;
  if (toLesson) startLesson(subj, lvl, { skipTeach: true }); else go('levels', { subj });
}
function teachTry(max) {
  const big = max > 10; const a = R.int(big ? 6 : 1, big ? 12 : max - 1), b = R.int(big ? 3 : 1, max - a);
  return { a, b, ans: a + b, choices: R.shuffle([a + b, ...nearNums(a + b, 2, 1, 2)]).map(String) };
}
SCREENS.teach = () => {
  const lesson = TEACH[T.id], st = lesson.steps[T.step], last = T.step === lesson.steps.length - 1;
  if (st.tryMax && !T.tryQ) { T.tryQ = teachTry(st.tryMax); T.sel = null; T.solved = false; }
  let body = '';
  if (st.demo) {
    const d = st.demo;
    body = `<div class="visual">${lanternFrame({ kind: 'add', a: d.a, b: d.b })}</div>
      <div class="teacheq" id="teq">${d.a} + ${d.b} = <span class="qbox" id="tans">?</span></div>
      <div class="center"><button class="btn amber" data-act="count">🔢 Count with me</button></div>`;
  } else if (st.tryMax) {
    const q = T.tryQ;
    body = `<div class="visual">${lanternFrame({ kind: 'add', a: q.a, b: q.b })}</div>
      <div class="teacheq">${q.a} + ${q.b} = ?</div>
      <div class="choices n3" role="group" aria-label="Answers">${q.choices.map((c, k) => `<button class="choice num" data-tch="${k}" aria-pressed="false" ${T.solved ? 'disabled' : ''}>${c}</button>`).join('')}</div>
      <div class="lessonactions"><button class="btn amber" data-act="count">🔢 Count with me</button><button class="btn checkbtn" data-act="tcheck" ${T.sel == null || T.solved ? 'disabled' : ''}>✔ Check</button></div>
      <div id="tfb" aria-live="polite"></div>`;
  }
  const dots = lesson.steps.map((_, k) => `<i class="${k < T.step ? 'ok' : k === T.step ? 'cur' : ''}" aria-hidden="true"></i>`).join('');
  const canNext = !st.tryMax || T.solved;
  return `<div class="lessonwrap"><div class="topbar"><button class="iconbtn" data-act="tback" aria-label="Back to levels">⬅️</button><div class="dots" role="img" aria-label="Step ${T.step + 1} of ${lesson.steps.length}">${dots}</div><button class="btn small ghost" data-act="tskip">Skip to lesson ⏭</button></div>
  <div class="qcard teach"><div class="teachhead">${artImg(st.art || 'pip_count', 'teachart')}<div class="bubble reading" id="ttext">${esc(st.text(S.name))}</div><button class="speak" data-act="tsay" aria-label="Read to me">🔊</button></div>
  ${body}
  <div class="row" style="justify-content:space-between;margin-top:16px"><button class="btn ghost" data-act="tprev" ${T.step === 0 ? 'disabled' : ''}>◀ Back</button>
  ${last ? `<button class="btn amber" data-act="tdone">🏮 Start the lesson</button>` : `<button class="btn" data-act="tnext" ${canNext ? '' : 'disabled'}>Next ▶</button>`}</div></div></div>`;
};
AFTER.teach = () => { const st = TEACH[T.id].steps[T.step]; Timers.later(() => speak(st.text(S.name), $('[data-act=tsay]')), 300); focusMain('#ttext'); };
// Lights up and numbers each lantern while saying the count. Counting on: the gold group is said as one number.
function countAlong(a, b, countOn, after) {
  const els = [...document.querySelectorAll('.lframe .ml')];
  els.forEach(e => { e.classList.remove('counted'); e.querySelector('.mln').textContent = ''; });
  const lines = [];
  if (countOn) lines.push({ text: String(a), els: els.slice(0, a), onstart: () => els.slice(0, a).forEach((e, i) => { e.classList.add('counted'); if (i === a - 1) e.querySelector('.mln').textContent = a; }) });
  for (let i = countOn ? a : 0; i < a + b; i++) lines.push({ text: String(i + 1), els: [els[i]], onstart: () => { els[i].classList.add('counted'); els[i].querySelector('.mln').textContent = i + 1; } });
  lines.push({ text: `${a} plus ${b} is ${a + b}!`, els: [], onstart: after });
  speakLines(lines, null, { minMs: 550 });
}
HANDLERS.teach = t => {
  if (!T) return;
  const lesson = TEACH[T.id], st = lesson.steps[T.step], act = t.dataset.act;
  if (act === 'tsay') return speak(st.text(S.name), t);
  if (act === 'tskip' || act === 'tdone') return finishTeach(true);
  if (act === 'tback') return finishTeach(false);
  if (act === 'tnext' || act === 'tprev') { T.step += act === 'tnext' ? 1 : -1; T.tryQ = null; return render(); }
  if (act === 'count') {
    if (st.demo) return countAlong(st.demo.a, st.demo.b, !!st.demo.countOn, () => { const s = $('#tans'); if (s) { s.textContent = st.demo.a + st.demo.b; s.classList.add('done'); } });
    if (st.tryMax) { T.assisted = true; return countAlong(T.tryQ.a, T.tryQ.b, T.tryQ.a + T.tryQ.b > 10, null); }
  }
  if (t.dataset.tch !== undefined && !T.solved) { T.sel = +t.dataset.tch; document.querySelectorAll('[data-tch]').forEach((b, j) => { b.classList.toggle('sel', j === T.sel); b.setAttribute('aria-pressed', j === T.sel); }); $('[data-act=tcheck]').disabled = false; SFX.tap(); return; }
  if (act === 'tcheck' && T.sel != null && !T.solved) {
    const q = T.tryQ, ok = q.choices[T.sel] === String(q.ans), fb = $('#tfb');
    if (ok) { T.solved = true; SFX.good(); document.querySelectorAll('[data-tch]').forEach((b, j) => { b.classList.remove('sel'); if (q.choices[j] === String(q.ans)) b.classList.add('right'); else b.classList.add('dim'); b.disabled = true; }); fb.innerHTML = `<div class="feedback good"><span class="fe">🌟</span><b>${R.pick(CHEERS)} ${q.a} + ${q.b} = ${q.ans}</b></div>`; $('[data-act=tnext]') && ($('[data-act=tnext]').disabled = false); $('[data-act=tcheck]').disabled = true; speak(`Yes! ${q.a} plus ${q.b} is ${q.ans}.`); }
    else { SFX.bad(); T.sel = null; document.querySelectorAll('[data-tch]').forEach(b => { b.classList.remove('sel'); b.setAttribute('aria-pressed', false); }); $('[data-act=tcheck]').disabled = true; fb.innerHTML = `<div class="feedback bad"><span class="fe">🦉</span><div>Not quite. Let's count together, then try again!</div></div>`; countAlong(q.a, q.b, q.a + q.b > 10, null); }
  }
};
