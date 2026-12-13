// ---------- SHOP-01: real pictures in the Wardrobe and Boutique (screens) ----------
// Cards show each item's own picture: the outfit illustrations (art/wear_<id>.webp), the vector clothes drawn on
// Mochi (MOCHI_WEAR_SVG, cropped to their slot), Mochi's prop drawings; an emoji only when an item has no picture.
// The Boutique keeps a try-on preview on screen: tapping a card shows it on Mochi; Buy asks to confirm.
const WEAR_THUMB_BOX = { head: [60, -20, 200, 150], face: [60, 90, 200, 130], neck: [60, 170, 200, 110], body: [40, 150, 240, 160], wings: [-10, 50, 340, 230], friend: [216, 30, 116, 116] };
function itemThumb(kind, it, cls = 'thumb') {
  if (kind === 'color') return `<span class="${cls}"><span class="swatch" style="background:${it.c};display:inline-block"></span></span>`;
  if (kind === 'acc' && wearArt(it, ART_FILES)) return `<span class="${cls}"><img src="art/wear_${it.id}.webp" alt="" decoding="async"></span>`;
  if (kind === 'acc' && MOCHI_WEAR_SVG[it.id]) { const [x, y, w, h] = WEAR_THUMB_BOX[it.slot] || [0, 0, 320, 320]; return `<span class="${cls}"><svg viewBox="${x} ${y} ${w} ${h}" aria-hidden="true">${MOCHI_WEAR_SVG[it.id]}</svg></span>`; }
  if (kind === 'acc' && it.slot === 'aura') return `<span class="${cls} emo aura">${AURA_PARTS[it.id] || it.e}${AURA_PARTS[it.id] || it.e}</span>`;
  if (it.img && MOCHI_FILES.includes('mochi/' + it.img)) return `<span class="${cls}"><img src="art/mochi/${it.img}.svg" alt="" decoding="async"></span>`;
  return `<span class="${cls} emo">${it.e}</span>`;
}
const ownedIn = (kind, id) => kind === 'color' ? S.owned.colors.includes(id) : ({ acc: S.owned.acc, toy: S.owned.toys, furniture: S.owned.furniture }[kind] || []).includes(id);
// ---- Boutique ----
const BSLOTS = [['all', 'All'], ['head', '👒 Head'], ['face', '👓 Face'], ['neck', '🧣 Neck'], ['body', '🧥 Outfit'], ['wings', '🪽 Wings'], ['friend', '🦋 Buddy']];
function boutiqueView2() {
  let list = boutiqueItems(M.tab);
  const filt = M.tab === 'clothes' && M.bslot && M.bslot !== 'all' ? M.bslot : null;
  if (filt) list = list.filter(x => x.it.slot === filt);
  const tryOn = M.try && M.try.tab === M.tab ? M.try : null;
  const cards = list.map(({ kind, it, owned, note }) => { const on = tryOn && tryOn.kind === kind && tryOn.id === it.id, worn = kind === 'acc' && S.pet.wear[it.slot] === it.id;
    return `<button class="card treat bitem ${owned ? 'owned' : ''} ${on ? 'sel' : ''}" data-bitem="${kind}:${it.id}" aria-pressed="${!!on}" aria-label="${esc(it.name)}, ${owned ? (worn ? 'wearing' : 'owned') : it.price + ' coins'}. Tap to ${kind === 'acc' || kind === 'color' ? 'try it on' : 'look'}">${itemThumb(kind, it)}<b>${esc(it.name)}</b><small>${worn ? 'Wearing ✓' : owned ? 'Owned ✓' : `🪙 ${it.price}${S.coins < it.price ? '' : ''}`}${note ? ' · ' + note : ''}</small></button>`; }).join('');
  const chips = M.tab === 'clothes' ? `<div class="tabs bslots" role="tablist" aria-label="Kind of clothes">${BSLOTS.map(([k, n]) => `<button class="tab small ${(M.bslot || 'all') === k ? 'on' : ''}" role="tab" aria-selected="${(M.bslot || 'all') === k}" data-bslot="${k}">${n}</button>`).join('')}</div>` : '';
  const ctl = `<div class="row bhead"><div class="tabs btabs" role="tablist">${BTABS.map(([k, n]) => `<button class="tab ${M.tab === k ? 'on' : ''}" role="tab" aria-selected="${M.tab === k}" data-btab="${k}">${n}</button>`).join('')}</div><span class="pill">🪙 ${S.coins}</span></div>${chips}<div class="mscroll bscroll"><div class="grid treats bgrid">${cards || '<p class="center">Nothing here yet.</p>'}</div></div>`;
  return `<div class="mlayout boutique2"><div class="mctl">${ctl}</div><div class="mscene">${tryPanel(tryOn)}</div></div>`;
}
// The try-on: Mochi wearing the chosen clothes or fur (or holding up the chosen thing), with what it costs.
function tryPanel(t) {
  const p = S.pet;
  if (!t) return `<div class="trypanel"><div class="tryfig">${mochiFigure(p, 'happy')}</div><p class="trymsg">Tap something to try it on!</p></div>`;
  const it = t.kind === 'color' ? PET_COLORS.find(c => c.id === t.id) : mochiItem(t.kind, t.id); if (!it) return '';
  const name = t.kind === 'color' ? it.name + ' Fur' : it.name, owned = ownedIn(t.kind, t.id);
  const look = t.kind === 'acc' ? Object.assign({}, p, { wear: Object.assign({}, p.wear, { [it.slot]: t.id }) }) : t.kind === 'color' ? Object.assign({}, p, { color: t.id }) : p;
  const held = t.kind === 'acc' || t.kind === 'color' ? '' : `<span class="tryheld">${itemThumb(t.kind, it, 'thumb big')}</span>`;
  const need = it.price - S.coins;
  const state = t.kind === 'food' ? `You have ${S.inv.food[t.id] || 0}. ` : owned ? (t.kind === 'acc' && p.wear[it.slot] === t.id ? 'Wearing it ✓' : 'You have this! ✓') : need > 0 ? `🪙 ${it.price}. You need ${need} more. Finish a lesson to earn more!` : `🪙 ${it.price}`;
  const act = owned && t.kind === 'acc' ? (p.wear[it.slot] === t.id ? `<button class="btn ghost" data-bwear="${t.id}">🚫 Take it off</button>` : `<button class="btn" data-bwear="${t.id}">👗 Wear it</button>`)
    : owned && t.kind === 'color' ? (p.color === t.id ? '' : `<button class="btn" data-bfur="${t.id}">🎨 Use this fur</button>`)
    : owned && t.kind !== 'food' ? '' : `<button class="btn amber" data-buy="${t.kind}:${t.id}" ${need > 0 ? 'disabled' : ''}>🛍️ Buy${t.kind === 'food' ? ' one' : ''} for 🪙 ${it.price}</button>`;
  return `<div class="trypanel"><div class="tryfig">${mochiFigure(look, 'happy')}${held}</div><p class="trymsg"><b>${esc(name)}</b><br>${state}</p>${t.kind === 'toy' && TOY_PLAY[t.id] ? `<p class="toyhow">🎮 ${esc(TOY_PLAY[t.id].how)}</p>` : ''}<div class="row center">${act}</div></div>`;
}
function boutiqueHandle(d) {
  if (d.bslot) { M.bslot = d.bslot; SFX.tap(); render(); return true; }
  if (d.bitem) { const [kind, id] = d.bitem.split(':'); M.try = { kind, id, tab: M.tab }; SFX.tap(); render(); const it = kind === 'color' ? PET_COLORS.find(c => c.id === id) : mochiItem(kind, id); if (it) speak((kind === 'color' ? it.name + ' fur' : it.name)); return true; }
  if (d.buy) { const [kind, id] = d.buy.split(':'); previewBuy(kind, id); return true; }
  if (d.bwear) { if (wearItem(S, d.bwear)) { save(); SFX.tap(); render(); } return true; }
  if (d.bfur) { if (S.owned.colors.includes(d.bfur)) { S.pet.color = d.bfur; save(); SFX.tap(); render(); } return true; }
  return false;
}
// ---- Wardrobe: one category at a time, each with its own scrolling list ----
function wardrobeTabs(p) {
  const slots = PET_SLOTS.filter(sl => PET_ACC.some(a => a.slot === sl && S.owned.acc.includes(a.id)));
  return [['forms', '🌱 Forms'], ['fur', '🎨 Fur'], ...slots.map(sl => [sl, SLOT_NAMES[sl]])];
}
function wardrobeView2(p) {
  const tabs = wardrobeTabs(p), tab = tabs.some(t => t[0] === M.wtab) ? M.wtab : 'forms';
  let body;
  if (tab === 'forms') {
    const top = unlockedForms(p.xp).slice(-1)[0];
    body = `<div class="grid treats">${PET_FORMS.map(f => { const open = p.xp >= f.xp, on = currentForm(p).id === f.id;
      return `<button class="card treat formcard ${on ? 'sel' : ''}" ${open ? `data-form="${f.id}"` : 'disabled'} aria-pressed="${on}">${open && hasMochiArt() ? `<span class="formmini">${mochiSvg(formStage(f), 'idle', p.color)}</span>` : `<span class="te">${open ? '🌱' : '🔒'}</span>`}${esc(f.name)}<small>${open ? (on ? 'Showing ✓' : 'Tap to show') : `${f.xp} XP`}</small></button>`; }).join('')}</div>
      <label class="setrow" style="justify-content:center;gap:8px"><input type="checkbox" id="autoform" ${p.activeForm === null ? 'checked' : ''}> Always show ${esc(p.name)}'s newest form${p.activeForm === null ? '' : ` (now: ${esc(top.name)})`}</label>`;
  } else if (tab === 'fur') {
    body = `<div class="grid treats">${S.owned.colors.map(id => { const c = PET_COLORS.find(x => x.id === id); return `<button data-color="${id}" class="card treat ${p.color === id ? 'sel' : ''}" aria-pressed="${p.color === id}">${itemThumb('color', c)}${esc(c.name)}<small>${p.color === id ? 'Wearing ✓' : 'Tap to use'}</small></button>`; }).join('')}</div>`;
  } else {
    const own = PET_ACC.filter(a => a.slot === tab && S.owned.acc.includes(a.id));
    body = `<div class="grid treats">${own.map(a => `<button class="card treat ${p.wear[tab] === a.id ? 'sel' : ''}" data-wear="${a.id}" aria-pressed="${p.wear[tab] === a.id}">${itemThumb('acc', a)}${esc(a.name)}<small>${p.wear[tab] === a.id ? 'Wearing ✓' : 'Tap to wear'}</small></button>`).join('')}${p.wear[tab] ? `<button class="card treat" data-takeoff="${tab}"><span class="thumb emo">🚫</span>Take off</button>` : ''}</div>`;
  }
  const more = PET_ACC.some(a => !a.reward && !S.owned.acc.includes(a.id)) ? '<p class="center small">More clothes are in the 🛍️ Boutique.</p>' : '';
  return `<div class="tabs wtabs" role="tablist" aria-label="Wardrobe">${tabs.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-wtab="${k}">${n}</button>`).join('')}</div><div class="mscroll wscroll">${body}${more}</div>`;
}
