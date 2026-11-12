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
  if (S.tickets < 1) { SFX.bad(); modal(`<div class="bigemoji">🎟️</div><h3>You need a ticket!</h3><p style="font-size:20px">Finish a lesson to earn a game ticket.</p><button class="btn" data-m="ok" >OK</button>`); return; }
  S.tickets--; save(); go('play', { id });
};

// ---------- PET ----------
SCREENS.pet = () => {
  tickPet();
  const p = S.pet;
  const foods = PET_FOOD.filter(f => S.inv.food[f.id]).map(f => `<button class="card treat" data-feed="${f.id}" style="min-height:96px"><span class="te">${f.e}</span>${f.name}<small>× ${S.inv.food[f.id]}</small></button>`).join('') || `<div class="card" style="grid-column:1/-1">No snacks yet. Buy some in the Prize Shop! 🍓</div>`;
  const slots = ['head', 'face', 'neck', 'friend'];
  const wear = S.owned.acc.length ? slots.map(sl => { const own = PET_ACC.filter(a => a.slot === sl && S.owned.acc.includes(a.id)); if (!own.length) return ''; return own.map(a => `<button class="card treat" data-wear="${a.id}" style="min-height:96px;${p.wear[sl] === a.id ? 'outline:4px solid var(--amber)' : ''}"><span class="te">${a.e}</span>${a.name}<small>${p.wear[sl] === a.id ? 'Wearing ✓' : 'Tap to wear'}</small></button>`).join(''); }).join('') : `<div class="card" style="grid-column:1/-1">Buy hats, glasses and buddies in the Prize Shop! 🎀</div>`;
  const colors = S.owned.colors.length > 1 ? `<div class="sectionh">🎨 Fur color</div><div class="row">${S.owned.colors.map(id => { const c = PET_COLORS.find(x => x.id === id); return `<button data-color="${id}" style="width:56px;height:56px;border-radius:50%;background:${c.c};border:4px solid ${p.color === id ? 'var(--amber)' : '#fff'}"></button>`; }).join('')}</div>` : '';
  return topbar(`🐾 ${esc(p.name)}<small>Feed and dress up your forest friend</small>`) + `<div class="petstage" id="stage"><span class="hearts">${'❤️'.repeat(p.hearts)}${'🤍'.repeat(5 - p.hearts)}</span><button class="petname" data-act="rename">✏️ ${esc(p.name)}</button><div class="bob" id="petsvg">${petSVG(p)}</div></div>
  <div class="sectionh">🍽️ Snacks</div><div class="grid treats">${foods}</div>
  <div class="sectionh">👒 Wardrobe</div><div class="grid treats">${wear}</div>${colors}`;
};
HANDLERS.pet = t => {
  const p = S.pet;
  if (t.dataset.feed) { const id = t.dataset.feed; if (!S.inv.food[id]) return; if (p.hearts >= 5) { toast(`${esc(p.name)} is full and happy! 💕`); return; } S.inv.food[id]--; if (!S.inv.food[id]) delete S.inv.food[id]; p.hearts = Math.min(5, p.hearts + (id === 'cupcake' ? 2 : 1)); p.lastTick = Date.now(); p.fedCount = (p.fedCount || 0) + 1; SFX.good(); save(); checkTrophies(); render(); const s = $('#petsvg'); s.classList.remove('bob'); s.classList.add('happyjump'); return; }
  if (t.dataset.wear) { const a = PET_ACC.find(x => x.id === t.dataset.wear); p.wear[a.slot] = p.wear[a.slot] === a.id ? null : a.id; SFX.tap(); save(); return render(); }
  if (t.dataset.color) { p.color = t.dataset.color; SFX.tap(); save(); return render(); }
  if (t.dataset.act === 'rename') { modal(`<h3>Name your pet</h3><input type="text" id="pn" maxlength="14" value="${esc(p.name)}" style="width:100%;font-size:24px;text-align:center"><div class="row center" style="margin-top:14px"><button class="btn" data-m="ok">Save</button></div>`, k => { const v = document.getElementById('pn').value.trim(); if (v) { p.name = v; save(); render(); } }); setTimeout(() => document.getElementById('pn')?.focus(), 50); }
  if (t.closest('#stage') && !t.dataset.act) { }
};
AFTER.pet = () => { $('#stage').addEventListener('click', e => { if (e.target.closest('button')) return; const s = $('#petsvg'); s.classList.remove('happyjump'); void s.offsetWidth; s.classList.add('happyjump'); SFX.pop(); }); };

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
let pinBuf = '', pinFirst = null;
SCREENS.pin = () => {
  const setting = !S.settings.pin;
  const label = setting ? (pinFirst ? 'Type the new PIN again' : 'Grown-ups: create a 4-digit PIN') : 'Grown-ups: enter your PIN';
  return topbar('⚙️ Grown-ups', 'home') + `<div class="ppanel" style="max-width:420px;margin:20px auto;text-align:center"><h3>${label}</h3><div class="pin">${[0, 1, 2, 3].map(k => `<i class="${k < pinBuf.length ? 'f' : ''}"></i>`).join('')}</div>
  <div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-pd="${d}">${d}</button>`).join('')}<button data-pd="del">⌫</button><button data-pd="0">0</button><button data-go="home">✖</button></div></div>`;
};
AFTER.pin = () => { };
HANDLERS.pin = t => {
  const d = t.dataset.pd; if (d === undefined) return;
  if (d === 'del') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 4) pinBuf += d;
  if (pinBuf.length === 4) {
    const v = pinBuf; pinBuf = '';
    if (!S.settings.pin) {
      if (!pinFirst) { pinFirst = v; return render(); }
      if (pinFirst === v) { S.settings.pin = v; pinFirst = null; save(); toast('PIN saved'); return go('parent'); }
      pinFirst = null; toast('PINs did not match. Try again.'); return render();
    }
    if (v === S.settings.pin) return go('parent');
    SFX.bad(); toast('Wrong PIN'); return render();
  }
  render();
};

// ---------- GROWN-UPS: DASHBOARD ----------
SCREENS.parent = () => {
  const h = S.history; const td = today();
  const todayL = h.filter(x => { const d = new Date(x.t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() === td; });
  const acc = h.length ? Math.round(100 * h.reduce((s, x) => s + x.score, 0) / (h.length * QCOUNT)) : 0;
  const rows = SUBJECTS.map(s => { const pr = S.prog[s.key]; const hs = h.filter(x => x.subj === s.key); const a = hs.length ? Math.round(100 * hs.reduce((q, x) => q + x.score, 0) / (hs.length * QCOUNT)) : '–'; const bests = Array.from({ length: 10 }, (_, i) => pr.best[i + 1] === undefined ? '·' : pr.best[i + 1]).join(' '); return `<tr><td>${s.emoji} ${s.name}</td><td><select data-unlock="${s.key}">${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}" ${pr.unlocked === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></td><td>${hs.length}</td><td>${a}${a === '–' ? '' : '%'}</td><td style="font-family:monospace;font-size:13px">${bests}</td></tr>`; }).join('');
  const hist = h.slice(0, 60).map(x => { const d = new Date(x.t); return `<div>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} — ${SUBJ[x.subj].emoji} ${SUBJ[x.subj].name} L${x.lvl}: <b>${x.score}/10</b> ${x.score >= PASS ? '✅' : ''} (+${x.coins}🪙)</div>`; }).join('') || '<div>No lessons yet.</div>';
  const mins = Math.floor((S.time.day === td ? S.time.sec : 0) / 60);
  return topbar('⚙️ Grown-ups<small>Progress & settings</small>', 'home') + `
  <div class="ppanel"><h3>Today</h3><div class="row" style="font-size:18px;gap:24px"><span>📚 Lessons today: <b>${todayL.length}</b></span><span>⏱️ Minutes today: <b>${mins}</b></span><span>✅ All-time lessons: <b>${h.length}</b></span><span>🎯 Overall accuracy: <b>${acc}%</b></span><span>🪙 Coins earned: <b>${S.totalCoins}</b></span></div></div>
  <div class="ppanel"><h3>Subjects</h3><table class="ptable"><tr><th>Subject</th><th>Unlocked up to</th><th>Lessons</th><th>Accuracy</th><th>Best score, levels 1–10</th></tr>${rows}</table><p style="font-size:14px;color:var(--ink2)">Change "Unlocked up to" to skip ahead or move her back. A level unlocks automatically after 8/10 on the level before it.</p></div>
  <div class="ppanel"><h3>Settings</h3><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));font-size:17px">
    <label>Child's name<br><input type="text" id="cname" value="${esc(S.name)}" maxlength="16"></label>
    <label>Daily time limit<br><select id="limit">${[0, 15, 20, 30, 45, 60, 90].map(m => `<option value="${m}" ${S.settings.limit === m ? 'selected' : ''}>${m ? m + ' minutes' : 'No limit'}</option>`).join('')}</select></label>
    <label>Read-aloud speed<br><select id="rate">${[[0.75, 'Slow'], [0.9, 'Normal'], [1.05, 'Quick']].map(([v, n]) => `<option value="${v}" ${S.settings.rate == v ? 'selected' : ''}>${n}</option>`).join('')}</select> <button class="btn small ghost" data-p="testvoice">🔊 Test</button></label>
    <div>Music, sounds & voice<br><button class="btn small ghost" data-go="settings">🎵 Open Settings</button></div>
  </div><div class="row" style="margin-top:14px"><button class="btn small" data-p="savesettings">Save settings</button></div></div>
  <div class="ppanel"><h3>Rewards</h3><div class="row"><span style="font-size:18px">Coins: <b>${S.coins}</b> · Tickets: <b>${S.tickets}</b></span><button class="btn small ghost" data-p="c+50">+50 🪙</button><button class="btn small ghost" data-p="c-50">−50 🪙</button><button class="btn small ghost" data-p="t+1">+1 🎟️</button><button class="btn small ghost" data-p="t-1">−1 🎟️</button><button class="btn small ghost" data-p="time0">Reset today's timer</button></div></div>
  <div class="ppanel"><h3>Recent lessons</h3><div class="hist">${hist}</div></div>
  <div class="ppanel"><h3>Security & reset</h3><div class="row"><button class="btn small ghost" data-p="pin">Change PIN</button><button class="btn small rose" data-p="reset">Reset ALL progress</button></div>
  <p style="font-size:14px;color:var(--ink2)">${cloud ? 'Progress saves on this device and to your Claude account.' : 'Progress saves on this device only. Use a backup code below to keep a copy or move it to another device.'}</p></div>
  <div class="ppanel"><h3>Backup & move progress</h3><p style="font-size:15px;margin-top:0">Copy the backup code and keep it somewhere safe (Notes, email). On a new device, paste it here and tap Restore.</p>
  <div class="row"><button class="btn small" data-p="backup">📋 Copy backup code</button><button class="btn small ghost" data-p="restore">♻️ Restore from code</button></div>
  <textarea id="bk" rows="3" style="width:100%;margin-top:10px;font-size:13px;border-radius:12px;border:2px solid #ead9bd;padding:8px;-webkit-user-select:text;user-select:text" placeholder="Backup code appears here, or paste one to restore"></textarea></div>`;
};
HANDLERS.parent = t => {
  const p = t.dataset.p; if (!p) return;
  if (p === 'savesettings') { const n = document.getElementById('cname').value.trim(); if (n) S.name = n; S.settings.limit = +document.getElementById('limit').value; S.settings.rate = +document.getElementById('rate').value; document.querySelectorAll('[data-unlock]').forEach(sel => { S.prog[sel.dataset.unlock].unlocked = +sel.value; }); save(); toast('Saved ✓'); return render(); }
  if (p === 'testvoice') { S.settings.rate = +document.getElementById('rate').value; return speak(`Hi ${S.name}! Which word rhymes with cat?`); }
  if (p === 'c+50') { S.coins += 50; } if (p === 'c-50') { S.coins = Math.max(0, S.coins - 50); }
  if (p === 't+1') S.tickets++; if (p === 't-1') S.tickets = Math.max(0, S.tickets - 1);
  if (p === 'time0') S.time = { day: today(), sec: 0 };
  if (p === 'backup') { const code = 'LW1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); const ta = document.getElementById('bk'); ta.value = code; ta.select(); try { navigator.clipboard.writeText(code).then(() => toast('Backup code copied ✓'), () => toast('Select the code and copy it')); } catch (e) { toast('Select the code and copy it'); } return; }
  if (p === 'restore') { const raw = document.getElementById('bk').value.trim(); let data; try { data = JSON.parse(decodeURIComponent(escape(atob(raw.replace(/^LW1:/, ''))))); if (!data || !data.prog) throw 0; } catch (e) { toast('That code didn\'t work. Check it was copied fully.'); return; }
    modal('<h3>Replace progress on this device?</h3><p>Everything here will be replaced with the backup.</p><div class="row center"><button class="btn ghost" data-m="no">Cancel</button><button class="btn" data-m="yes">Restore</button></div>', k => { if (k === 'yes') { S = migrate(data); save(); toast('Progress restored ✓'); go('parent'); } }); return; }
  if (p === 'pin') { S.settings.pin = null; pinBuf = ''; pinFirst = null; save(); return go('pin'); }
  if (p === 'reset') { modal('<h3>Reset everything?</h3><p>This erases all levels, coins, prizes and history. It cannot be undone.</p><div class="row center"><button class="btn ghost" data-m="no">Cancel</button><button class="btn rose" data-m="yes">Erase everything</button></div>', k => { if (k === 'yes') { const pin = S.settings.pin; S = freshState(); S.settings.pin = pin; save(); toast('Progress reset'); go('home'); } }); return; }
  save(); render();
};
document.addEventListener('change', e => { if (cur.screen === 'parent' && e.target.matches('[data-unlock]')) { S.prog[e.target.dataset.unlock].unlocked = +e.target.value; save(); toast('Level access updated'); } });
