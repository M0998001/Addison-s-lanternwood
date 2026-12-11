// ---------- MOCHI'S HOME (DOM) ----------
// Room, care activities, wardrobe, boutique and decorating. Rules live in pet.js; this file only draws and
// calls them. Every care action finishes with one tap-able step and commits once; leaving cancels for free.
let M = { view: 'room', tab: 'food', act: null, mood: null, busy: false, sleeping: false };
const resetMochi = () => { M = { view: 'room', tab: M.tab || 'food', act: null, mood: null, busy: false, sleeping: false }; };
const CARE_SAY = { cuddle: ['I love cuddles!', 'You make me so happy!', "I'm so happy you're here!"], feed: ['Yum, yum!', 'Thank you, that was tasty!'], wash: ['Bubbles! So sparkly!'], brush: ['Ooh, so fluffy!'], play: ['Wheee! That was fun!', 'Again, again!'], rest: ['Sweet dreams!'] };
const SLOT_NAMES = { head: '👒 Head', face: '👓 Face', neck: '🧣 Neck', body: '🧥 Outfit', wings: '🪽 Wings', friend: '🦋 Buddy', aura: '✨ Magic' };
const AURA_PARTS = { sparkletrail: '✨', flowertrail: '🌸', stardust: '⭐', firefly: '•', moonglow: '🌙', snowsparkle: '❄️', rainbowaura: '🌈', crystalaura: '💎' };
const hasMochiArt = () => typeof MOCHI_ART === 'object' && !!MOCHI_ART['stage-1-idle'];

// Mochi with clothes, in a given mood. Falls back to the original drawing if the art pack is missing.
function mochiFigure(p, mood = 'idle', cls = '') {
  if (!hasMochiArt()) return `<div class="mfig ${cls}">${petSVG(p, '', { pose: mood === 'sleep' ? 'sleep' : mood === 'eat' ? 'eat' : mood === 'happy' || mood === 'cuddle' ? 'joy' : null })}</div>`;
  const stage = formStage(currentForm(p)), w = p.wear, acc = id => id && PET_ACC.find(a => a.id === id);
  const draw = slot => { const a = acc(w[slot]); if (!a) return ''; if (MOCHI_WEAR_SVG[a.id]) return MOCHI_WEAR_SVG[a.id];
    const [x, y] = { head: [160, 62], face: [160, 158], neck: [160, 212], friend: [268, 96] }[slot] || [160, 160];
    return `<text x="${x}" y="${y}" font-size="${{ head: 70, face: 84, neck: 52, friend: 50 }[slot] || 50}" text-anchor="middle" dominant-baseline="middle">${a.e}</text>`; };
  const back = w.wings ? `<svg class="mlayer" viewBox="0 0 320 320" aria-hidden="true">${draw('wings')}</svg>` : '';
  const front = ['body', 'neck', 'face', 'head', 'friend'].map(draw).join('');
  const aura = acc(w.aura);
  const parts = aura ? Array.from({ length: 8 }, (_, k) => `<span class="apart a${k}" aria-hidden="true">${AURA_PARTS[aura.id] || aura.e}</span>`).join('') : '';
  return `<div class="mfig ${cls} mood-${mood} ${aura ? 'aura-' + aura.id : ''}">${back}${mochiSvg(stage, mood, p.color)}<svg class="mlayer" viewBox="0 0 320 320" aria-hidden="true">${front}</svg>${parts}</div>`;
}
function mochiLabel(p) { const worn = PET_SLOTS.map(s => p.wear[s] && PET_ACC.find(a => a.id === p.wear[s])).filter(Boolean).map(a => a.name); return `${p.name}, ${currentForm(p).name}${worn.length ? ', wearing ' + worn.join(', ') : ''}`; }

