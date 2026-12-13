// ---------- COOK-01: the Kitchen's cooking screens (rules in cooking.js; step engine shared with the Café) ----------
// M.act = { kind: 'cook', stage: 'menu' | 'pick' | 'choose' | 'steps' | 'done', mode, picks, d, ready, pour, warming, hint, dish, name, isNew, served }
const KCOOK = () => M.act && M.act.kind === 'cook' ? M.act : null;
const kname = id => ingrN(id).toLowerCase();
function cookStart() { M.act = { kind: 'cook', stage: 'menu', picks: [] }; render(); speak('Let\'s cook! Cook anything you like, or follow a recipe card.'); }
function kitchenStepText(st, c) {
  const item = st.item ? kname(st.item) : '', dish = c.name;
  return { gather: c.secret ? `Find what goes in ${dish}. The recipe card shows the first one!` : `Put the things for ${dish} in the bowl. Count them!`,
    wash: `Wash the ${item}. Scrub, scrub, scrub!`, slice: `Cut the ${item} into ${st.n} pieces.`, measure: `Scoop ${st.n} spoons of ${item}.`,
    pour: `Pour the ${item || 'milk'} ${FRACTION_NAMES[st.fill]} to the line.`, stir: `Stir it around ${st.n} times.`, blend: `Press the blender ${st.n} times. Whirr!`,
    warm: st.item ? `Melt the ${item} on the stove.` : 'Warm it on the stove!', bake: 'Bake it in the oven!', decorate: `Put ${st.n} ${item} on top.`, serve: `Give it to ${S.pet.name}!` }[st.k];
}
function kitchenBegin(rid, mode, picks) {
  const c = KCOOK(); if (!c) return;
  const d = makeKitchenDish(rid, mode, (Date.now() % 9973) + 1); if (!d) return;
  const r = rid === 'mystery' ? MYSTERY_DISH : RECIPES.find(x => x.id === rid);
  Object.assign(c, { stage: 'steps', mode, d, rid, ready: false, pour: 0, warming: false, hint: false, picks: picks || r.needs.slice(), secret: mode === 'challenge' && !S.pet.recipes.includes(rid),
    name: rid === 'mystery' ? mixName(picks) : r.name, dishE: r.e });
  render(); speak(kitchenStepText(cafeStep(d), c));
}
function kitchenSay(t) { const b = $('#kmsg'); if (b) b.textContent = t; speak(t); }
// Finished cooking: the dish goes into the recipe book (first time only), then it's served once from the done screen.
function kitchenCooked() {
  const c = KCOOK(); c.stage = 'done';
  c.dish = c.rid === 'mystery' ? MYSTERY_DISH : RECIPES.find(x => x.id === c.rid);
  c.isNew = recordRecipe(S, c.dish.id); S.pet.cooked = Math.min(1e6, S.pet.cooked + 1); syncScrapbook(S, today()); save();
  render(); speak(`${c.isNew ? 'A new recipe! ' : ''}You made ${c.name}!`); if (c.isNew) burst('🌟'); SFX.win();
}
const kbtn = (act, label, cls = '', extra = '') => `<button class="btn ${cls}" data-kact="${act}" ${extra}>${label}</button>`;
function cookPanel() {
  const c = KCOOK(), bowl = ART_FILES.includes('cook_bowl') ? '<img class="bowlpic" src="art/cook_bowl.webp" alt="">' : '<span class="bowlpic emo" aria-hidden="true">🥣</span>';
  const head = actHead('🥣 Cooking');
  if (c.stage === 'menu') return `<div class="carebox cook kmenu">${head}<p class="caremsg">How do you want to cook?</p>
    <div class="kmodes"><button class="card kmode" data-kact="free"><span class="te">🍳</span><b>Free cooking</b><small>Mix 2 or 3 things you like and see what you make</small></button>
    <button class="card kmode" data-kact="challenge"><span class="te">📖</span><b>Recipe challenge</b><small>Follow a recipe card and count what goes in</small></button>
    <button class="card kmode" data-kact="cafe"><span class="te">☕</span><b>Café orders</b><small>Cook what the forest friends order</small></button></div>
    <div class="row center"><button class="btn ghost" data-act="recipes">📖 Recipe book ${S.pet.recipes.length}/${RECIPES.length}</button></div></div>`;
  if (c.stage === 'pick') return `<div class="carebox cook">${head}<p class="caremsg" aria-live="polite">${c.picks.length < 2 ? `Pick ${c.picks.length ? 'one or two more' : '2 or 3'} things to mix!` : c.picks.length === 3 ? 'Bowl is full. Let\'s cook!' : 'Add one more, or start cooking!'}</p>
    <div class="cookbowl" aria-label="In the bowl: ${c.picks.map(id => ingr(id).name).join(', ') || 'nothing yet'}">${bowl}<span class="inbowl">${c.picks.map(id => ingr(id).e).join('')}</span></div>
    <div class="grid treats ingrid" role="group" aria-label="Ingredients">${COOK_INGREDIENTS.map(i => { const on = c.picks.includes(i.id); return `<button class="card treat ${on ? 'sel' : ''}" data-ingr="${i.id}" aria-pressed="${on}" ${!on && c.picks.length >= 3 ? 'disabled' : ''}><span class="te">${i.e}</span>${esc(i.name)}</button>`; }).join('')}</div>
    <div class="row center"><button class="btn" data-act="mix" ${c.picks.length >= 2 ? '' : 'disabled'}>🥣 Start cooking</button></div></div>`;
  if (c.stage === 'choose') return `<div class="carebox cook">${head}<p class="caremsg">Pick a recipe card!</p><div class="grid kcards">${RECIPES.map(r => { const got = S.pet.recipes.includes(r.id);
    return `<button class="card kcard ${got ? '' : 'secret'}" data-krecipe="${r.id}" aria-label="${got ? esc(r.name) : `Secret recipe, starts with ${ingr(r.needs[0]).name}`}">${got ? dishPic(r) : '<span class="dishpic emo" aria-hidden="true">❔</span>'}<b>${got ? esc(r.name) : 'Secret recipe'}</b><small>${got ? r.needs.map(id => ingr(id).e).join(' ') : `${ingr(r.needs[0]).e} ${r.needs.slice(1).map(() => '❓').join(' ')}`}</small></button>`; }).join('')}</div></div>`;
  if (c.stage === 'done') {
    const d = c.dish;
    return `<div class="carebox cook done">${head}<p class="caremsg" aria-live="polite">${c.isNew ? '🌟 New recipe! ' : ''}You made ${esc(c.name)}!</p>${dishPic(d, 'dishpic big')}
      <div class="row center"><button class="btn" data-act="serve" ${c.served ? 'disabled' : ''}>🍽️ Give it to ${esc(S.pet.name)}</button><button class="btn ghost" data-act="cookagain">🔁 Cook again</button></div></div>`;
  }
  return `<div class="carebox cook ksteps">${head}${kitchenWork(c)}</div>`;
}
function kitchenWork(c) {
  const d = c.d, o = cafeOrder(d), st = cafeStep(d), dis = c.ready ? 'disabled' : '', glow = c.hint ? 'glow' : '';
  const steps = o.steps.map((s, i) => `<span class="cstep ${i < d.step ? 'done' : i === d.step ? 'now' : ''}" title="${s.k}">${i < d.step ? '✔' : COOK_STEP_ICONS[s.k]}</span>`).join('');
  let work = '';
  if (st.k === 'gather') {
    const need = Object.entries(o.items).map(([id, n], k) => { const g = d.got[id] || 0, show = !c.secret || k === 0 || g > 0; return `<span class="cneed ${g >= n ? 'ok' : ''}">${show ? `${ingrE(id)} ${g}/${n}${g >= n ? ' ✓' : ''}` : '❓'}</span>`; }).join('');
    const inbowl = Object.entries(d.got).flatMap(([id, n]) => Array(n).fill(ingrE(id))).join('');
    const hintId = c.hint ? kitchenHint(d) : null;
    work = `<div class="crow"><div class="cneeds" aria-label="Recipe card">${need}</div><div class="cbowl" aria-label="In the bowl">${inbowl || '<small>bowl</small>'}</div></div>
      <div class="cshelf" role="group" aria-label="Pantry">${COOK_INGREDIENTS.map(i => `<button class="cing ${i.id === hintId ? 'glow' : ''}" data-kact="ing" data-kid="${i.id}" ${dis}><span>${i.e}</span><small>${esc(i.name)}</small></button>`).join('')}</div>`;
  } else if (st.k === 'wash') {
    work = `<button class="cbig kwash ${glow}" data-kact="tap" aria-label="Scrub the ${kname(st.item)} (${d.progress} of ${st.n})" ${dis}><span class="cfood">${ingrE(st.item)}</span><span class="kdrops" aria-hidden="true">${'💧'.repeat(d.progress + 1)}</span></button><p class="ccount">${d.progress} of ${st.n} scrubs</p>`;
  } else if (st.k === 'slice') {
    const cuts = d.progress;
    work = `<button class="cbig cslice ${glow}" data-kact="tap" aria-label="Cut (${cuts + 1} of ${st.n} pieces)" ${dis}><span class="cfood">${ingrE(st.item)}</span>${Array.from({ length: cuts }, (_, k) => `<i class="ccut" style="left:${(k + 1) * 100 / st.n}%"></i>`).join('')}</button><p class="ccount">${cuts + 1} of ${st.n} pieces</p>`;
  } else if (st.k === 'measure') {
    work = `<div class="crow"><button class="cbig kjar ${glow}" data-kact="tap" aria-label="Scoop a spoon of ${kname(st.item)} (${d.progress} of ${st.n})" ${dis}><span class="cfood">${ingrE(st.item)}</span><span class="kspoon" aria-hidden="true">🥄</span></button>
      <div class="cbowl kcount" aria-label="${d.progress} spoons in the bowl">${'🥄'.repeat(d.progress) || '<small>bowl</small>'}</div></div><p class="ccount">${d.progress} of ${st.n} spoons</p>`;
  } else if (st.k === 'pour') {
    work = `<div class="crow cpourrow"><div class="ccup" aria-label="Cup, filled ${Math.round(Math.min(1, c.pour) * 100)} percent; the line is at ${FRAC_SIGN[st.fill]}"><i id="kfill" style="height:${Math.min(100, c.pour * 100)}%"></i><b class="cline" style="bottom:${st.fill * 100}%"><span>${FRAC_SIGN[st.fill]}</span></b></div>
      <div class="cpourbtns">${kbtn('drop', '🥛 Pour a little', glow, dis)}${kbtn('empty', '↺ Start over', 'ghost', dis)}${kbtn('check', '✔ Done pouring', 'amber', dis)}</div></div><p class="ccount">The line is at ${FRACTION_NAMES[st.fill]}${st.fill < 1 ? ` (${FRAC_SIGN[st.fill]})` : ''}.</p>`;
  } else if (st.k === 'stir') {
    work = `<div class="crow"><div class="cbig cstir" id="kstir" role="img" aria-label="Bowl: stir around with your finger">🥣<span class="cspoon" style="transform:rotate(${d.progress * 90}deg)">🥄</span></div><div class="kside"><p class="ccount">${d.progress} of ${st.n} stirs</p>${kbtn('tap', '🥄 Stir', glow, dis)}</div></div>`;
  } else if (st.k === 'blend') {
    work = `<button class="cbig kblend ${glow} ${d.progress % 2 ? 'whirr' : ''}" data-kact="tap" aria-label="Blender button (${d.progress} of ${st.n})" ${dis}><span class="cfood">🫙</span><span class="kblade" aria-hidden="true">🌀</span></button><p class="ccount">${d.progress} of ${st.n} whirrs</p>`;
  } else if (st.k === 'warm' || st.k === 'bake') {
    const oven = st.k === 'bake';
    work = `<div class="cbig ${oven ? 'coven' : 'kstove'} ${c.warming ? 'hot' : ''}" role="img" aria-label="${oven ? 'Oven' : 'Stove'}">${oven ? '🔲' : '🍳'}<span>${c.ready ? (oven ? '🧁' : '✨') : c.warming ? '♨️' : ''}</span></div>${kbtn('heat', oven ? '♨️ Bake!' : '🔥 Turn on the stove', glow, c.warming || c.ready ? 'disabled' : '')}`;
  } else if (st.k === 'decorate') {
    const r = c.rid === 'mystery' ? MYSTERY_DISH : RECIPES.find(x => x.id === c.rid);
    const spots = Array.from({ length: st.n }, (_, k) => { const a = k / st.n * Math.PI * 2, on = k < d.progress; return `<button class="cspot ${on ? 'on' : ''} ${glow && !on ? 'glow' : ''}" data-kact="tap" style="left:${50 + Math.cos(a) * 30}%;top:${50 + Math.sin(a) * 30}%" aria-label="Topping spot ${k + 1}" ${on || c.ready ? 'disabled' : ''}>${on ? ingrE(st.item) : '＋'}</button>`; }).join('');
    work = `<div class="cplate">${dishPic(r, 'dishpic cdish')}${spots}</div><p class="ccount">${d.progress} of ${st.n} ${ingrE(st.item)}</p>`;
  }
  const next = c.ready ? `<button class="btn amber cnext" data-kact="next">${d.step + 1 >= o.steps.length - 1 ? '🍽️ Ready to serve!' : '✔ Next step'}</button>` : '';
  return `<div class="ktop"><b>${c.dishE || '🍲'} ${esc(c.name)}</b>${c.mode === 'challenge' ? '<small>📖 Recipe challenge</small>' : ''}</div>
    <div class="csteps" aria-label="Step ${d.step + 1} of ${o.steps.length}">${steps}</div>
    <div class="row center kmsgrow"><p class="cmsg" id="kmsg" aria-live="polite">${esc(c.msg || kitchenStepText(st, c))}</p><button class="btn ghost small" data-kact="say" aria-label="Say it again">🔊</button>${c.ready ? '' : '<button class="btn ghost small" data-kact="hint" aria-label="Hint">💡</button>'}</div>
    <div class="cwork">${work}</div>${next}`;
}
// Input for everything in the cooking panel. Returns true when handled.
function kitchenHandle(t) {
  const c = KCOOK(); if (!c) return false; const dd = t.dataset, a = dd.kact;
  if (a === 'free') { c.stage = 'pick'; c.picks = []; SFX.tap(); render(); speak('Pick 2 or 3 things to mix.'); return true; }
  if (a === 'challenge') { c.stage = 'choose'; SFX.tap(); render(); speak('Pick a recipe card!'); return true; }
  if (a === 'cafe') { SFX.tap(); startGame('cafe', 'sprout'); return true; }
  if (dd.krecipe) { SFX.tap(); kitchenBegin(dd.krecipe, 'challenge'); return true; }
  if (dd.ingr && c.stage === 'pick') {
    const k = c.picks.indexOf(dd.ingr);
    if (k >= 0) c.picks.splice(k, 1); else if (c.picks.length < 3 && ingr(dd.ingr)) { c.picks.push(dd.ingr); speak(ingr(dd.ingr).name); }
    SFX.tap(); render(); return true;
  }
  if (dd.act === 'mix' && c.stage === 'pick' && c.picks.length >= 2) { const dish = cookDish(c.picks); SFX.pop(); kitchenBegin(dish.id, 'free', c.picks.slice()); return true; }
  if (dd.act === 'cookagain' && c.stage === 'done') { M.act = { kind: 'cook', stage: 'menu', picks: [] }; render(); return true; }
  if (c.stage !== 'steps' || !a) return false;
  const d = c.d, st = cafeStep(d), done = say => { c.ready = true; c.hint = false; c.msg = say; SFX.good(); render(); speak(say); };
  if (a === 'say') { speak(c.msg || kitchenStepText(st, c)); return true; }
  if (a === 'hint') { c.hint = true; SFX.tap(); const h = st.k === 'gather' ? kitchenHint(d) : null; c.msg = h ? `Try the ${kname(h)}!` : kitchenStepText(st, c); render(); speak(c.msg); return true; }
  if (a === 'next' && c.ready) {
    Object.assign(c, { ready: false, pour: 0, warming: false, hint: false, msg: null });
    if (cafeNext(d) !== 'step' || cafeStep(d).k === 'serve') return kitchenCooked(), true;
    SFX.tap(); render(); speak(kitchenStepText(cafeStep(d), c)); return true;
  }
  if (c.ready) return true;
  if (a === 'ing' && st.k === 'gather') {
    const id = dd.kid, res = cafeGather(d, id);
    if (res === 'wrong') { d.mistakes--; SFX.tap(); c.msg = `Hmm, no ${kname(id)} in this one. Tap 💡 for a hint!`; kitchenSay(c.msg); return true; }
    if (res === 'enough') { c.msg = `That's enough ${kname(id)}!`; kitchenSay(c.msg); return true; }
    SFX.pop(); c.msg = null; c.hint = false;
    if (res === 'done') return done('All in the bowl!'), true;
    render(); speak(`${d.got[id]} ${ingrN(id)}`); return true;
  }
  if (a === 'tap' && COOK_TAP_STEPS.includes(st.k)) {
    SFX.pop(); if (kitchenTap(d)) return done({ slice: 'Nice cutting!', stir: 'All mixed!', decorate: 'So pretty!', wash: 'Squeaky clean!', measure: `${st.n} spoons. Perfect!`, blend: 'Whirr! All smooth!' }[st.k]), true;
    c.msg = null;
    if (st.k === 'stir' && $('#kstir')) { const n = $('.ksteps .ccount'); if (n) n.textContent = `${d.progress} of ${st.n} stirs`; return true; } // keep the bowl (and a finger stirring it) in place
    render(); if (st.k === 'measure') speak(String(d.progress)); return true;
  }
  if (st.k === 'pour') {
    if (a === 'drop') { c.pour = Math.min(1.125, c.pour + 0.125); SFX.tap(); c.msg = c.pour > 1 ? 'Whoa, it spilled! Tap Start over.' : null; render(); return true; }
    if (a === 'empty') { c.pour = 0; c.msg = null; render(); return true; }
    if (a === 'check') { if (cafePourOk(st.fill, c.pour)) return done('Right on the line!'), true; c.msg = c.pour < st.fill ? 'A little more!' : 'Too much! Tap Start over.'; SFX.tap(); kitchenSay(c.msg); return true; }
  }
  if (a === 'heat' && (st.k === 'warm' || st.k === 'bake') && !c.warming) {
    c.warming = true; SFX.tap(); c.msg = st.k === 'bake' ? 'Into the warm oven…' : 'Sizzle, sizzle…'; render(); speak(c.msg);
    const sid = M.sid; Timers.later(() => { if (M.sid !== sid || M.act !== c) return; c.warming = false; done('Ding! All done!'); }, calm() ? 600 : 1500);
    return true;
  }
  return true;
}
function afterKitchenRender() { const c = KCOOK(); if (c && c.stage === 'steps' && cafeStep(c.d).k === 'stir' && !c.ready) bindStir(() => { const b = $('#kstir'); if (b) kitchenHandle({ dataset: { kact: 'tap' } }); }, '#kstir'); }
