// ---------- HOME-01: decorating every room and tapping furniture (screens; rules in rooms.js) ----------
// Decorating is the 'decorate' view for room M.deco. Tap a piece in the list and then a ＋ spot (or tap a spot first
// and choose). Walls, floors and themes are free. Outside decorating, every placed piece and each room's built-in
// furniture (bed, cupboard, bathtub, toy box) does something when tapped.
// Rough wall/floor tints for photos (the room picture is drawn first, then these, half see-through).
const PHOTO_TINT = { sunny: 'rgba(255,214,90,.3)', mint: 'rgba(120,220,170,.3)', lilac: 'rgba(190,150,240,.3)', sky: 'rgba(120,190,255,.3)', stripes: 'rgba(255,150,190,.3)', dots: 'rgba(130,170,255,.25)', stars: 'rgba(60,60,140,.35)', wood: 'rgba(170,110,60,.35)', checks: 'rgba(240,120,150,.25)', rug: 'rgba(230,140,120,.3)', tiles: 'rgba(110,180,230,.3)', grassy: 'rgba(110,190,90,.35)' };
const decoRoomNow = () => decoRoom(M.deco) ? M.deco : 'bedroom';
const roomLabel = r => (MOCHI_ROOMS.find(x => x[0] === r) || [r, '🏠', r])[2];
const furnName = id => (MOCHI_FURNITURE.find(f => f.id === id) || { name: id }).name;
// The furniture, looks and built-ins drawn into a room scene.
function roomDecor(p, room) {
  if (!decoRoom(room)) return '';
  const deco = M.view === 'decorate', m = roomSpots(S, room), pick = deco && M.decoPick;
  const spots = ROOM_SPOTS[room].map(sl => {
    const f = m[sl.id] && MOCHI_FURNITURE.find(x => x.id === m[sl.id]), style = `left:${sl.x}%;top:${sl.y}%;font-size:${sl.size}cqw`;
    if (deco) return `<button class="rslot ${f ? 'full' : 'empty'} ${pick ? 'target' : ''}" data-rslot="${sl.id}" aria-label="${esc(sl.name)}: ${f ? esc(f.name) : 'empty'}${pick ? `. Tap to put the ${esc(furnName(pick))} here` : ''}" style="${style}">${f ? f.e : '＋'}</button>`;
    if (!f) return '';
    const lit = (f.id === 'lamp' || f.id === 'mushlamp') && !(M.dark && M.dark[room]) ? ' lit' : '';
    return `<button class="rslot full furn${lit}" data-furn="${f.id}" aria-label="${esc(f.name)}: tap to use" style="${style}">${f.e}</button>`;
  }).join('');
  const fx = ROOM_FIXTURES[room], fix = fx && !deco ? `<button class="rfix" data-fixture="${room}" style="left:${fx.x}%;top:${fx.y}%;width:${fx.w}%;height:${fx.h}%" aria-label="${fx.name}: tap to use"></button>` : '';
  const look = lookRoom(room) ? roomLook(S, room) : null;
  const layers = look && (look.wall !== 'plain' || look.floor !== 'plain') ? `<div class="rlook wall-${look.wall}" aria-hidden="true"></div><div class="rlook floor-${look.floor}" aria-hidden="true"></div>` : '';
  const dark = M.dark && M.dark[room] ? '<div class="rdark" aria-hidden="true"></div>' : '';
  return layers + fix + spots + dark;
}
function decoPanel() {
  const room = decoRoomNow(), tab = M.decoTab || 'furniture', own = MOCHI_FURNITURE.filter(f => S.owned.furniture.includes(f.id));
  const tabs = [['furniture', '🪑 Furniture'], ...(lookRoom(room) ? [['look', '🎨 Walls & floor'], ['theme', '✨ Themes']] : []), ['saved', '💾 Saved']];
  let body = '';
  if (tab === 'furniture') {
    body = own.length ? `<p class="caremsg">${M.decoPick ? `Now tap a ＋ spot for the ${esc(furnName(M.decoPick))}.` : 'Tap a piece, then a spot. Or tap a spot to choose.'}</p><div class="grid treats decolist">${own.map(f => { const w = furnitureWhere(S, f.id), on = M.decoPick === f.id;
      return `<button class="card treat ${on ? 'sel' : ''}" data-decopick="${f.id}" aria-pressed="${on}"><span class="te">${f.e}</span>${esc(f.name)}<small>${w ? (w.room === room ? '✔ Here' : `In the ${esc(roomLabel(w.room))}`) : '📦 Put away'}</small></button>`; }).join('')}</div>
      ${M.decoPick && furnitureWhere(S, M.decoPick) ? `<div class="row center"><button class="btn ghost" data-decoaway="${M.decoPick}">📦 Put the ${esc(furnName(M.decoPick))} away</button></div>` : ''}`
      : `<p class="caremsg">No furniture yet. Buy some in the 🛍️ Boutique!</p><div class="row center"><button class="btn" data-mview="boutique">🛍️ Boutique</button></div>`;
  } else if (tab === 'look') {
    const lk = roomLook(S, room), sw = (list, k) => list.map(([id, n, e]) => `<button class="card treat swatch-card ${k}-${id} ${lk[k] === id ? 'sel' : ''}" data-look="${k}:${id}" aria-pressed="${lk[k] === id}"><span class="sw" aria-hidden="true">${e}</span>${esc(n)}</button>`).join('');
    body = `<p class="caremsg">Walls</p><div class="grid treats looklist">${sw(ROOM_WALLS, 'wall')}</div><p class="caremsg">Floor</p><div class="grid treats looklist">${sw(ROOM_FLOORS, 'floor')}</div>`;
  } else if (tab === 'theme') {
    const lk = roomLook(S, room);
    body = `<p class="caremsg">Pick a theme. Your furniture stays where it is.</p><div class="grid treats looklist">${ROOM_THEMES.map(([id, n, e, w, f]) => `<button class="card treat swatch-card wall-${w} ${lk.wall === w && lk.floor === f ? 'sel' : ''}" data-theme="${id}"><span class="te">${e}</span>${esc(n)}</button>`).join('')}</div>`;
  } else {
    const list = roomPresets(S, room);
    body = `<p class="caremsg">Save this ${esc(roomLabel(room).toLowerCase())} to make it again later (up to ${ROOM_PRESET_MAX}).</p>
      <div class="presets">${list.map((pr, i) => `<div class="preset"><b>💾 ${esc(pr.name)}</b><small>${Object.values(pr.slots).map(id => (MOCHI_FURNITURE.find(f => f.id === id) || {}).e || '').join(' ') || 'empty'}</small>
        <span class="row"><button class="btn small" data-preset="load:${i}">Use</button><button class="btn ghost small" data-preset="rename:${i}">✏️ Rename</button><button class="btn ghost small" data-preset="del:${i}" aria-label="Delete ${esc(pr.name)}">🗑️</button></span></div>`).join('') || '<p class="center">Nothing saved yet.</p>'}</div>
      <div class="row center"><button class="btn" data-preset="save" ${list.length >= ROOM_PRESET_MAX ? 'disabled' : ''}>💾 Save this room</button></div>${list.length >= ROOM_PRESET_MAX ? '<p class="center small">All 3 places are used. Delete one to save a new one.</p>' : ''}`;
  }
  return `<div class="carebox decobox"><div class="acthead"><h3 class="acttitle">🪑 Decorate the ${esc(roomLabel(room))}</h3></div><div class="tabs dtabs" role="tablist">${tabs.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-decotab="${k}">${n}</button>`).join('')}</div><div class="mscroll">${body}</div>
    <div class="row center"><button class="btn" data-mview="${room}">✔ Done</button></div></div>`;
}
function decoStart(room) { if (!decoRoom(room)) return; M.deco = room; M.decoPick = null; M.decoTab = 'furniture'; mochiGo('decorate'); }
// Decorating input. Returns true when handled.
function decoHandle(t) {
  const d = t.dataset, room = decoRoomNow();
  if (d.deco) { SFX.tap(); decoStart(d.deco); return true; }
  if (M.view !== 'decorate') return false;
  if (d.decotab) { M.decoTab = d.decotab; M.decoPick = null; SFX.tap(); render(); return true; }
  if (d.decopick) { M.decoPick = M.decoPick === d.decopick ? null : d.decopick; SFX.tap(); render(); return true; }
  if (d.decoaway) { const w = furnitureWhere(S, d.decoaway); if (w) { placeItem(S, w.room, w.spot, null); save(); } M.decoPick = null; SFX.tap(); render(); return true; }
  if (d.look) { const [k, v] = d.look.split(':'); if (setRoomLook(S, room, { [k]: v })) { save(); SFX.pop(); render(); } return true; }
  if (d.theme) { if (applyTheme(S, room, d.theme)) { save(); SFX.good(); render(); } return true; }
  if (d.preset) {
    const [a, i] = d.preset.split(':'), list = roomPresets(S, room);
    if (a === 'save') { if (saveRoomPreset(S, room, `${roomLabel(room)} ${list.length + 1}`)) { save(); SFX.good(); toast('💾 Saved!'); render(); } return true; }
    if (a === 'load') { if (loadRoomPreset(S, room, +i)) { save(); SFX.good(); toast(`💾 ${esc(list[+i].name)}`); render(); } return true; }
    if (a === 'del') { const pr = list[+i]; if (!pr) return true; modal(`<h3>Delete “${esc(pr.name)}”?</h3><p>Your furniture stays yours; only this saved room goes.</p><div class="row center"><button class="btn ghost" data-m="no">Keep it</button><button class="btn" data-m="yes">Delete</button></div>`, k => { if (k === 'yes' && deleteRoomPreset(S, room, +i)) { save(); render(); } }); return true; }
    if (a === 'rename') { const pr = list[+i]; if (!pr) return true;
      modal(`<h3>✏️ Rename</h3><input class="nameinput" id="presetname" maxlength="24" value="${esc(pr.name)}" aria-label="Name for this saved room"><div class="row center"><button class="btn ghost" data-m="no">Cancel</button><button class="btn" data-m="ok">OK</button></div>`, k => { if (k !== 'ok') return; const el = $('#presetname'); if (el && renameRoomPreset(S, room, +i, el.value)) { save(); render(); } });
      return true; }
  }
  if (d.rslot) {
    const sl = d.rslot, m = roomSpots(S, room);
    if (M.decoPick) { placeItem(S, room, sl, M.decoPick); M.decoPick = null; save(); SFX.pop(); render(); return true; }
    const own = MOCHI_FURNITURE.filter(f => S.owned.furniture.includes(f.id)), spot = ROOM_SPOTS[room].find(s => s.id === sl);
    modal(`<h3>🪑 ${esc(spot.name)}</h3><div class="grid treats">${own.map(f => { const w = furnitureWhere(S, f.id); return `<button class="card treat ${m[sl] === f.id ? 'sel' : ''}" data-m="${f.id}"><span class="te">${f.e}</span>${esc(f.name)}${w && !(w.room === room && w.spot === sl) ? `<small>${w.room === room ? 'move here' : `from the ${esc(roomLabel(w.room))}`}</small>` : ''}</button>`; }).join('') || '<p>No furniture yet.</p>'}</div><div class="row center">${m[sl] ? '<button class="btn ghost" data-m="__away">📦 Put away</button>' : ''}<button class="btn ghost" data-m="__x">Close</button></div>`, k => {
      if (!k || k === '__x') return; placeItem(S, room, sl, k === '__away' ? null : k); save(); SFX.tap(); render();
    });
    return true;
  }
  return false;
}
// Tapping furniture or a room's built-in outside decorating. Never during an activity.
const BOOK_LINES = ['Once upon a time, a little sprout found a glowing lantern…', 'This one is about a brave bunny who learned to swim!', 'My favorite page has a rainbow on it!'];
function furnitureHandle(t) {
  const d = t.dataset; if (!d.furn && !d.fixture) return false;
  const room = isRoom(M.view) ? M.view : null; if (!room || M.busy || (M.act && M.act.kind !== 'feed')) return true;
  const what = d.fixture ? ROOM_FIXTURES[d.fixture].act : FURNITURE_TAP[d.furn];
  if (what === 'light') { M.dark = M.dark || {}; M.dark[room] = !M.dark[room]; tone(M.dark[room] ? 300 : 700, .08, 'triangle'); M.say = null; render(); mochiSay(M.dark[room] ? 'Ooh, cozy and dim!' : 'Lights on! I can see you!'); return true; }
  if (what === 'nap') { if (M.sleeping) { M.sleeping = false; render(); return true; } return finishCare('rest'), true; }
  if (what === 'cuddle') return finishCare('cuddle'), true;
  if (what === 'cupboard') { SFX.tap(); mochiSay('The cupboard is full of yummy things! Let\'s cook!'); cookStart(); return true; }
  if (what === 'tub') { M.sleeping = false; M.result = null; M.act = startTargets('wash', '🫧'); render(); mochiSay('Bath time! Pop the bubbles!'); return true; }
  if (what === 'toybox') { M.sleeping = false; M.result = null; M.act = { kind: 'play', toy: null }; render(); mochiSay('Let\'s see what\'s in the toy box!'); return true; }
  const lines = { mirror: [`Look at me! ${S.pet.name} looks so ${R.pick(['sparkly', 'stylish', 'cute', 'magical'])}!`, 'Is that me? Hello, me!'], book: BOOK_LINES, splash: ['Splish, splash! The fountain tickles!', 'Look, a little rainbow in the water!'], water: ['Drink up, little plant!', 'Grow, grow, grow!'], peek: ['Peekaboo! Did you find me?', 'This is my secret hideout!'] }[what];
  const fx = { mirror: '✨', book: '📖', splash: '💧', water: '🌱', peek: '🙈' }[what];
  if (!lines) return true;
  M.react = what === 'peek' ? 'jump' : what === 'mirror' ? 'wiggle' : null; M.say = null; render(); mochiSay(R.pick(lines)); if (fx) burst(fx); SFX.pop();
  t = document.querySelector(`[data-furn="${d.furn}"]`); if (t) t.classList.add('used');
  const sid = M.sid; Timers.later(() => { if (M.sid === sid) { M.react = null; if (cur.screen === 'pet') render(); } }, 1400);
  return true;
}