function mochiRoom(p) {
  const furn = ROOM_SLOTS.map(sl => { const f = p.room[sl.id] && MOCHI_FURNITURE.find(x => x.id === p.room[sl.id]); const deco = M.view === 'decorate';
    return f || deco ? `<${deco ? 'button' : 'span'} class="rslot ${f ? 'full' : 'empty'}" ${deco ? `data-rslot="${sl.id}" aria-label="${esc(sl.name)}: ${f ? esc(f.name) : 'empty'}"` : 'aria-hidden="true"'} style="left:${sl.x}%;top:${sl.y}%;font-size:${sl.size}cqw">${f ? f.e : '＋'}</${deco ? 'button' : 'span'}>` : ''; }).join('');
  const mood = M.sleeping ? 'sleep' : M.mood || (M.view === 'wardrobe' ? 'curious' : 'idle');
  const targets = M.act && M.act.targets ? M.act.targets.map((t, k) => t.done ? '' : `<button class="ctarget" data-target="${k}" style="left:${t.x}%;top:${t.y}%" aria-label="${M.act.kind === 'brush' ? 'Brush here' : M.act.kind === 'play' ? 'Catch it' : 'Pop the bubble'} (${k + 1} of ${M.act.targets.length})">${M.act.icon}</button>`).join('') : '';
  const food = M.act && M.act.kind === 'feed' && M.act.food ? `<div class="foodchip" id="foodchip" data-dragfood="1" role="img" aria-label="${esc(foodInfo(M.act.food).name)}, ready">${foodInfo(M.act.food).e}</div>` : '';
  return `<div class="mroom" id="stage">${MOCHI_FILES.includes('mochi/rooms/bedroom') ? '<img class="mbg" src="art/mochi/rooms/bedroom.svg" alt="" decoding="async">' : ''}${furn}
    <button class="mpet ${M.sleeping ? '' : 'bob'}" id="petsvg" data-act="cuddle" aria-label="${esc(mochiLabel(p))}. Tap to cuddle.">${mochiFigure(p, mood)}</button>${targets}${food}
    <div class="petsay" id="petsay" aria-live="polite">${esc(M.say || (M.sleeping ? 'Zzz… sweet dreams!' : petMoodLine(p)))}</div></div>`;
}
const foodInfo = id => id === 'basic' ? BASIC_SNACK : PET_FOOD.find(f => f.id === id);

function careBar() {
  if (M.act) {
    const a = M.act, left = a.targets ? a.targets.filter(t => !t.done).length : 0;
    const msg = { feed: a.food ? `Tap Feed, or drag the ${esc(foodInfo(a.food).name)} to ${esc(S.pet.name)}.` : 'Pick a snack.', wash: left ? `Pop the bubbles! ${left} to go.` : 'All soapy! Now rinse.', brush: `Brush ${left} more time${left === 1 ? '' : 's'}.`, play: left ? `Catch the ${esc(a.icon)}! ${left} to go.` : '' }[a.kind];
    const foods = a.kind === 'feed' ? `<div class="grid treats foodtray">${['basic', ...PET_FOOD.filter(f => S.inv.food[f.id]).map(f => f.id)].map(id => { const f = foodInfo(id); return `<button class="card treat ${a.food === id ? 'sel' : ''}" data-pickfood="${id}" aria-pressed="${a.food === id}"><span class="te">${f.e}</span>${esc(f.name)}<small>${id === 'basic' ? 'Free' : '× ' + S.inv.food[id]}</small></button>`; }).join('')}</div>` : '';
    const toys = a.kind === 'play' && !a.toy ? `<div class="grid treats">${MOCHI_TOYS.filter(t => S.owned.toys.includes(t.id)).map(t => `<button class="card treat" data-picktoy="${t.id}"><span class="te">${t.e}</span>${esc(t.name)}</button>`).join('')}</div>` : '';
    return `<div class="carebox"><p class="caremsg" aria-live="polite">${a.kind === 'play' && !a.toy ? 'Pick a toy to play with.' : msg}</p>${foods}${toys}<div class="row center">
      ${a.kind === 'feed' ? `<button class="btn" data-act="dofeed" ${a.food ? '' : 'disabled'}>🍽️ Feed</button>` : ''}${a.kind === 'wash' && !left ? '<button class="btn" data-act="rinse">🚿 Rinse</button>' : ''}
      <button class="btn ghost" data-act="cancelcare">✖ Not now</button></div></div>`;
  }
  const b = (act, e, n) => `<button class="btn ${act === 'rest' && M.sleeping ? 'amber' : 'ghost'}" data-care="${act}">${act === 'rest' && M.sleeping ? '☀️ Wake up' : `${e} ${n}`}</button>`;
  return `<div class="carebtns" role="group" aria-label="Care for ${esc(S.pet.name)}">${b('feed', '🍎', 'Feed')}${b('wash', '🫧', 'Bath')}${b('brush', '🪮', 'Brush')}${b('play', '🎾', 'Play')}${b('rest', '🌙', 'Nap')}</div>`;
}

