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
// Every other level gets an intro built from LEVEL_TIPS (explain.js) plus a worked example and two tries
// made by that level's own question generators.
const teachIdFor = (subj, lvl) => TEACH_FOR[`${subj}:${lvl}`] || (LEVEL_TIPS[`${subj}:${lvl}`] ? `auto:${subj}:${lvl}` : null);
function autoTeach(subj, lvl) {
  const tips = LEVEL_TIPS[`${subj}:${lvl}`], lv = SUBJECTS.find(s => s.key === subj).levels[lvl - 1];
  return {
    title: lv.title, steps: [
      { art: 'pip_hello', text: n => `Hi ${n}! Let's learn about ${lv.title}. ${tips[0]}` },
      ...tips.slice(1).map(t => ({ art: 'pip_count', text: () => t })),
      ...(subj === 'reading' && lvl === 6 ? storySteps(STORY_LOST_LIGHT) : []),
      ...(subj === 'health' && lvl === 5 ? [{ art: 'pip_hello', breathe: true, text: () => 'Let\'s try it together. Watch the lantern grow as you breathe in, and shrink as you breathe out.' }] : []),
      { art: 'pip_count', example: true, text: () => 'Let me show you one. Watch for the green answer!' },
      { tryGen: true, text: () => 'Your turn! Pick an answer, then tap Check.' },
      { tryGen: true, text: () => 'One more! You can tap Read the answers if you want to hear them.' },
      { art: 'pip_cheer', text: n => `Great learning, ${n}! You are ready. Let's light your lantern!` },
    ]
  };
}
// A story read page by page (each page can be read aloud), then questions about it.
function storySteps(st) {
  return [
    { art: 'pip_hello', text: () => `Story time! Let's read "${st.title}" together. Tap the speaker to hear each page.` },
    ...st.pages.map((p, k) => ({ storyPage: k + 1, text: () => p })),
    ...st.questions.map(([q, a, w, why]) => ({ tryGen: true, makeQ: () => MC(q, a, w, { explain: why }), text: () => 'Think about the story. Pick an answer, then tap Check.' })),
  ];
}
const teachLesson = id => id.startsWith('auto:') ? (T.auto || (T.auto = autoTeach(id.split(':')[1], +id.split(':')[2]))) : TEACH[id];
// A practice question from this level's generators, as multiple choice (never counts toward anything).
function teachGenQ(subj, lvl) {
  const gens = SUBJECTS.find(s => s.key === subj).levels[lvl - 1].gens();
  for (let t = 0; t < 30; t++) { const q = likeQ({ gi: R.int(0, gens.length - 1) }, gens); if (q) return q; }
  return null;
}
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
  const lesson = teachLesson(T.id), st = lesson.steps[T.step], last = T.step === lesson.steps.length - 1;
  if (st.tryMax && !T.tryQ) { T.tryQ = teachTry(st.tryMax); T.sel = null; T.solved = false; }
  if ((st.tryGen || st.example) && !T.genQ) { T.genQ = st.makeQ ? st.makeQ() : teachGenQ(T.subj, T.lvl); T.sel = null; T.solved = !T.genQ || !!st.example; }
  let body = '';
  if ((st.tryGen || st.example) && T.genQ) {
    const q = T.genQ, isNum = q.style === 'num';
    body = `<div class="qtext reading" style="font-size:22px;margin-top:8px">${q.prompt}</div>${q.visual ? `<div class="visual">${q.visual}</div>` : ''}
      <div class="choices ${q.choices.length === 3 ? 'n3' : ''}" role="group" aria-label="Answers">${q.choices.map((c, k) => `<button class="choice ${isNum ? 'num' : ''} ${st.example || T.solved ? (c.value === q.answer ? 'right' : 'dim') : ''}" data-tgch="${k}" aria-pressed="false" ${st.example || T.solved ? 'disabled' : ''}>${c.label}</button>`).join('')}</div>
      ${st.example ? `<div class="feedback good"><span class="fe">💡</span><div>${esc(q.explain)}</div></div>` : `<div class="lessonactions">${q.readChoices !== false || S.settings.readAnswers !== 'smart' ? '<button class="btn amber" data-act="tgread">🔊 Read the answers</button>' : ''}<button class="btn checkbtn" data-act="tgcheck" disabled>✔ Check</button></div><div id="tfb" aria-live="polite"></div>`}`;
  } else if (st.breathe) {
    body = breatheBox();
  } else if (st.storyPage) {
    body = `<div class="storypage">${ART_FILES.includes('story_' + st.storyPage) ? `<img src="art/story_${st.storyPage}.webp" alt="" decoding="async">` : `<div class="storyfallback">${pipSVG('bob')}</div>`}<div class="storynum">Page ${st.storyPage}</div></div>`;
  } else if (st.demo) {
    const d = st.demo;
    body = `<div class="visual">${lanternFrame({ kind: 'add', a: d.a, b: d.b })}</div>
      <div class="teacheq" id="teq">${d.a} + ${d.b} = <span class="qbox" id="tans">?</span></div>
      <div class="center"><button class="btn amber" data-act="count">🔢 Count with me</button></div>`;
  } else if (st.tryMax) {
    const q = T.tryQ;
    body = `<div class="visual">${lanternFrame({ kind: 'add', a: q.a, b: q.b })}</div>
      <div class="teacheq">${q.a} + ${q.b} = ?</div>
      <div class="choices n3" role="group" aria-label="Answers">${q.choices.map((c, k) => `<button class="choice num" data-tch="${k}" aria-pressed="false" ${T.solved ? 'disabled' : ''}>${c}</button>`).join('')}</div>
      <div class="lessonactions"><button class="btn amber" data-act="treadans">🔊 Read the answers</button><button class="btn amber" data-act="count">🔢 Count with me</button><button class="btn checkbtn" data-act="tcheck" ${T.sel == null || T.solved ? 'disabled' : ''}>✔ Check</button></div>
      <div id="tfb" aria-live="polite"></div>`;
  }
  const dots = lesson.steps.map((_, k) => `<i class="${k < T.step ? 'ok' : k === T.step ? 'cur' : ''}" aria-hidden="true"></i>`).join('');
  const canNext = !(st.tryMax || st.tryGen) || T.solved;
  return `<div class="lessonwrap"><div class="topbar"><button class="iconbtn" data-act="tback" aria-label="Back to levels">⬅️</button><div class="dots" role="img" aria-label="Step ${T.step + 1} of ${lesson.steps.length}">${dots}</div><button class="btn small ghost" data-act="tskip">Skip to lesson ⏭</button></div>
  <div class="qcard teach"><div class="teachhead">${artImg(st.art || 'pip_count', 'teachart')}<div class="bubble reading" id="ttext">${esc(st.text(S.name))}</div><button class="speak" data-act="tsay" aria-label="Read to me">🔊</button></div>
  ${body}
  <div class="row" style="justify-content:space-between;margin-top:16px"><button class="btn ghost" data-act="tprev" ${T.step === 0 ? 'disabled' : ''}>◀ Back</button>
  ${last ? `<button class="btn amber" data-act="tdone">🏮 Start the lesson</button>` : `<button class="btn" data-act="tnext" ${canNext ? '' : 'disabled'}>Next ▶</button>`}</div></div></div>`;
};
// Calm breathing: the lantern grows for 4 seconds (in) and shrinks for 4 (out), 3 times. Used in the
// Health level 5 intro and on its own from the Health levels screen.
function breatheBox() { return `<div class="breathe"><div class="blantern" id="blan">🏮</div><div class="bword" id="bword" aria-live="polite">Ready?</div><button class="btn amber" data-act="breathe">🌬️ Start breathing</button></div>`; }
function runBreathing(after) {
  const el = $('#blan'), word = $('#bword'); if (!el) return;
  const calm = S.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let k = 0;
  const step = () => {
    if (!$('#blan')) return;
    if (k >= 6) { word.textContent = 'Well done! 🌟'; el.className = 'blantern'; speak('Well done. You are calm and ready.'); if (after) after(); return; }
    const inhale = k % 2 === 0; word.textContent = inhale ? 'Breathe in… 🌸' : 'Breathe out… 🕯️';
    el.className = 'blantern ' + (inhale ? (calm ? 'in calm' : 'in') : (calm ? 'out calm' : 'out'));
    speak(inhale ? 'Breathe in. Smell the flower.' : 'Breathe out. Blow out the candle.');
    k++; Timers.later(step, 4200);
  };
  step();
}
const teachSpeech = st => st.text(S.name) + (st.example && T.genQ ? ` ${T.genQ.say} The answer is ${choiceSpeech(T.genQ.choices.find(c => c.value === T.genQ.answer))}. ${T.genQ.explain}` : (st.tryGen && T.genQ ? ` ${T.genQ.say}` : ''));
AFTER.teach = () => { const st = teachLesson(T.id).steps[T.step]; Timers.later(() => speak(teachSpeech(st), $('[data-act=tsay]')), 300); focusMain('#ttext'); };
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
  const lesson = teachLesson(T.id), st = lesson.steps[T.step], act = t.dataset.act;
  if (act === 'tsay') return speak(teachSpeech(st), t);
  if (act === 'breathe') { t.disabled = true; return runBreathing(() => { t.disabled = false; t.textContent = '🌬️ Again'; }); }
  if (act === 'tgread' && T.genQ) return readButtons([...document.querySelectorAll('[data-tgch]')], T.genQ.choices.map(choiceSpeech), t);
  if (t.dataset.tgch !== undefined && st.tryGen && !T.solved) { T.sel = +t.dataset.tgch; SFX.tap(); document.querySelectorAll('[data-tgch]').forEach((b, j) => { b.classList.toggle('sel', j === T.sel); b.setAttribute('aria-pressed', j === T.sel); }); $('[data-act=tgcheck]').disabled = false; return; }
  if (act === 'tgcheck' && T.sel != null && !T.solved) {
    const q = T.genQ, ok = q.choices[T.sel].value === q.answer, fb = $('#tfb');
    if (ok) {
      T.solved = true; SFX.good(); speak(`Yes! ${q.explain}`);
      document.querySelectorAll('[data-tgch]').forEach((b, j) => { b.classList.remove('sel'); b.disabled = true; b.classList.add(q.choices[j].value === q.answer ? 'right' : 'dim'); });
      fb.innerHTML = `<div class="feedback good"><span class="fe">🌟</span><div><b>Yes!</b> ${esc(q.explain)}</div></div>`;
      $('[data-act=tgcheck]').disabled = true; const nx = $('[data-act=tnext]'); if (nx) nx.disabled = false;
    } else {
      SFX.bad(); const b = document.querySelector(`[data-tgch="${T.sel}"]`); b.classList.remove('sel'); b.classList.add('gone'); b.disabled = true; T.sel = null; $('[data-act=tgcheck]').disabled = true;
      fb.innerHTML = `<div class="feedback bad"><span class="fe">🦉</span><div>Not that one. Try again!</div></div>`; speak('Not that one. Try again!');
    }
    return;
  }
  if (act === 'treadans' && T.tryQ) return readButtons([...document.querySelectorAll('[data-tch]')], T.tryQ.choices, t);
  if (act === 'tskip' || act === 'tdone') return finishTeach(true);
  if (act === 'tback') return finishTeach(false);
  if (act === 'tnext' || act === 'tprev') { T.step += act === 'tnext' ? 1 : -1; T.tryQ = null; T.genQ = null; T.sel = null; return render(); }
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

// Stand-alone calm breathing screen (button on the Health levels screen).
SCREENS.breathe = () => `${topbar('🌬️ Breathe with Pip', '', '<button class="btn small ghost" data-act="bback">⬅️ Back</button>')}<div class="qcard teach"><div class="teachhead">${artImg('pip_hello', 'teachart')}<div class="bubble reading">When feelings get big, slow breaths help your body calm down. Breathe in as the lantern grows, and out as it shrinks.</div></div>${breatheBox()}</div>`;
HANDLERS.breathe = t => { if (t.dataset.act === 'bback') return go('levels', { subj: 'health' }); if (t.dataset.act === 'breathe') { t.disabled = true; runBreathing(() => { t.disabled = false; t.textContent = '🌬️ Again'; }); } };
