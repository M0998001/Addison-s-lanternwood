// ---------- SHOP ----------
let shopTab = 'games';
SCREENS.shop = () => {
  const tabs = [['games', '🎮 Games'], ['pet', '🐾 Pet Things'], ['stickers', '📒 Stickers'], ['village', '🏡 Village']].map(([k, n]) => `<button class="tab ${shopTab === k ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('');
  let items = '';
  const card = (id, e, name, desc, price, owned, extra = '') => `<button class="card item ${!owned && S.coins < price ? 'cant' : ''}" data-buy="${id}"><span class="ie">${e}</span><span class="in">${esc(name)}</span><span class="idesc">${desc}</span>${owned ? `<span class="price owned">${owned === true ? 'Owned ✓' : owned}</span>` : `<span class="price">🪙 ${price}</span>`}${extra}</button>`;
  if (shopTab === 'games') items = GAMES.map(g => card('g:' + g.id, g.e, g.name, `${SUBJ[g.subj].emoji} ${g.desc}`, g.price, S.owned.games.includes(g.id))).join('');
  if (shopTab === 'pet') {
    items = PET_FOOD.map(f => card('f:' + f.id, f.e, f.name, `A yummy snack for ${esc(S.pet.name)}. You have ${S.inv.food[f.id] || 0}.`, f.price, false)).join('')
      + PET_ACC.map(a => card('a:' + a.id, a.e, a.name, `Something to wear (${a.slot}).`, a.price, S.owned.acc.includes(a.id))).join('')
      + PET_COLORS.filter(c => c.price).map(c => card('c:' + c.id, `<svg width="60" height="60"><circle cx="30" cy="30" r="26" fill="${c.c}" stroke="${c.d}" stroke-width="4"/></svg>`, c.name + ' Fur', 'A new color for your pet!', c.price, S.owned.colors.includes(c.id))).join('');
  }
  if (shopTab === 'stickers') { const have = Object.keys(S.stickers).length; items = card('s:pack', '🎁', 'Mystery Sticker', `Get a surprise sticker for your book! (${have}/${STICKERS.length} collected)`, STICKER_PACK, false); }
  if (shopTab === 'village') {
    items = VILLAGE.map(v => card('v:' + v.id, v.e, v.name, `Place it in your village. You have ${S.inv.village[v.id] || 0} to place.`, v.price, false)).join('')
      + SKY.map(k => card('k:' + k.id, k.e, k.name, 'Hangs in your village sky!', k.price, S.owned.sky.includes(k.id))).join('');
  }
  return topbar('🛍️ Prize Shop<small>Trade coins for prizes</small>') + `<div class="tabs">${tabs}</div><div class="grid items">${items}</div>`;
};
HANDLERS.shop = t => {
  if (t.dataset.tab) { shopTab = t.dataset.tab; SFX.tap(); return render(); }
  if (!t.dataset.buy) return;
  const [k, id] = t.dataset.buy.split(':');
  if (k === 'g') { const g = GAMES.find(x => x.id === id); if (S.owned.games.includes(id)) return go('games'); return confirmBuy(g.name, g.e, g.price, () => { S.owned.games.push(id); toast(`${g.e} ${g.name} unlocked! Play it in Games.`); }); }
  if (k === 'f') { const f = PET_FOOD.find(x => x.id === id); return confirmBuy(f.name, f.e, f.price, () => { S.inv.food[id] = (S.inv.food[id] || 0) + 1; toast(`${f.e} Added to ${esc(S.pet.name)}'s snacks!`); }); }
  if (k === 'a') { const a = PET_ACC.find(x => x.id === id); if (S.owned.acc.includes(id)) return go('pet'); return confirmBuy(a.name, a.e, a.price, () => { S.owned.acc.push(id); S.pet.wear[a.slot] = id; toast(`${a.e} ${esc(S.pet.name)} is wearing it!`); }); }
  if (k === 'c') { const c = PET_COLORS.find(x => x.id === id); if (S.owned.colors.includes(id)) return go('pet'); return confirmBuy(c.name + ' Fur', '🎨', c.price, () => { S.owned.colors.push(id); S.pet.color = id; toast('New fur color!'); }); }
  if (k === 'v') { const v = VILLAGE.find(x => x.id === id); return confirmBuy(v.name, v.e, v.price, () => { S.inv.village[id] = (S.inv.village[id] || 0) + 1; toast(`${v.e} Go to My Village to place it!`); }); }
  if (k === 'k') { const s = SKY.find(x => x.id === id); if (S.owned.sky.includes(id)) return go('village'); return confirmBuy(s.name, s.e, s.price, () => { S.owned.sky.push(id); toast(`${s.e} It's in your village sky!`); }); }
  if (k === 's') return confirmBuy('Mystery Sticker', '🎁', STICKER_PACK, () => {
    const missing = STICKERS.filter(x => !S.stickers[x[0]]);
    const pick = missing.length && R.chance(0.75) ? R.pick(missing) : R.pick(STICKERS);
    const isNew = !S.stickers[pick[0]]; S.stickers[pick[0]] = (S.stickers[pick[0]] || 0) + 1;
    setTimeout(() => modal(`<div style="font-size:110px" class="happyjump">${pick[0]}</div><h3>${isNew ? 'NEW sticker!' : 'Another one!'} ${pick[1]}</h3><button class="btn" data-m="ok">Yay!</button>`), 50);
    if (isNew) confetti();
  });
};

// ---------- GAMES HUB ----------
SCREENS.games = () => {
  const cards = GAMES.map(g => { const own = S.owned.games.includes(g.id); const best = S.bestGame[g.id]; return `<button class="card item ${own ? '' : 'cant'}" data-game="${g.id}"><span class="ie">${g.e}</span><span class="in">${g.name}</span><span class="idesc">${SUBJ[g.subj].emoji} ${g.desc}${best ? `<br><b>Best: ${best}</b>` : ''}</span>${own ? `<span class="price owned">Play · 1 🎟️</span>` : `<span class="price">🔒 🪙 ${g.price} in shop</span>`}</button>`; }).join('');
  const note = S.tickets > 0 ? `You have <b>${S.tickets}</b> game ticket${S.tickets === 1 ? '' : 's'}! 🎟️` : `No tickets yet. <b>Finish a lesson</b> to earn a game ticket! 🎟️`;
  return topbar('🎮 Games<small>Each play uses 1 ticket</small>') + `<div class="hero">${pipSVG('mascot')}<div class="bubble">${note}</div></div><div class="grid items">${cards}</div>`;
};
HANDLERS.games = t => {
  const id = t.dataset.game; if (!id) return;
  const g = GAMES.find(x => x.id === id);
  if (!S.owned.games.includes(id)) { shopTab = 'games'; toast(`Buy ${g.name} in the Prize Shop first!`); return go('shop'); }
  if (gameLimitUp()) { SFX.bad(); modal(`<div class="bigemoji">🌙</div><h3>Games are resting until tomorrow</h3><p style="font-size:20px">Your tickets are safe! You can still do lessons and visit the shop.</p><button class="btn" data-m="ok">OK</button>`); return; }
  if (S.tickets < 1) { SFX.bad(); modal(`<div class="bigemoji">🎟️</div><h3>You need a ticket!</h3><p style="font-size:20px">Finish a lesson to earn a game ticket.</p><button class="btn" data-m="ok" >OK</button>`); return; }
  if (!spendTicket(S)) return; save(); go('play', { id });
};

// ---------- PET ----------
// ---------- MOCHI ----------
// Care is free and always works. Nothing goes down while Addison is away; friendship XP only grows.
let petBusy = false, petPose = null;
const CARE_BTNS = [['cuddle', '🤗', 'Cuddle'], ['play', '🎾', 'Play'], ['wash', '🫧', 'Bubble bath'], ['brush', '🪮', 'Brush'], ['rest', '🌙', 'Nap']];
const CARE_SAY = { cuddle: ['I love cuddles!', 'You make me so happy!'], feed: ['Yum, yum!', 'Thank you, that was tasty!'], wash: ['Bubbles! So sparkly!'], brush: ['Ooh, so fluffy!'], play: ['Wheee! That was fun!'], rest: ['Sweet dreams!'] };
SCREENS.pet = () => {
  const p = S.pet, prog = petProgress(p.xp), form = currentForm(p);
  const meters = CARE_KEYS.map(k => `<div class="meter" role="img" aria-label="${CARE_LABELS[k][1]}: ${p.care[k]} out of 100"><span>${CARE_LABELS[k][0]} ${CARE_LABELS[k][1]}</span><b><i style="width:${p.care[k]}%"></i></b></div>`).join('');
  const foods = [`<button class="card treat" data-feed="basic" style="min-height:96px"><span class="te">${BASIC_SNACK.e}</span>${BASIC_SNACK.name}<small>Free, any time</small></button>`]
    .concat(PET_FOOD.filter(f => S.inv.food[f.id]).map(f => `<button class="card treat" data-feed="${f.id}" style="min-height:96px"><span class="te">${f.e}</span>${f.name}<small>× ${S.inv.food[f.id]}</small></button>`)).join('');
  const slots = PET_SLOTS, wear = S.owned.acc.length ? slots.map(sl => { const own = PET_ACC.filter(a => a.slot === sl && S.owned.acc.includes(a.id)); if (!own.length) return ''; return own.map(a => `<button class="card treat" data-wear="${a.id}" style="min-height:96px;${p.wear[sl] === a.id ? 'outline:4px solid var(--amber)' : ''}"><span class="te">${a.e}</span>${a.name}<small>${p.wear[sl] === a.id ? 'Wearing ✓' : 'Tap to wear'}</small></button>`).join(''); }).join('') : `<div class="card" style="grid-column:1/-1">Buy hats, glasses and buddies in the Prize Shop! 🎀</div>`;
  const colors = S.owned.colors.length > 1 ? `<div class="sectionh">🎨 Fur color</div><div class="row">${S.owned.colors.map(id => { const c = PET_COLORS.find(x => x.id === id); return `<button data-color="${id}" style="width:56px;height:56px;border-radius:50%;background:${c.c};border:4px solid ${p.color === id ? 'var(--amber)' : '#fff'}"></button>`; }).join('')}</div>` : '';
  const xpbar = `<div class="petlevel"><div><b>💚 Friend level ${prog.level}</b> · ${esc(form.name)}</div><div class="xpbar" role="img" aria-label="${prog.maxLevel ? 'Top level' : `${prog.inLevel} of 100 to the next level`}"><i style="width:${prog.inLevel}%"></i></div>
    <small>${prog.nextForm ? `${prog.toForm} more friendship XP until <b>${esc(prog.nextForm.name)}</b>` : 'Mochi is fully grown, and still learning with you!'}</small></div>`;
  return topbar(`🐾 ${esc(p.name)}<small>Your forest friend</small>`) + `<div class="petstage" id="stage"><button class="petname" data-act="rename">✏️ ${esc(p.name)}</button><div class="${petPose === 'sleep' ? '' : 'bob'}" id="petsvg">${petSVG(p, '', { pose: petPose })}</div><div class="petsay" id="petsay" aria-live="polite">${esc(petPose === 'sleep' ? 'Zzz… sweet dreams!' : petMoodLine(p))}</div></div>
  ${xpbar}<div class="meters">${meters}</div>
  <div class="carebtns" role="group" aria-label="Care">${CARE_BTNS.map(([a, e, n]) => `<button class="btn ${a === 'rest' && petPose === 'sleep' ? 'amber' : 'ghost'}" data-care="${a}">${a === 'rest' && petPose === 'sleep' ? '☀️ Wake up' : `${e} ${n}`}</button>`).join('')}</div>
  <div class="sectionh">🍽️ Snacks</div><div class="grid treats">${foods}</div>
  <div class="sectionh">👒 Wardrobe</div><div class="grid treats">${wear}</div>${colors}`;
};
function petReact(action, res, food) {
  const p = S.pet, line = R.pick(CARE_SAY[action] || ['Yay!']);
  petPose = action === 'rest' ? 'sleep' : action === 'feed' ? 'eat' : 'joy';
  render();
  const say = $('#petsay'); if (say) say.textContent = line + (res.xp ? ` (+${res.xp} friendship XP)` : '');
  const fx = { cuddle: '💕', feed: food ? (PET_FOOD.find(f => f.id === food) || BASIC_SNACK).e : BASIC_SNACK.e, wash: '🫧', brush: '✨', play: '🎾', rest: '' }[action];
  if (fx) burst(fx);
  speak(line); SFX.good();
  if (action !== 'rest') { petBusy = true; Timers.later(() => { petBusy = false; petPose = null; if (cur.screen === 'pet') render(); }, 1400); }
}
function burst(e) { const st = $('#stage'); if (!st) return; for (let k = 0; k < 6; k++) { const b = document.createElement('span'); b.className = 'burst'; b.textContent = e; b.style.left = (30 + Math.random() * 40) + '%'; b.style.animationDelay = (k * 0.08) + 's'; st.appendChild(b); Timers.later(() => b.remove(), 1600); } }
HANDLERS.pet = t => {
  const p = S.pet;
  if (petBusy) return;
  if (t.dataset.care) {
    const a = t.dataset.care;
    if (a === 'rest' && petPose === 'sleep') { petPose = null; speak("Good morning! I feel rested!"); return render(); } // wake any time
    const res = careAction(S, a); if (!res.ok) return; save(); return petReact(a, res);
  }
  if (t.dataset.feed) {
    const id = t.dataset.feed;
    const go = confirmTreat => { const res = careAction(S, 'feed', { food: id, confirmTreat }); if (res.needsConfirm) return askTreat(); if (!res.ok) return; save(); checkTrophies(); petReact('feed', res, id); };
    const askTreat = () => { const f = PET_FOOD.find(x => x.id === id); modal(`<div class="bigemoji">${f.e}</div><h3>${esc(p.name)}'s tummy is full. Give the ${esc(f.name)} anyway?</h3><div class="row center"><button class="btn ghost" data-m="no">Save it for later</button><button class="btn" data-m="yes">Yes, a treat!</button></div>`, k => { if (k === 'yes') go(true); }); };
    return go(false);
  }
  if (t.dataset.wear) { const a = PET_ACC.find(x => x.id === t.dataset.wear); p.wear[a.slot] = p.wear[a.slot] === a.id ? null : a.id; SFX.tap(); save(); return render(); }
  if (t.dataset.color) { p.color = t.dataset.color; SFX.tap(); save(); return render(); }
  if (t.dataset.act === 'rename') { modal(`<h3>Name your pet</h3><input type="text" id="pn" maxlength="14" value="${esc(p.name)}" style="width:100%;font-size:24px;text-align:center"><div class="row center" style="margin-top:14px"><button class="btn" data-m="ok">Save</button></div>`, k => { const v = document.getElementById('pn').value.trim(); if (v) { p.name = v; save(); render(); } }); setTimeout(() => document.getElementById('pn')?.focus(), 50); }
};
AFTER.pet = () => { $('#stage').addEventListener('click', e => { if (e.target.closest('button') || petBusy) return; HANDLERS.pet({ dataset: { care: 'cuddle' } }); }); };

// ---------- STICKERS ----------
SCREENS.stickers = () => {
  const st = STICKERS.map(([e, n]) => { const c = S.stickers[e]; return `<div class="sticker ${c ? 'have' : 'miss'}">${e}${c > 1 ? `<b>×${c}</b>` : ''}<span class="sn">${c ? n : '?'}</span></div>`; }).join('');
  const tr = TROPHIES.map(t => { const has = S.trophies.includes(t.id); return `<div class="sticker ${has ? 'have' : 'miss'}" title="${esc(t.name)}">${t.e}<span class="sn" style="font-size:9px;line-height:1">${has ? esc(t.name) : '?'}</span></div>`; }).join('');
  return topbar(`📒 Sticker Book<small>${Object.keys(S.stickers).length} of ${STICKERS.length} stickers</small>`) + `<div class="book"><div class="grid stk">${st}</div></div><div class="center" style="margin:14px"><button class="btn amber" data-buystk="1">🎁 Mystery sticker · 🪙 ${STICKER_PACK}</button></div>
  <div class="sectionh">🏆 Trophies<small style="font-size:14px;opacity:.8"> — earned by learning</small></div><div class="book"><div class="grid stk">${tr}</div></div>`;
};
HANDLERS.stickers = t => { if (t.dataset.buystk) HANDLERS.shop({ dataset: { buy: 's:pack' } }); };

// ---------- VILLAGE ----------
SCREENS.village = () => {
  const plots = S.village.plots.map((id, i) => { const v = id && VILLAGE.find(x => x.id === id); return `<button class="plot ${v ? 'full' : ''}" data-plot="${i}">${v ? v.e : ''}</button>`; }).join('');
  const sky = SKY.filter(k => S.owned.sky.includes(k.id)).map(k => `<span class="sky-item bob" style="${k.pos}">${k.e}</span>`).join('');
  const inv = VILLAGE.filter(v => S.inv.village[v.id]).map(v => `${v.e}×${S.inv.village[v.id]}`).join('  ');
  return topbar(`🏡 ${esc(S.name)}'s Village<small>Tap an empty spot to place things</small>`) + `<div class="village"><span class="sky-item" style="left:84%;top:6%">🌙</span>${sky}<div class="plots">${plots}</div></div>
  <div class="card" style="margin-top:14px;font-size:20px">${inv ? `Ready to place: ${inv}` : 'Buy houses, trees and animals in the Prize Shop to build your village!'} <button class="btn small amber" data-go="shop" style="margin-left:8px">🛍️ Shop</button></div>`;
};
HANDLERS.village = t => {
  if (t.dataset.plot === undefined) return;
  const i = +t.dataset.plot, curId = S.village.plots[i];
  if (curId) { const v = VILLAGE.find(x => x.id === curId); modal(`<div class="bigemoji">${v.e}</div><h3>${v.name}</h3><div class="row center"><button class="btn ghost" data-m="keep">Keep it here</button><button class="btn amber" data-m="pick">Pick it up</button></div>`, k => { if (k === 'pick') { S.village.plots[i] = null; S.inv.village[curId] = (S.inv.village[curId] || 0) + 1; save(); render(); } }); return; }
  const avail = VILLAGE.filter(v => S.inv.village[v.id]);
  if (!avail.length) { toast('Buy something in the Prize Shop to place here!'); return; }
  modal(`<h3>What goes here?</h3><div class="grid treats">${avail.map(v => `<button class="card treat" data-m="${v.id}" style="min-height:96px"><span class="te">${v.e}</span>${v.name}<small>× ${S.inv.village[v.id]}</small></button>`).join('')}</div>`, k => { if (!S.inv.village[k]) return; S.inv.village[k]--; if (!S.inv.village[k]) delete S.inv.village[k]; S.village.plots[i] = k; SFX.good(); save(); checkTrophies(); render(); });
};

// ---------- GROWN-UPS: PIN ----------
// The PIN is a simple parental gate on this device, not strong security.
// Modes: 'enter' (normal), 'create' (no PIN yet), 'change' (only after entering the current PIN).
// A new PIN is saved only after it is typed twice; cancelling keeps the old PIN.
let pinBuf = '', pinFirst = null, pinFails = 0, pinLockUntil = 0, parentAuth = false;
function resetPinEntry() { pinBuf = ''; pinFirst = null; }
const pinMode = () => cur.p.mode === 'change' && parentAuth ? 'change' : (S.settings.pin ? 'enter' : 'create');
SCREENS.pin = () => {
  const mode = pinMode(), locked = Date.now() < pinLockUntil;
  const label = locked ? `Too many tries. Wait ${Math.ceil((pinLockUntil - Date.now()) / 1000)} seconds.` : mode === 'enter' ? 'Grown-ups: enter your PIN' : pinFirst ? 'Type the new PIN again' : mode === 'change' ? 'Type a NEW 4-digit PIN' : 'Grown-ups: create a 4-digit PIN';
  const cancel = mode === 'change' ? 'parent' : 'home';
  return topbar('⚙️ Grown-ups', cancel) + `<div class="ppanel" style="max-width:420px;margin:20px auto;text-align:center"><h3 id="pinlabel" aria-live="polite">${label}</h3><div class="pin" role="img" aria-label="${pinBuf.length} of 4 digits">${[0, 1, 2, 3].map(k => `<i class="${k < pinBuf.length ? 'f' : ''}"></i>`).join('')}</div>
  <div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-pd="${d}" ${locked ? 'disabled' : ''}>${d}</button>`).join('')}<button data-pd="del" aria-label="Delete">⌫</button><button data-pd="0" ${locked ? 'disabled' : ''}>0</button><button data-go="${cancel}" aria-label="Cancel">✖</button></div>
  ${mode === 'change' ? '<p style="font-size:14px;color:var(--ink2)">Your current PIN stays until the new one is confirmed.</p>' : ''}</div>`;
};
AFTER.pin = () => { if (Date.now() < pinLockUntil) Timers.later(render, 1000); };
HANDLERS.pin = t => {
  const d = t.dataset.pd; if (d === undefined || Date.now() < pinLockUntil) return;
  if (d === 'del') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 4) pinBuf += d;
  if (pinBuf.length === 4) {
    const v = pinBuf; pinBuf = ''; const mode = pinMode();
    if (mode === 'enter') {
      if (v === S.settings.pin) { pinFails = 0; parentAuth = true; return go('parent'); }
      pinFails++; SFX.bad(); if (pinFails >= 5) { pinLockUntil = Date.now() + 30000; pinFails = 0; } toast('Wrong PIN'); return render();
    }
    if (!pinFirst) { pinFirst = v; return render(); }
    if (pinFirst === v) { S.settings.pin = v; pinFirst = null; save(); parentAuth = true; toast(mode === 'change' ? 'New PIN saved ✓' : 'PIN saved ✓'); return go('parent'); }
    pinFirst = null; toast('PINs did not match. Try again.'); return render();
  }
  render();
};

// ---------- GROWN-UPS: DASHBOARD ----------
const pct = (c, q) => q ? Math.round(100 * c / q) + '%' : '–';
let importPending = null;
function downloadText(name, text, type = 'application/json') {
  const a = document.createElement('a'); const url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function quarantinedKeys() { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(KEYS.corruptPrefix)) out.push(k); } } catch (e) { } return out; }
function recoveryCopy() { try { const raw = localStorage.getItem(KEYS.preImport); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
function keepRecoveryCopy(reason) { try { localStorage.setItem(KEYS.preImport, JSON.stringify({ reason, at: Date.now(), state: S })); return true; } catch (e) { return false; } }
SCREENS.parent = () => {
  const h = S.history, st = S.stats, td = today();
  const todayL = h.filter(x => today(new Date(x.t)) === td);
  const mins = Math.floor((S.time.day === td ? S.time.sec : 0) / 60);
  const rows = SUBJECTS.map(s => { const pr = S.prog[s.key], b = st.bySubj[s.key]; const bests = Array.from({ length: 10 }, (_, i) => pr.best[i + 1] === undefined ? '·' : pr.best[i + 1]).join(' '); return `<tr><td>${s.emoji} ${s.name}</td><td><select data-unlock="${s.key}" aria-label="${s.name} unlocked up to">${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}" ${pr.unlocked === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></td><td>${b.lessons}</td><td>${pct(b.correct, b.questions)}</td><td style="font-family:monospace;font-size:13px">${bests}</td></tr>`; }).join('');
  const hist = h.slice(0, 60).map(x => { const d = new Date(x.t); return `<div>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} — ${SUBJ[x.subj].emoji} ${SUBJ[x.subj].name} L${x.lvl}: <b>${x.score}/10</b> ${x.score >= PASS ? '✅' : ''} (+${x.coins}🪙)</div>`; }).join('') || '<div>No lessons yet.</div>';
  const coverage = st.capped ? `<p style="font-size:14px;color:var(--ink2)">ⓘ All-time totals before version ${APP_VERSION} were rebuilt from the 300 most recent saved lessons; any earlier lessons were not recorded, so true totals are at least this high.</p>` : st.reconstructed ? `<p style="font-size:14px;color:var(--ink2)">ⓘ Totals from before version ${APP_VERSION} were rebuilt from saved lesson history.</p>` : '';
  const rc = recoveryCopy(); const qk = quarantinedKeys();
  const wk = weekSummary(S), maxMin = Math.max(1, ...wk.days.map(d => Math.round((d.learn + d.play) / 60)));
  const bars = wk.days.map(d => { const l = Math.round(d.learn / 60), p = Math.round(d.play / 60); return `<div class="wkday"><div class="wkbars" title="${l} min learning, ${p} min games"><i class="wl" style="height:${Math.round(100 * l / maxMin)}%"></i><i class="wp" style="height:${Math.round(100 * p / maxMin)}%"></i></div><small>${d.date.toLocaleDateString([], { weekday: 'short' })}</small><small>${l}+${p}m</small></div>`; }).join('');
  const now = Date.now();
  const skillRows = Object.entries(S.skills).map(([id, k]) => ({ id, k, info: skillInfo(id), st: skillStatus(k, now) })).filter(x => x.info).sort((a, b) => b.k.last - a.k.last);
  const ST = { mastered: '⭐ Mastered', review: '🔁 Review due', practice: '💪 Needs practice', learning: '🌱 Learning', new: 'New' };
  const skillTable = skillRows.length ? `<table class="ptable"><tr><th>Skill</th><th>Status</th><th>Answered</th><th>Right first try (no hint)</th><th>Hints</th><th>Last practiced</th><th>Next review</th><th></th></tr>${skillRows.map(x => `<tr><td>${esc(x.info.name)}</td><td>${ST[x.st]}</td><td>${x.k.n}</td><td>${pct(x.k.ok, x.k.n)}</td><td>${x.k.hinted}</td><td>${x.k.last ? new Date(x.k.last).toLocaleDateString() : '–'}</td><td>${x.k.mastered && x.k.due ? new Date(x.k.due).toLocaleDateString() : '–'}</td><td>${x.st === 'review' ? `<button class="btn small ghost" data-skillok="${x.id}">Mark reviewed</button>` : ''}</td></tr>`).join('')}</table>` : '<p>No skill data yet. It builds up as she finishes lessons.</p>';
  const mastered = skillRows.filter(x => x.k.mastered).length;
  const rec = recommendation(S);
  const asg = S.assignment;
  const asgSel = `<select id="asgsubj" aria-label="Subject">${SUBJECTS.map(s => `<option value="${s.key}" ${asg && asg.subj === s.key ? 'selected' : ''}>${s.emoji} ${s.name}</option>`).join('')}</select> <select id="asglvl" aria-label="Level">${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}" ${asg && asg.lvl === i + 1 ? 'selected' : ''}>Level ${i + 1}</option>`).join('')}</select>`;
  return topbar('⚙️ Grown-ups<small>Progress & settings</small>', 'home') + `
  <div class="ppanel"><h3>Today</h3><div class="row" style="font-size:18px;gap:24px"><span>📚 Lessons today: <b>${todayL.length}</b></span><span>⏱️ Minutes today: <b>${mins}</b>${S.settings.limit ? ` of ${S.settings.limit}` : ''}</span><span>✅ All-time lessons: <b>${st.lessons}</b></span><span>🎯 All-time accuracy: <b>${pct(st.correct, st.questions)}</b></span><span>🪙 Coins earned: <b>${S.totalCoins}</b></span></div>${coverage}</div>
  <div class="ppanel"><h3>This week</h3><div class="row" style="font-size:17px;gap:22px"><span>📚 Learning: <b>${wk.learnMin} min</b></span><span>🎮 Games: <b>${wk.playMin} min</b></span><span>🛍️ Shop, pet & village: <b>${wk.otherMin} min</b></span><span>✅ Lessons: <b>${wk.lessons}</b></span><span>🎯 Right first try: <b>${pct(wk.first, wk.q)}</b></span><span>💡 Hints used: <b>${wk.hinted}</b></span></div>
    <div class="wk" aria-label="Minutes per day: learning and games">${bars}</div><p style="font-size:13px;color:var(--ink2)"><i class="key wl"></i> learning <i class="key wp"></i> games · Time and first-try tracking started ${new Date(S.trackingSince).toLocaleDateString()}; earlier days show no data.</p></div>
  <div class="ppanel"><h3>Skills & practice</h3><div class="row" style="font-size:17px;gap:22px"><span>🏮 Lanterns lit: <b>${lanternsLit(S)} / 60</b></span><span>⭐ Skills mastered: <b>${mastered}</b></span><span>🎯 All-time right first try: <b>${pct(S.stats.firstOk, S.stats.firstQ)}</b></span></div>
    <p style="font-size:15px">${rec ? `Pip suggests: <b>${esc(rec.label)}</b>. ${esc(rec.why)}.` : 'No practice suggestions right now.'} Mastered = 8 of the last 10 answers right on the first try without a hint. Reviews come ${S.settings.reviewDays.join(', ')} days after mastering. Levels never re-lock.</p>${skillTable}</div>
  <div class="ppanel"><h3>Today's focus</h3><p style="font-size:15px;margin-top:0">Pick a lesson for Pip to suggest first on the home screen (until she finishes it each day).</p><div class="row">${asgSel}<button class="btn small" data-p="asgset">📌 Set focus</button>${asg ? `<button class="btn small ghost" data-p="asgclear">Clear focus</button><span>Now: ${SUBJ[asg.subj].emoji} ${SUBJ[asg.subj].name} level ${asg.lvl}${asg.doneDay === today() ? ' ✅ done today' : ''}</span>` : ''}</div></div>
  <div class="ppanel"><h3>Subjects</h3><table class="ptable"><tr><th>Subject</th><th>Unlocked up to</th><th>Lessons</th><th>Accuracy</th><th>Best score, levels 1–10</th></tr>${rows}</table><p style="font-size:14px;color:var(--ink2)">Change "Unlocked up to" to skip ahead or move her back. A level unlocks automatically after 8/10 on the level before it.</p></div>
  <div class="ppanel"><h3>Settings</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));font-size:17px">
    <label>Child's name<br><input type="text" id="cname" value="${esc(S.name)}" maxlength="16"></label>
    <label>Daily time limit<br><select id="limit">${LIMIT_CHOICES.concat(LIMIT_CHOICES.includes(S.settings.limit) ? [] : [S.settings.limit]).map(m => `<option value="${m}" ${S.settings.limit === m ? 'selected' : ''}>${m ? m + ' minutes' : 'No limit'}</option>`).join('')}</select></label>
    <label>Read-aloud speed<br><select id="rate">${[[0.75, 'Slow'], [0.9, 'Normal'], [1.05, 'Quick']].map(([v, n]) => `<option value="${v}" ${S.settings.rate == v ? 'selected' : ''}>${n}</option>`).join('')}</select> <button class="btn small ghost" data-p="testvoice">🔊 Test</button></label>
    <label>Daily game limit<br><select id="glimit">${[0, 10, 15, 20, 30, 45, 60].map(m => `<option value="${m}" ${S.settings.gameLimit === m ? 'selected' : ''}>${m ? m + ' minutes of games' : 'No separate game limit'}</option>`).join('')}</select></label>
    <label>Pip's teaching intros<br><select id="teachmode"><option value="first" ${S.settings.teach === 'first' ? 'selected' : ''}>First time only</option><option value="always" ${S.settings.teach === 'always' ? 'selected' : ''}>Every time</option><option value="off" ${S.settings.teach === 'off' ? 'selected' : ''}>Off (button on the level page)</option></select></label>
    <label>Practice & review suggestions<br><select id="review">${[['on:1,3,7', 'On: review after 1, 3, 7 days'], ['on:2,5,14', 'On: review after 2, 5, 14 days'], ['on:1,2,4', 'On: review after 1, 2, 4 days'], ['off', 'Off']].map(([v, n]) => `<option value="${v}" ${(S.settings.reviewOn ? 'on:' + S.settings.reviewDays.join(',') : 'off') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Read the answers<br><select id="readans"><option value="all" ${S.settings.readAnswers !== 'smart' ? 'selected' : ''}>On every question</option><option value="smart" ${S.settings.readAnswers === 'smart' ? 'selected' : ''}>Skip where hearing them gives the answer away</option></select></label>
    <label>💡 Hints<br><select id="hintsset"><option value="1" ${S.settings.hints ? 'selected' : ''}>Available</option><option value="0" ${!S.settings.hints ? 'selected' : ''}>Off (harder)</option></select></label>
    <label>Mini-games<br><select id="relaxed"><option value="0" ${!S.settings.relaxedGames ? 'selected' : ''}>Timed (best scores)</option><option value="1" ${S.settings.relaxedGames ? 'selected' : ''}>Relaxed, no timer (no best scores)</option></select></label>
    <div>Music, sounds, voice & calm mode<br><button class="btn small ghost" data-p="kidsettings">🎵 Open Settings</button></div>
  </div><div class="row" style="margin-top:14px"><button class="btn small" data-p="savesettings">Save settings</button></div></div>
  <div class="ppanel"><h3>Rewards</h3><div class="row"><span style="font-size:18px">Coins: <b>${S.coins}</b> · Tickets: <b>${S.tickets}</b></span><button class="btn small ghost" data-p="c+50">+50 🪙</button><button class="btn small ghost" data-p="c-50">−50 🪙</button><button class="btn small ghost" data-p="t+1">+1 🎟️</button><button class="btn small ghost" data-p="t-1">−1 🎟️</button><button class="btn small ghost" data-p="time0">Reset today's timer</button></div></div>
  <div class="ppanel"><h3>Report</h3><div class="row"><button class="btn small" data-p="report">📄 Printable progress report</button><button class="btn small ghost" data-p="csv">⬇️ Download report (CSV)</button></div></div>
  <div class="ppanel"><h3>Recent lessons</h3><div class="hist">${hist}</div></div>
  <div class="ppanel"><h3>Backup & move progress</h3><p style="font-size:15px;margin-top:0">Progress is saved on this device only. Keep a backup file somewhere safe (Files, email, cloud drive). Backups never include the PIN.</p>
  <div class="row"><button class="btn small" data-p="download">⬇️ Download backup file</button><button class="btn small ghost" data-p="backup">📋 Copy backup code</button></div>
  <div class="row" style="margin-top:12px"><label class="btn small ghost" style="display:inline-flex;align-items:center;cursor:pointer">📂 Choose backup file<input type="file" id="bkfile" accept=".json,.txt,application/json,text/plain" style="display:none"></label><button class="btn small ghost" data-p="restore">♻️ Restore from pasted code</button>${rc ? `<button class="btn small rose" data-p="undoimport">↩️ Undo last ${rc.reason === 'reset' ? 'reset' : 'import'} (${new Date(rc.at).toLocaleDateString()})</button>` : ''}</div>
  <textarea id="bk" rows="3" style="width:100%;margin-top:10px;font-size:13px;border-radius:12px;border:2px solid #ead9bd;padding:8px;-webkit-user-select:text;user-select:text" placeholder="Backup code appears here, or paste one to restore"></textarea>
  ${qk.length ? `<p style="font-size:14px;color:#7a2318">⚠️ ${qk.length} unreadable save cop${qk.length === 1 ? 'y was' : 'ies were'} kept on this device. <button class="btn small ghost" data-p="dlcorrupt">Download for support</button></p>` : ''}</div>
  <div class="ppanel"><h3>Security & reset</h3><div class="row"><button class="btn small ghost" data-p="pin">Change PIN</button><button class="btn small rose" data-p="reset">Reset ALL progress</button></div>
  <p style="font-size:14px;color:var(--ink2)">The PIN is a simple grown-up gate on this device, not strong security. Version ${APP_VERSION} (${BUILD_ID})${swWaiting ? ' · update ready' : ''}.</p></div>`;
};
function previewImport(text) {
  const r = parseBackup(text);
  if (!r.ok) { SFX.bad(); modal(`<div class="bigemoji">⚠️</div><h3>That backup can't be used</h3><p style="font-size:16px">${r.errors.map(esc).join('<br>')}</p><p style="font-size:14px">Nothing was changed.</p><button class="btn" data-m="ok">OK</button>`); return; }
  const a = backupSummary(r.state), b = backupSummary(S);
  const levels = x => x.levels.map(([k, n]) => `${SUBJ[k].emoji}${n}`).join(' ');
  importPending = r.state;
  modal(`<h3>Replace progress on this device?</h3><table class="ptable" style="font-size:15px"><tr><th></th><th>Backup</th><th>This device now</th></tr>
    <tr><td>Name</td><td>${esc(a.name)}</td><td>${esc(b.name)}</td></tr><tr><td>Coins · Tickets</td><td>${a.coins} · ${a.tickets}</td><td>${b.coins} · ${b.tickets}</td></tr>
    <tr><td>Lessons</td><td>${a.lessons}</td><td>${b.lessons}</td></tr><tr><td>Levels</td><td>${levels(a)}</td><td>${levels(b)}</td></tr>
    <tr><td>Stickers · Games · Art</td><td>${a.stickers} · ${a.games} · ${a.gallery}</td><td>${b.stickers} · ${b.games} · ${b.gallery}</td></tr></table>
    <p style="font-size:14px">${r.meta.exported ? `Backup made ${esc(new Date(r.meta.exported).toLocaleString())}. ` : 'Older-style backup code. '}This device's PIN is kept. You can undo this afterwards.</p>
    <div class="row center"><button class="btn ghost" data-m="no">Cancel</button><button class="btn" data-m="yes">Replace progress</button></div>`, k => {
    if (k !== 'yes' || !importPending) { importPending = null; return; }
    if (!keepRecoveryCopy('import')) { toast('Not enough space to keep an undo copy. Import cancelled.', 3500); importPending = null; return; }
    S = applyImport(S, importPending); importPending = null;
    if (save()) toast('Progress restored ✓'); go('parent');
  });
}
HANDLERS.parent = t => {
  if (t.dataset.skillok) { const k = S.skills[t.dataset.skillok]; if (k) { const days = S.settings.reviewDays; k.stage = Math.min(k.stage + 1, days.length); k.due = Date.now() + (k.stage < days.length ? days[k.stage] : days[days.length - 1] * 3) * DAY_MS; save(); render(); } return; }
  const p = t.dataset.p; if (!p) return;
  if (p === 'savesettings') {
    const n = document.getElementById('cname').value.trim(); if (n) S.name = n.slice(0, 16);
    S.settings.limit = +document.getElementById('limit').value; S.settings.rate = +document.getElementById('rate').value;
    S.settings.gameLimit = +document.getElementById('glimit').value; S.settings.teach = document.getElementById('teachmode').value;
    const rv = document.getElementById('review').value; S.settings.reviewOn = rv !== 'off'; if (rv !== 'off') S.settings.reviewDays = rv.slice(3).split(',').map(Number);
    S.settings.relaxedGames = document.getElementById('relaxed').value === '1';
    S.settings.readAnswers = document.getElementById('readans').value; S.settings.hints = document.getElementById('hintsset').value === '1';
    save(); toast('Saved ✓'); return render();
  }
  if (p === 'asgset') { S.assignment = { subj: document.getElementById('asgsubj').value, lvl: +document.getElementById('asglvl').value, set: Date.now(), doneDay: null }; save(); toast('Focus set ✓'); return render(); }
  if (p === 'asgclear') { S.assignment = null; save(); return render(); }
  if (p === 'report') return go('report');
  if (p === 'csv') { downloadText(`lanternwood-report-${today()}.csv`, reportCSV(S), 'text/csv'); return; }
  if (p === 'kidsettings') { parentAuth = false; return go('settings'); }
  if (p === 'testvoice') { S.settings.rate = +document.getElementById('rate').value; return speak(`Hi ${S.name}! Which word rhymes with cat?`); }
  if (p === 'c+50') addCoins(50); if (p === 'c-50') S.coins = Math.max(0, S.coins - 50);
  if (p === 't+1') S.tickets++; if (p === 't-1') S.tickets = Math.max(0, S.tickets - 1);
  if (p === 'time0') S.time = { day: today(), sec: 0 };
  if (p === 'pin') return go('pin', { mode: 'change' });
  if (p === 'download') { const d = new Date(); downloadText(`lanternwood-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, JSON.stringify(exportBackup(S, APP_VERSION), null, 1)); toast('Backup file saved ✓'); return; }
  if (p === 'backup') { const code = backupCode(S, APP_VERSION); const ta = document.getElementById('bk'); ta.value = code; ta.select(); try { navigator.clipboard.writeText(code).then(() => toast('Backup code copied ✓'), () => toast('Select the code and copy it')); } catch (e) { toast('Select the code and copy it'); } return; }
  if (p === 'restore') return previewImport(document.getElementById('bk').value);
  if (p === 'dlcorrupt') { const out = {}; quarantinedKeys().forEach(k => { try { out[k] = localStorage.getItem(k); } catch (e) { } }); downloadText('lanternwood-unreadable-saves.json', JSON.stringify(out)); return; }
  if (p === 'undoimport') { const rc = recoveryCopy(); if (!rc) return; modal(`<h3>Undo the last ${rc.reason === 'reset' ? 'reset' : 'import'}?</h3><p>Progress goes back to how it was on ${esc(new Date(rc.at).toLocaleString())}.</p><div class="row center"><button class="btn ghost" data-m="no">Cancel</button><button class="btn" data-m="yes">Undo</button></div>`, k => { if (k !== 'yes') return; let back; try { back = normalize(migrate(rc.state)).state; } catch (e) { toast('The undo copy could not be read.'); return; } back.settings.pin = S.settings.pin; S = back; if (save()) { try { localStorage.removeItem(KEYS.preImport); } catch (e) { } toast('Undone ✓'); } go('parent'); }); return; }
  if (p === 'reset') { modal('<h3>Reset everything?</h3><p>This erases all levels, coins, prizes and history on this device. One undo copy is kept until the next import or reset.</p><div class="row center"><button class="btn ghost" data-m="no">Cancel</button><button class="btn rose" data-m="yes">Erase everything</button></div>', k => { if (k !== 'yes') return; keepRecoveryCopy('reset'); const pin = S.settings.pin; S = freshState(); S.settings.pin = pin; Store.clearLesson(); save(); toast('Progress reset'); go('parent'); }); return; }
  save(); render();
};
document.addEventListener('change', e => {
  if (cur.screen !== 'parent' || !parentAuth) return;
  if (e.target.matches('[data-unlock]')) { S.prog[e.target.dataset.unlock].unlocked = Math.max(1, Math.min(10, +e.target.value)); save(); toast('Level access updated'); }
  if (e.target.id === 'bkfile' && e.target.files && e.target.files[0]) {
    const f = e.target.files[0]; e.target.value = '';
    if (f.size > BACKUP_MAX_BYTES) { toast('That file is too large to be a Lanternwood backup.'); return; }
    f.text().then(previewImport, () => toast('That file could not be read.'));
  }
});

// ---------- GROWN-UPS: PRINTABLE REPORT ----------
SCREENS.report = () => {
  const wk = weekSummary(S), now = Date.now();
  const skills = Object.entries(S.skills).map(([id, k]) => ({ k, info: skillInfo(id), st: skillStatus(k, now) })).filter(x => x.info);
  return `<div class="report"><div class="row noprint" style="justify-content:space-between"><button class="btn ghost" data-go="parent">⬅️ Back</button><button class="btn" data-p="print">🖨️ Print or save as PDF</button></div>
  <h1>${esc(S.name)}'s learning report</h1><p>${new Date().toLocaleDateString()} · Lanternwood ${APP_VERSION}</p>
  <h2>Past 7 days</h2><p>Learning ${wk.learnMin} min · Games ${wk.playMin} min · Other ${wk.otherMin} min · Lessons ${wk.lessons} · Right first try ${pct(wk.first, wk.q)} · Hints ${wk.hinted}</p>
  <table class="ptable"><tr><th>Day</th><th>Learning</th><th>Games</th><th>Lessons</th><th>Right first try</th></tr>${wk.days.map(d => `<tr><td>${d.date.toLocaleDateString()}</td><td>${Math.round(d.learn / 60)} min</td><td>${Math.round(d.play / 60)} min</td><td>${d.lessons}</td><td>${pct(d.first, d.q)}</td></tr>`).join('')}</table>
  <h2>Progress</h2><p>Lanterns lit ${lanternsLit(S)} of 60 · All-time lessons ${S.stats.lessons} · All-time accuracy ${pct(S.stats.correct, S.stats.questions)}</p>
  <table class="ptable"><tr><th>Subject</th><th>Unlocked</th><th>Lessons</th><th>Accuracy</th></tr>${SUBJECTS.map(s => { const b = S.stats.bySubj[s.key]; return `<tr><td>${s.name}</td><td>Level ${S.prog[s.key].unlocked}</td><td>${b.lessons}</td><td>${pct(b.correct, b.questions)}</td></tr>`; }).join('')}</table>
  <h2>Skills</h2>${skills.length ? `<table class="ptable"><tr><th>Skill</th><th>Status</th><th>Answered</th><th>Right first try</th><th>Hints</th></tr>${skills.map(x => `<tr><td>${esc(x.info.name)}</td><td>${x.st}</td><td>${x.k.n}</td><td>${pct(x.k.ok, x.k.n)}</td><td>${x.k.hinted}</td></tr>`).join('')}</table>` : '<p>No skill data yet.</p>'}
  <p style="font-size:12px">Time and first-try tracking since ${new Date(S.trackingSince).toLocaleDateString()}. Everything in this report is stored only on this device.</p></div>`;
};
HANDLERS.report = t => { if (t.dataset.p === 'print') { try { window.print(); } catch (e) { toast('Printing is not available here. Use the CSV download instead.'); } } };