function mochiHeader(p) {
  const prog = petProgress(p.xp), form = currentForm(p);
  const meters = CARE_KEYS.map(k => `<div class="meter" role="img" aria-label="${CARE_LABELS[k][1]}: ${p.care[k]} out of 100"><span>${CARE_LABELS[k][0]} ${CARE_LABELS[k][1]}</span><b><i style="width:${p.care[k]}%"></i></b></div>`).join('');
  return `<div class="petlevel"><div><b>💚 Friend level ${prog.level}</b> · ${esc(form.name)}</div><div class="xpbar" role="img" aria-label="${prog.maxLevel ? 'Top level' : `${prog.inLevel} of 100 to the next level`}"><i style="width:${prog.inLevel}%"></i></div>
    <small>${prog.nextForm ? `${prog.toForm} more friendship XP until <b>${esc(prog.nextForm.name)}</b>` : `${esc(p.name)} is fully grown, and still learning with you!`}</small></div><div class="meters">${meters}</div>`;
}
const mochiNav = () => `<div class="mnav" role="tablist">${[['room', '🏡 Home'], ['wardrobe', '👒 Wardrobe'], ['boutique', '🛍️ Boutique'], ['decorate', '🪑 Decorate']].map(([v, n]) => `<button class="tab ${M.view === v ? 'on' : ''}" role="tab" aria-selected="${M.view === v}" data-mview="${v}">${n}</button>`).join('')}</div>`;

// ---- Wardrobe ----
function wardrobeView(p) {
  const top = unlockedForms(p.xp).slice(-1)[0];
  const forms = PET_FORMS.map(f => { const open = p.xp >= f.xp, on = currentForm(p).id === f.id;
    return `<button class="card treat formcard ${on ? 'sel' : ''}" ${open ? `data-form="${f.id}"` : 'disabled'} aria-pressed="${on}">${open && hasMochiArt() ? `<span class="formmini">${mochiSvg(formStage(f), 'idle', p.color)}</span>` : `<span class="te">${open ? '🌱' : '🔒'}</span>`}${esc(f.name)}<small>${open ? (on ? 'Showing ✓' : 'Tap to show') : `${f.xp} XP`}</small></button>`; }).join('');
  const auto = `<label class="setrow" style="justify-content:center;gap:8px"><input type="checkbox" id="autoform" ${p.activeForm === null ? 'checked' : ''}> Always show ${esc(p.name)}'s newest form${p.activeForm === null ? '' : ` (now: ${esc(top.name)})`}</label>`;
  const colors = `<div class="row">${S.owned.colors.map(id => { const c = PET_COLORS.find(x => x.id === id); return `<button data-color="${id}" class="swatch ${p.color === id ? 'on' : ''}" style="background:${c.c}" aria-label="${esc(c.name)} fur" aria-pressed="${p.color === id}"></button>`; }).join('')}</div>`;
  const slots = PET_SLOTS.map(sl => { const own = PET_ACC.filter(a => a.slot === sl && S.owned.acc.includes(a.id)); if (!own.length) return '';
    return `<div class="sectionh">${SLOT_NAMES[sl]}</div><div class="grid treats">${own.map(a => `<button class="card treat ${p.wear[sl] === a.id ? 'sel' : ''}" data-wear="${a.id}" aria-pressed="${p.wear[sl] === a.id}"><span class="te">${a.e}</span>${esc(a.name)}<small>${p.wear[sl] === a.id ? 'Wearing ✓' : 'Tap to wear'}</small></button>`).join('')}${p.wear[sl] ? `<button class="card treat" data-takeoff="${sl}"><span class="te">🚫</span>Take off</button>` : ''}</div>`; }).join('');
  return `<div class="sectionh">🌱 Forms</div><div class="grid treats">${forms}</div>${auto}<div class="sectionh">🎨 Fur color</div>${colors}${slots || `<div class="card">Visit the 🛍️ Boutique for bows, hats, wings and magic!</div>`}`;
}

// ---- Boutique ----
const BTABS = [['food', '🍎 Food'], ['clothes', '👒 Clothes'], ['toys', '🧸 Toys'], ['furniture', '🛋️ Furniture'], ['magic', '✨ Magic'], ['colors', '🎨 Colors']];
function boutiqueItems(tab) {
  if (tab === 'food') return PET_FOOD.map(f => ({ kind: 'food', it: f, owned: false, note: `You have ${S.inv.food[f.id] || 0}` }));
  if (tab === 'clothes') return PET_ACC.filter(a => a.slot !== 'aura').map(a => ({ kind: 'acc', it: a, owned: S.owned.acc.includes(a.id) }));
  if (tab === 'magic') return PET_ACC.filter(a => a.slot === 'aura').map(a => ({ kind: 'acc', it: a, owned: S.owned.acc.includes(a.id) }));
  if (tab === 'toys') return MOCHI_TOYS.filter(t => t.price).map(t => ({ kind: 'toy', it: t, owned: S.owned.toys.includes(t.id) }));
  if (tab === 'furniture') return MOCHI_FURNITURE.map(f => ({ kind: 'furniture', it: f, owned: S.owned.furniture.includes(f.id) }));
  return PET_COLORS.filter(c => c.price).map(c => ({ kind: 'color', it: Object.assign({ e: '🎨' }, c, { name: c.name + ' Fur' }), owned: S.owned.colors.includes(c.id) }));
}
function boutiqueView() {
  const items = boutiqueItems(M.tab).map(({ kind, it, owned, note }) => `<button class="card treat bitem ${owned ? 'owned' : ''}" data-bitem="${kind}:${it.id}" aria-label="${esc(it.name)}, ${owned ? 'owned' : it.price + ' coins'}">${kind === 'color' ? `<span class="te"><span class="swatch" style="background:${it.c};display:inline-block"></span></span>` : `<span class="te">${it.e}</span>`}${esc(it.name)}<small>${owned ? 'Owned ✓' : `🪙 ${it.price}`}${note ? ' · ' + note : ''}</small></button>`).join('');
  return `<div class="row" style="justify-content:space-between;align-items:center"><div class="tabs btabs" role="tablist">${BTABS.map(([k, n]) => `<button class="tab ${M.tab === k ? 'on' : ''}" role="tab" aria-selected="${M.tab === k}" data-btab="${k}">${n}</button>`).join('')}</div><span class="pill">🪙 ${S.coins}</span></div><div class="grid treats">${items}</div>`;
}
function previewBuy(kind, id) {
  const p = S.pet, it = kind === 'color' ? PET_COLORS.find(c => c.id === id) : mochiItem(kind, id); if (!it) return;
  const owned = kind === 'color' ? S.owned.colors.includes(id) : (kind === 'acc' ? S.owned.acc : kind === 'toy' ? S.owned.toys : kind === 'furniture' ? S.owned.furniture : []).includes(id);
  const look = kind === 'acc' ? Object.assign({}, p, { wear: Object.assign({}, p.wear, { [it.slot]: id }) }) : kind === 'color' ? Object.assign({}, p, { color: id }) : null;
  const pic = look ? `<div class="bpreview">${mochiFigure(look, 'happy')}</div>` : `<div class="bigemoji">${it.e}</div>`;
  const name = kind === 'color' ? it.name + ' Fur' : it.name;
  if (owned) return modal(`${pic}<h3>${esc(name)}</h3><p>You already have this!</p><div class="row center"><button class="btn" data-m="ok">OK</button></div>`, () => { });
  const can = S.coins >= it.price;
  modal(`${pic}<h3>${esc(name)}</h3><p style="font-size:19px">${can ? `Buy it for 🪙 ${it.price}?` : `This costs 🪙 ${it.price}. You have 🪙 ${S.coins}. Finish a lesson to earn more!`}</p><div class="row center">${can ? `<button class="btn ghost" data-m="no">Not now</button><button class="btn" data-m="buy">Buy</button>` : '<button class="btn" data-m="no">OK</button>'}</div>`, k => {
    if (k !== 'buy') return;
    let r;
    if (kind === 'color') { r = S.owned.colors.includes(id) ? { ok: false } : spendCoins(S, it.price) ? (S.owned.colors.push(id), { ok: true }) : { ok: false }; }
    else r = buyMochiItem(S, kind, id);
    if (!r.ok) return toast(r.error === 'coins' ? 'Not enough coins yet!' : 'You already have this!');
    save(); checkTrophies(); SFX.win(); toast(`${it.e || '🎨'} ${esc(name)} is yours!`);
    if (kind === 'acc') { wearItem(S, id); save(); speak('Do I look magical?'); } else if (kind === 'color') { p.color = id; save(); }
    render();
  });
}

// ---- Screen ----
SCREENS.pet = () => {
  const p = S.pet;
  const body = M.view === 'wardrobe' ? `<div class="mprev">${mochiFigure(p, 'curious')}</div>${wardrobeView(p)}`
    : M.view === 'boutique' ? boutiqueView()
    : M.view === 'decorate' ? `${mochiRoom(p)}<p class="center" style="font-size:18px">Tap a ＋ spot to place furniture, or a piece to move it or put it away.</p>${S.owned.furniture.length ? '' : '<div class="card center">Buy furniture in the 🛍️ Boutique to decorate.</div>'}`
    : `${mochiRoom(p)}${careBar()}${mochiHeader(p)}`;
  return topbar(`🐾 ${esc(p.name)}<small>Your forest friend</small>`, '', `<button class="btn small ghost" data-act="rename">✏️ Name</button>`) + mochiNav() + body;
};
function mochiSay(line, xp) { M.say = line + (xp ? ` (+${xp} friendship XP)` : ''); const el = $('#petsay'); if (el) el.textContent = M.say; speak(line); }
function finishCare(action, opts = {}) {
  const res = careAction(S, action, opts);
  if (res.needsConfirm) { const f = foodInfo(opts.food); return modal(`<div class="bigemoji">${f.e}</div><h3>${esc(S.pet.name)}'s tummy is full. Give the ${esc(f.name)} anyway?</h3><div class="row center"><button class="btn ghost" data-m="no">Save it for later</button><button class="btn" data-m="yes">Yes, a treat!</button></div>`, k => { if (k === 'yes') finishCare(action, Object.assign({}, opts, { confirmTreat: true })); }); }
  if (!res.ok) return;
  save(); checkTrophies();
  M.act = null; M.mood = { feed: 'eat', play: 'play', cuddle: 'cuddle', rest: 'sleep' }[action] || 'happy'; M.sleeping = action === 'rest';
  M.say = null; render(); mochiSay(R.pick(CARE_SAY[action]), res.xp); SFX.good();
  const fx = { cuddle: '💕', feed: opts.food ? foodInfo(opts.food).e : '🍃', wash: '🫧', brush: '✨', play: '⭐' }[action]; if (fx) burst(fx);
  if (action !== 'rest') { M.busy = true; Timers.later(() => { M.busy = false; M.mood = null; M.say = null; if (cur.screen === 'pet') render(); }, 1500); }
  const cel = pendingCelebration(S.pet); if (cel) Timers.later(() => celebrate(cel), 1600);
}
function burst(e) { const st = $('#stage'); if (!st || calm()) return; for (let k = 0; k < 6; k++) { const b = document.createElement('span'); b.className = 'burst'; b.textContent = e; b.style.left = (35 + Math.random() * 30) + '%'; b.style.animationDelay = (k * 0.08) + 's'; st.appendChild(b); Timers.later(() => b.remove(), 1600); } }
function celebrate() {
  const form = pendingCelebration(S.pet); if (!form || cur.screen !== 'pet' || document.querySelector('.modal')) return; // once, and never on top of another window
  const p = S.pet; p.seenForm = PET_FORMS.indexOf(form); save();
  modal(`<div class="celebrate">${mochiFigure(Object.assign({}, p, { activeForm: form.id }), 'happy', 'grow')}</div><h3>🌟 ${esc(p.name)} grew into ${esc(form.name)}!</h3><p style="font-size:18px">Learning and playing together made ${esc(p.name)} grow.</p><div class="row center"><button class="btn" data-m="ok">Yay!</button></div>`, () => { if (cur.screen === 'pet') render(); });
  if (!calm()) SFX.win(); speak(`Wow! ${p.name} grew into ${form.name}!`);
}
const startTargets = (kind, icon, n = 3) => ({ kind, icon, targets: Array.from({ length: n }, (_, k) => ({ x: [36, 58, 47, 40, 62][k], y: [38, 46, 60, 52, 34][k], done: false })) });
HANDLERS.pet = t => {
  const p = S.pet, d = t.dataset;
  if (d.mview) { if (M.busy) return; M.view = d.mview; M.act = null; return render(); }
  if (d.act === 'rename') return modal(`<h3>Name your pet</h3><input type="text" id="pn" maxlength="14" value="${esc(p.name)}" style="width:100%;font-size:24px;text-align:center" aria-label="Pet name"><div class="row center" style="margin-top:14px"><button class="btn" data-m="ok">Save</button></div>`, k => { const v = document.getElementById('pn').value.trim(); if (k === 'ok' && v) { p.name = v; save(); render(); } });
  // Wardrobe
  if (d.form) { setPetForm(S, d.form); save(); SFX.tap(); return render(); }
  if (d.wear) { if (wearItem(S, d.wear)) { save(); SFX.tap(); render(); } return; }
  if (d.takeoff) { takeOff(S, d.takeoff); save(); SFX.tap(); return render(); }
  if (d.color) { if (S.owned.colors.includes(d.color)) { p.color = d.color; save(); SFX.tap(); render(); } return; }
  // Boutique
  if (d.btab) { M.tab = d.btab; return render(); }
  if (d.bitem) { const [kind, id] = d.bitem.split(':'); return previewBuy(kind, id); }
  // Decorate
  if (d.rslot) {
    const sl = d.rslot, own = MOCHI_FURNITURE.filter(f => S.owned.furniture.includes(f.id));
    return modal(`<h3>🪑 ${esc(ROOM_SLOTS.find(s => s.id === sl).name)}</h3><div class="grid treats">${own.map(f => `<button class="card treat ${p.room[sl] === f.id ? 'sel' : ''}" data-m="${f.id}"><span class="te">${f.e}</span>${esc(f.name)}</button>`).join('') || '<p>No furniture yet.</p>'}</div><div class="row center">${p.room[sl] ? '<button class="btn ghost" data-m="__away">📦 Put away</button>' : ''}<button class="btn ghost" data-m="__x">Close</button></div>`, k => {
      if (!k || k === '__x') return; placeFurniture(S, sl, k === '__away' ? null : k); save(); SFX.tap(); render();
    });
  }
  if (M.busy) return;
  // Care
  if (d.act === 'cuddle') { if (M.view !== 'room' || M.act) return; if (M.sleeping) { M.sleeping = false; return render(); } return finishCare('cuddle'); }
  if (d.care) {
    const a = d.care;
    if (a === 'rest') { if (M.sleeping) { M.sleeping = false; M.mood = 'happy'; render(); mochiSay('Good morning! I feel rested!'); Timers.later(() => { M.mood = null; if (cur.screen === 'pet') render(); }, 1200); return; } return finishCare('rest'); }
    M.sleeping = false;
    M.act = a === 'feed' ? { kind: 'feed', food: null } : a === 'wash' ? startTargets('wash', '🫧') : a === 'brush' ? startTargets('brush', '✨') : { kind: 'play', toy: null };
    return render();
  }
  if (d.act === 'cancelcare') { M.act = null; return render(); } // nothing was used or changed
  if (d.pickfood) { M.act.food = d.pickfood; render(); return speak(foodInfo(d.pickfood).name); }
  if (d.act === 'dofeed' && M.act && M.act.food) return finishCare('feed', { food: M.act.food });
  if (d.picktoy) { const toy = MOCHI_TOYS.find(x => x.id === d.picktoy); if (!toy || !S.owned.toys.includes(toy.id)) return; M.act = Object.assign(startTargets('play', toy.e), { toy: toy.id }); return render(); }
  if (d.target !== undefined && M.act && M.act.targets) {
    const tg = M.act.targets[+d.target]; if (!tg || tg.done) return;
    tg.done = true; SFX.pop(); t.remove();
    const left = M.act.targets.filter(x => !x.done).length;
    if (!left && M.act.kind === 'brush') return finishCare('brush');
    if (!left && M.act.kind === 'play') return finishCare('play');
    return render();
  }
  if (d.act === 'rinse' && M.act && M.act.kind === 'wash' && M.act.targets.every(x => x.done)) return finishCare('wash');
};
AFTER.pet = () => {
  const cel = M.view === 'room' && pendingCelebration(S.pet); if (cel) Timers.later(() => celebrate(cel), 400);
  // Swiping across bubbles or brush spots works as well as tapping them.
  const st = $('#stage'); if (!st) return;
  let down = false;
  st.addEventListener('pointerdown', () => { down = true; });
  st.addEventListener('pointerup', () => { down = false; });
  st.addEventListener('pointerover', e => { if (!down) return; const b = e.target.closest('[data-target]'); if (b && M.act && (M.act.kind === 'wash' || M.act.kind === 'brush')) HANDLERS.pet(b); });
  // Drag the chosen food onto Mochi to feed.
  const chip = $('#foodchip'); if (!chip) return;
  chip.addEventListener('pointerdown', e => {
    e.preventDefault(); chip.setPointerCapture(e.pointerId); const r0 = st.getBoundingClientRect();
    const mv = ev => { chip.style.left = (ev.clientX - r0.left) + 'px'; chip.style.top = (ev.clientY - r0.top) + 'px'; };
    const up = ev => { chip.removeEventListener('pointermove', mv); chip.removeEventListener('pointerup', up); chip.removeEventListener('pointercancel', up);
      const pr = $('#petsvg').getBoundingClientRect(); if (ev.type === 'pointerup' && ev.clientX > pr.left && ev.clientX < pr.right && ev.clientY > pr.top && ev.clientY < pr.bottom) finishCare('feed', { food: M.act.food }); else { chip.style.left = ''; chip.style.top = ''; } };
    chip.addEventListener('pointermove', mv); chip.addEventListener('pointerup', up); chip.addEventListener('pointercancel', up);
  });
};
// Wardrobe checkbox ("always show the newest form").
document.addEventListener('change', e => { if (e.target && e.target.id === 'autoform' && cur.screen === 'pet') { if (e.target.checked) setPetForm(S, null); else setPetForm(S, currentForm(S.pet).id); save(); render(); } });
