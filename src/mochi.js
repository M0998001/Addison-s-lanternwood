// ---------- MOCHI'S HOME (DOM) ----------
// Room, care activities, wardrobe, boutique and decorating. Rules live in pet.js; this file only draws and
// calls them. Every care action finishes with one tap-able step and commits once; leaving cancels for free.
// M.view: 'home' (Mochi's Home dashboard, the default), a room id, 'decorate', 'adventures', 'adv' or 'boutique'.
// M.from: where the Back button returns to ('shop' when the Boutique was opened from the Prize Shop).
// M.sid: activity session. It changes on every view change; timers and async work from an old session do nothing.
let M = { view: 'home', from: null, tab: 'food', act: null, mood: null, busy: false, sleeping: false, sid: 0 };
let mochiLast = null; // last room visited this run, for the "Back to the …" shortcut on Mochi's Home
const MOCHI_VIEWS = ['home', 'decorate', 'adventures', 'boutique'];
const resetMochi = (p = {}) => {
  const view = p.view && (MOCHI_VIEWS.includes(p.view) || MOCHI_ROOMS.some(r => r[0] === p.view)) ? p.view : 'home';
  if (typeof stopPlay === 'function') stopPlay();
  M = { view, from: p.from === 'shop' ? 'shop' : null, tab: p.tab || M.tab || 'food', act: view === 'kitchen' ? { kind: 'feed', food: null } : null, mood: null, busy: false, sleeping: false, sid: (M.sid || 0) + 1 };
};
// Change place inside Mochi's screens. Everything from the old place stops: timers, speech, a half-done activity
// (nothing was used up yet), sparkles and pending photo/puzzle callbacks. The page starts at the top.
function mochiGo(view) {
  if (!(MOCHI_VIEWS.includes(view) || view === 'adv' || (view === 'game' && M.game) || isRoom(view))) return;
  Timers.reset(); stopSpeech(); closeModals(); if (typeof stopPlay === 'function') stopPlay();
  if (isRoom(M.view) && M.view !== view) mochiLast = M.view;
  Object.assign(M, { view, act: view === 'kitchen' ? { kind: 'feed', food: null } : null, mood: null, busy: false, sleeping: false, magic: null, say: null, result: null, sid: M.sid + 1 });
  if (view !== 'boutique') M.from = null;
  render(); window.scrollTo(0, 0); focusMain('.pethead .title');
}
// Something is in progress that an app update must not interrupt.
const mochiBusy = () => cur.screen === 'pet' && ((M.view === 'game' && typeof gameRunning === 'function' && gameRunning()) || !!(M.act && M.act.kind !== 'feed') || (M.view === 'adv' && !!M.adv && M.adv.stage !== 'done'));
// Time-report category: playroom games and adventures are play; everything else with Mochi is care.
const mochiTimeKind = () => M.view === 'playroom' || M.view === 'game' || M.view === 'adventures' || M.view === 'adv' ? 'petplay' : 'petcare';
// The seven rooms (art/mochi/rooms/<id>.svg) and what happens in each.
const MOCHI_ROOMS = [['bedroom', '🛏️', 'Bedroom'], ['kitchen', '🍎', 'Kitchen'], ['bathroom', '🛁', 'Bathroom'], ['playroom', '🧸', 'Playroom'], ['wardrobe', '👒', 'Wardrobe'], ['garden', '🌷', 'Garden'], ['treasure', '💎', 'Treasures']];
const isRoom = v => MOCHI_ROOMS.some(r => r[0] === v);
const CARE_SAY = { cuddle: ['I love cuddles!', 'You make me so happy!', "I'm so happy you're here!"], feed: ['Yum, yum!', 'Thank you, that was tasty!'], wash: ['Bubbles! So sparkly!'], brush: ['Ooh, so fluffy!'], play: ['Wheee! That was fun!', 'Again, again!'], rest: ['Sweet dreams!'] };
const SLOT_NAMES = { head: '👒 Head', face: '👓 Face', neck: '🧣 Neck', body: '🧥 Outfit', wings: '🪽 Wings', friend: '🦋 Buddy', aura: '✨ Magic' };
const AURA_PARTS = { bubbleaura: '🫧', heartaura: '💗', leafaura: '🍁', petalaura: '🌼', sparkletrail: '✨', flowertrail: '🌸', stardust: '⭐', firefly: '•', moonglow: '🌙', snowsparkle: '❄️', rainbowaura: '🌈', crystalaura: '💎' };
const hasMochiArt = () => typeof MOCHI_ART === 'object' && !!MOCHI_ART['stage-1-idle'];

// Mochi with clothes, in a given mood. Falls back to the original drawing if the art pack is missing.
function mochiFigure(p, mood = 'idle', cls = '') {
  if (!hasMochiArt()) return `<div class="mfig ${cls}">${petSVG(p, '', { pose: mood === 'sleep' ? 'sleep' : mood === 'eat' ? 'eat' : mood === 'happy' || mood === 'cuddle' ? 'joy' : null })}</div>`;
  const stage = formStage(currentForm(p)), w = p.wear, acc = id => id && PET_ACC.find(a => a.id === id);
  const draw = slot => { const a = acc(w[slot]); if (!a) return ''; if (MOCHI_WEAR_SVG[a.id]) return MOCHI_WEAR_SVG[a.id]; if (wearArt(a, ART_FILES)) return wearImageSvg(a);
    const [x, y] = { head: [160, 62], face: [160, 158], neck: [160, 212], friend: [268, 96], body: [160, 236], wings: [160, 140] }[slot] || [160, 160];
    return `<text x="${x}" y="${y}" font-size="${{ head: 70, face: 84, neck: 52, friend: 50, body: 64, wings: 150 }[slot] || 50}" text-anchor="middle" dominant-baseline="middle">${a.e}</text>`; };
  const back = w.wings ? `<svg class="mlayer" viewBox="0 0 320 320" aria-hidden="true">${draw('wings')}</svg>` : '';
  const front = ['body', 'neck', 'face', 'head', 'friend'].map(draw).join('');
  const aura = acc(w.aura);
  const parts = aura ? Array.from({ length: 8 }, (_, k) => `<span class="apart a${k}" aria-hidden="true">${AURA_PARTS[aura.id] || aura.e}</span>`).join('') : '';
  return `<div class="mfig ${cls} mood-${mood} ${aura ? 'aura-' + aura.id : ''}">${back}${mochiSvg(stage, mood, p.color)}<svg class="mlayer" viewBox="0 0 320 320" aria-hidden="true">${front}</svg>${parts}</div>`;
}
function mochiLabel(p) { const worn = PET_SLOTS.map(s => p.wear[s] && PET_ACC.find(a => a.id === p.wear[s])).filter(Boolean).map(a => a.name); return `${p.name}, ${currentForm(p).name}${worn.length ? ', wearing ' + worn.join(', ') : ''}`; }

function mochiRoom(p, room = 'bedroom', compact = false) {
  const furn = room !== 'bedroom' ? '' : ROOM_SLOTS.map(sl => { const f = p.room[sl.id] && MOCHI_FURNITURE.find(x => x.id === p.room[sl.id]); const deco = M.view === 'decorate';
    return f || deco ? `<${deco ? 'button' : 'span'} class="rslot ${f ? 'full' : 'empty'}" ${deco ? `data-rslot="${sl.id}" aria-label="${esc(sl.name)}: ${f ? esc(f.name) : 'empty'}"` : 'aria-hidden="true"'} style="left:${sl.x}%;top:${sl.y}%;font-size:${sl.size}cqw">${f ? f.e : '＋'}</${deco ? 'button' : 'span'}>` : ''; }).join('');
  const mood = M.sleeping ? 'sleep' : M.mood || (room === 'wardrobe' ? 'curious' : 'idle');
  const garden = room === 'garden' ? p.garden.map((pl, i) => { const st = gardenStage(pl), f = pl && GARDEN_FLOWERS.find(x => x.id === pl.f);
    const icon = { empty: '🕳️', seed: '🌰', sprout: '🌱', bud: '🌿', bloom: f && f.e }[st];
    const label = st === 'empty' ? 'Empty spot: plant a flower' : st === 'bloom' ? `${f.name} in bloom: tap to pick` : `${f.name} ${st}: tap to water`;
    return `<button class="gplot ${st}" data-plot="${i}" style="left:${12 + i * 15.2}%" aria-label="${label}">${icon}</button>`; }).join('') : '';
  const magic = M.magic ? `<div class="magicfx ${M.magic}" aria-hidden="true">${MOCHI_ABILITIES[M.magic].fx.map((e, k) => `<span style="left:${10 + k * 30}%;animation-delay:${k * .2}s">${e}</span><span style="left:${25 + k * 30}%;animation-delay:${.5 + k * .2}s">${e}</span>`).join('')}</div>` : '';
  const targets = M.act && M.act.targets ? M.act.targets.map((t, k) => t.done ? '' : `<button class="ctarget" data-target="${k}" style="left:${t.x}%;top:${t.y}%" aria-label="${M.act.kind === 'brush' ? 'Brush here' : M.act.kind === 'play' ? 'Catch it' : 'Pop the bubble'} (${k + 1} of ${M.act.targets.length})">${M.act.icon}</button>`).join('') : '';
  const food = M.act && M.act.kind === 'feed' && M.act.food ? `<div class="foodchip" id="foodchip" data-dragfood="1" role="img" aria-label="${esc(foodInfo(M.act.food).name)}, ready">${foodInfo(M.act.food).e}</div>` : '';
  return `<div class="mroom room-${room}${compact ? ' compact' : ''}" id="stage">${MOCHI_FILES.includes('mochi/rooms/' + room) ? `<img class="mbg" src="art/mochi/rooms/${room}.svg" alt="" decoding="async">` : ''}${furn}${garden}${magic}
    <button class="iconbtn camera" data-act="photo" aria-label="Take a photo of ${esc(p.name)}">📷</button>
    ${p.companion && MOCHI_FILES.includes('mochi/companions/' + p.companion) ? `<img class="mcomp bob" src="art/mochi/companions/${p.companion}.svg" alt="${esc(MOCHI_COMPANIONS.find(c => c.id === p.companion).name)} is visiting">` : ''}
    <button class="mpet ${M.sleeping ? '' : 'bob'}" id="petsvg" data-act="cuddle" aria-label="${esc(mochiLabel(p))}. Tap to cuddle.">${mochiFigure(p, mood)}</button>${targets}${food}
    <div class="petsay" id="petsay" aria-live="polite">${esc(M.say || (M.sleeping ? 'Zzz… sweet dreams!' : petMoodLine(p)))}</div></div>`;
}
const foodInfo = id => id === 'basic' ? BASIC_SNACK : PET_FOOD.find(f => f.id === id);

const dishPic = (d, cls = 'dishpic') => ART_FILES.includes('dish_' + d.id) ? `<img class="${cls}" src="art/dish_${d.id}.webp" alt="">` : `<span class="${cls} emo" aria-hidden="true">${d.e}</span>`;
const ingr = id => COOK_INGREDIENTS.find(i => i.id === id);
// Every activity panel has its own way out, named for the room: leaving costs nothing.
const cancelBtn = () => `<button class="btn ghost" data-act="cancelcare">⬅️ Back to ${esc(roomName(M.view)[2])}</button>`;
// NAV-05: every activity opens with a header row: what it is, and the way out (always at the top, never scrolled away).
const actHead = title => `<div class="acthead"><h3 class="acttitle">${title}</h3>${cancelBtn()}</div>`;
const ACT_TITLES = { feed: ['🍽️', 'Snack time'], wash: ['🫧', 'Bubble bath'], brush: ['🪮', 'Brushing'], play: ['🎾', 'Play time'], cook: ['🥣', 'Cooking'] };
function cookPanel() {
  const c = M.act, bowl = ART_FILES.includes('cook_bowl') ? '<img class="bowlpic" src="art/cook_bowl.webp" alt="">' : '<span class="bowlpic emo" aria-hidden="true">🥣</span>';
  if (c.stage === 'pick') return `<div class="carebox cook">${actHead('🥣 Cooking')}<p class="caremsg" aria-live="polite">${c.picks.length < 2 ? `Pick ${c.picks.length ? 'one or two more' : '2 or 3'} things to mix!` : c.picks.length === 3 ? 'Bowl is full. Time to mix!' : 'Add one more, or mix now!'}</p>
    <div class="cookbowl" aria-label="In the bowl: ${c.picks.map(id => ingr(id).name).join(', ') || 'nothing yet'}">${bowl}<span class="inbowl">${c.picks.map(id => ingr(id).e).join('')}</span></div>
    <div class="grid treats ingrid" role="group" aria-label="Ingredients">${COOK_INGREDIENTS.map(i => { const on = c.picks.includes(i.id); return `<button class="card treat ${on ? 'sel' : ''}" data-ingr="${i.id}" aria-pressed="${on}" ${!on && c.picks.length >= 3 ? 'disabled' : ''}><span class="te">${i.e}</span>${esc(i.name)}</button>`; }).join('')}</div>
    <div class="row center"><button class="btn" data-act="mix" ${c.picks.length >= 2 ? '' : 'disabled'}>🥄 Mix it!</button></div></div>`;
  if (c.stage === 'stir') return `<div class="carebox cook">${actHead('🥣 Cooking')}<p class="caremsg" aria-live="polite">Stir, stir, stir! ${5 - c.stirs} more.</p>
    <button class="cookbowl stirbtn spin${c.stirs % 2}" data-act="stir" aria-label="Stir the bowl (${c.stirs} of 5)">${bowl}<span class="inbowl">${c.picks.map(id => ingr(id).e).join('')}</span><span class="spoon" aria-hidden="true">🥄</span></button>
    <div class="stirbar" role="img" aria-label="${c.stirs} of 5 stirs"><i style="width:${c.stirs * 20}%"></i></div></div>`;
  const d = c.dish;
  return `<div class="carebox cook done">${actHead('🥣 Cooking')}<p class="caremsg" aria-live="polite">${c.isNew ? '🌟 New recipe! ' : ''}You made ${esc(d.name)}!</p>${dishPic(d, 'dishpic big')}
    <div class="row center"><button class="btn" data-act="serve">🍽️ Give it to ${esc(S.pet.name)}</button><button class="btn ghost" data-act="cookagain">🔁 Cook again</button></div></div>`;
}
function recipeBook() {
  const p = S.pet;
  modal(`<h3>📖 Recipe book (${p.recipes.length} of ${RECIPES.length})</h3><div class="recipes">${RECIPES.map(r => { const got = p.recipes.includes(r.id);
    return `<div class="recipe ${got ? '' : 'locked'}">${got ? dishPic(r) : '<span class="dishpic emo" aria-hidden="true">❔</span>'}<b>${got ? esc(r.name) : 'Secret recipe'}</b><small>${got ? r.needs.map(id => ingr(id).e + ' ' + ingr(id).name).join(' + ') : `Hint: ${ingr(r.needs[0]).e} + ${r.needs.slice(1).map(() => '❓').join(' + ')}`}</small></div>`; }).join('')}</div><div class="row center"><button class="btn" data-m="x">Close</button></div>`, () => { });
}
function careBar() {
  if (M.act && M.act.kind === 'cook') return cookPanel();
  if (M.act) {
    const a = M.act, left = a.targets ? a.targets.filter(t => !t.done).length : 0;
    const msg = { feed: a.food ? `Tap Feed, or drag the ${esc(foodInfo(a.food).name)} to ${esc(S.pet.name)}.` : 'Pick a snack.', wash: left ? `Pop the bubbles! ${left} to go.` : 'All soapy! Now rinse.', brush: `Brush ${left} more time${left === 1 ? '' : 's'}.`, play: left ? `Catch the ${esc(a.icon)}! ${left} to go.` : '' }[a.kind];
    const foods = a.kind === 'feed' ? `<div class="grid treats foodtray">${['basic', ...PET_FOOD.filter(f => S.inv.food[f.id]).map(f => f.id)].map(id => { const f = foodInfo(id); return `<button class="card treat ${a.food === id ? 'sel' : ''}" data-pickfood="${id}" aria-pressed="${a.food === id}"><span class="te">${f.e}</span>${esc(f.name)}<small>${id === 'basic' ? 'Free' : '× ' + S.inv.food[id]}</small></button>`; }).join('')}</div>` : '';
    const toys = a.kind === 'play' && !a.toy ? `<div class="grid treats">${MOCHI_TOYS.filter(t => S.owned.toys.includes(t.id)).map(t => `<button class="card treat" data-picktoy="${t.id}"><span class="te">${t.e}</span>${esc(t.name)}</button>`).join('')}</div>` : '';
    return `<div class="carebox act-${a.kind}" role="region" aria-label="${ACT_TITLES[a.kind][1]}">${a.kind === 'feed' ? '' : actHead(ACT_TITLES[a.kind].join(' '))}<p class="caremsg" aria-live="polite">${a.kind === 'play' && !a.toy ? 'Pick a toy to play with.' : msg}</p><div class="row center">
      ${a.kind === 'feed' ? `<button class="btn" data-act="dofeed" ${a.food ? '' : 'disabled'}>🍽️ Feed</button>` : ''}${a.kind === 'feed' && M.view === 'kitchen' ? `<button class="btn amber" data-act="cook">🥣 Cook something</button><button class="btn ghost" data-act="recipes">📖 Recipes ${S.pet.recipes.length}/${RECIPES.length}</button>` : ''}${a.kind === 'wash' && !left ? '<button class="btn" data-act="rinse">🚿 Rinse</button>' : ''}
      </div>${foods}${toys}</div>`;
  }
  const b = (act, e, n) => `<button class="btn ${act === 'rest' && M.sleeping ? 'amber' : 'ghost'}" data-care="${act}">${act === 'rest' && M.sleeping ? '☀️ Wake up' : `${e} ${n}`}</button>`;
  const btns = { bedroom: b('rest', '🌙', 'Nap') + (M.sleeping ? '' : '<button class="btn ghost" data-act="lullaby">🎵 Lullaby</button>') + '<button class="btn ghost" data-mview="decorate">🪑 Decorate</button>', kitchen: b('feed', '🍎', 'Feed'), bathroom: b('wash', '🫧', 'Bubble bath') + b('brush', '🪮', 'Brush'), playroom: b('play', '🎾', 'Quick play with a toy') }[M.view] || '';
  const done = M.result ? `<p class="caremsg result" aria-live="polite">✅ ${esc(M.result)}</p>` : '';
  return btns ? `<div class="carebox">${done}<div class="carebtns" role="group" aria-label="Care for ${esc(S.pet.name)}">${btns}</div></div>` : done;
}

function mochiHeader(p, compact = false) {
  const prog = petProgress(p.xp), form = currentForm(p);
  const meters = CARE_KEYS.map(k => `<div class="meter" role="img" aria-label="${CARE_LABELS[k][1]}: ${p.care[k]} out of 100"><span>${CARE_LABELS[k][0]} ${CARE_LABELS[k][1]}</span><b><i style="width:${p.care[k]}%"></i></b></div>`).join('');
  return `<div class="petlevel">${compact ? '' : `<div><b>💚 Friend level ${prog.level}</b> · ${esc(form.name)}</div><div class="xpbar" role="img" aria-label="${prog.maxLevel ? 'Top level' : `${prog.inLevel} of 100 to the next level`}"><i style="width:${prog.inLevel}%"></i></div>`}
    <small>${prog.nextForm ? `${prog.toForm} more friendship XP until <b>${esc(prog.nextForm.name)}</b>` : `${esc(p.name)} is fully grown, and still learning with you!`}</small></div><div class="meters">${meters}</div>`;
}
const roomName = v => (MOCHI_ROOMS.find(r => r[0] === v) || [v, '🏠', "Mochi's Home"]);
const PLACE_NAMES = { home: ['🏠', "Mochi's Home"], decorate: ['🪑', 'Decorate the Bedroom'], adventures: ['🗺️', 'Adventures'], boutique: ['🛍️', "Mochi's Boutique"] };
const placeName = v => v === 'game' && M.game ? [PLAY_GAMES.find(g => g.id === M.game.id).e, PLAY_GAMES.find(g => g.id === M.game.id).name] : v === 'adv' && M.adv ? ['🗺️', ADVENTURES.find(a => a.id === M.adv.id).name] : PLACE_NAMES[v] || roomName(v).slice(1);
// NAV-01: always-visible header. "Main Menu" goes straight to the app's home screen from anywhere, even mid-activity.
function petHeader(p) {
  const [e, n] = placeName(M.view);
  return `<header class="pethead"><button class="btn small menubtn" data-go="home">🏠 Main Menu</button>
    <div class="title"><span aria-hidden="true">${e}</span> ${esc(M.view === 'home' ? p.name + "'s Home" : n)}</div>
    <span class="pill"><span class="ico">🪙</span>${S.coins}</span></header>`;
}
// NAV-02: the local way back (one step up), separate from Main Menu; plus the labeled room picker.
function petSubnav() {
  if (M.view === 'home') return '';
  const back = M.view === 'decorate' ? ['bedroom', '⬅️ Back to Bedroom'] : M.view === 'adv' ? ['adventures', '⬅️ Back to Map'] : M.view === 'game' ? ['playroom', '⬅️ Back to Playroom']
    : M.view === 'boutique' && M.from === 'shop' ? ['@shop', '⬅️ Back to Prize Shop'] : ['home', `⬅️ ${esc(S.pet.name)}'s Home`];
  const btn = back[0] === '@shop' ? `<button class="btn ghost backbtn" data-go="shop">${back[1]}</button>` : `<button class="btn ghost backbtn" data-mview="${back[0]}">${back[1]}</button>`;
  return `<nav class="psub" aria-label="Places">${btn}${M.view === 'adv' || M.view === 'decorate' || M.view === 'game' ? '' : '<button class="btn ghost roomsbtn" data-act="rooms" aria-haspopup="dialog">🚪 Rooms</button>'}</nav>`;
}
const ALL_PLACES = () => MOCHI_ROOMS.concat([['adventures', '🗺️', 'Adventures'], ['boutique', '🛍️', 'Boutique']]);
function roomPicker() {
  modal(`<h3>🚪 Where to?</h3><div class="grid treats roompick">${[['home', '🏠', `${S.pet.name}'s Home`]].concat(ALL_PLACES()).map(([v, e, n]) => `<button class="card treat ${M.view === v ? 'sel' : ''}" data-m="${v}" ${M.view === v ? 'aria-current="page"' : ''}><span class="te">${e}</span>${esc(n)}</button>`).join('')}</div><div class="row center"><button class="btn ghost" data-m="">✖ Close</button></div>`,
    k => { if (k && k !== M.view) { SFX.tap(); mochiGo(k); } });
}
// NAV-03: Mochi's Home dashboard: a small scene, friendship level, the four big activities and every other place.
function petHome(p) {
  const prog = petProgress(p.xp), form = currentForm(p);
  const big = [['playroom', '🎮', 'Play Games', 'Toys and fun'], ['kitchen', '🍳', 'Feed & Cook', 'Snacks and recipes'], ['bathroom', '🛁', 'Bath Time', 'Bubbles and brushing'], ['wardrobe', '👗', 'Dress Up', 'Clothes and colors']];
  const more = [['bedroom', '🛏️', 'Bedroom'], ['garden', '🌷', 'Garden'], ['treasure', '💎', 'Treasures'], ['adventures', '🗺️', 'Adventures'], ['boutique', '🛍️', 'Boutique']];
  const resume = mochiLast && !big.some(b => b[0] === mochiLast) ? `<button class="btn amber resume" data-mview="${mochiLast}">↩️ Back to the ${esc(roomName(mochiLast)[2])}</button>` : '';
  return `<div class="pethome"><div class="phscene">${mochiRoom(p, 'bedroom', true)}</div><div class="phside">
    <div class="phlevel"><b>💚 Friend level ${prog.level}</b> · ${esc(form.name)}<div class="xpbar" role="img" aria-label="${prog.maxLevel ? 'Top level' : `${prog.inLevel} of 100 to the next level`}"><i style="width:${prog.inLevel}%"></i></div></div>
    <div class="phbig" role="group" aria-label="Things to do">${big.map(([v, e, n, sm]) => `<button class="card treat phbtn" data-mview="${v}"><span class="te">${e}</span>${n}<small>${sm}</small></button>`).join('')}</div>${resume}</div></div>
    <div class="sectionh">More places</div><div class="phmore">${more.map(([v, e, n]) => `<button class="btn ghost" data-mview="${v}">${e} ${n}</button>`).join('')}<button class="btn ghost" data-act="rename">✏️ Rename</button></div>${mochiHeader(p, true)}`;
}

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
  if (tab === 'clothes') return PET_ACC.filter(a => a.slot !== 'aura' && !a.reward).map(a => ({ kind: 'acc', it: a, owned: S.owned.acc.includes(a.id) }));
  if (tab === 'magic') return PET_ACC.filter(a => a.slot === 'aura' && !a.reward).map(a => ({ kind: 'acc', it: a, owned: S.owned.acc.includes(a.id) }));
  if (tab === 'toys') return MOCHI_TOYS.filter(t => t.price).map(t => ({ kind: 'toy', it: t, owned: S.owned.toys.includes(t.id) }));
  if (tab === 'furniture') return MOCHI_FURNITURE.filter(f => !f.reward).map(f => ({ kind: 'furniture', it: f, owned: S.owned.furniture.includes(f.id) }));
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
  const p = S.pet, v = M.view;
  // NAV-04: controls come first (above the scene in portrait, beside it in landscape); the scene's height is bounded.
  const lay = (ctl, scene) => `<div class="mlayout"><div class="mctl">${ctl}</div><div class="mscene">${scene}</div></div>`;
  const body = v === 'home' ? petHome(p)
    : v === 'wardrobe' ? lay(`<div class="mscroll">${wardrobeView(p)}</div>`, mochiRoom(p, 'wardrobe'))
    : v === 'boutique' ? boutiqueView()
    : v === 'decorate' ? lay(`<div class="carebox"><p class="caremsg">Tap a ＋ spot to place furniture, or a piece to move it or put it away.</p>${S.owned.furniture.length ? '' : '<p class="center">Buy furniture in the 🛍️ Boutique to decorate.</p>'}<div class="row center"><button class="btn" data-mview="bedroom">✔ Done</button></div></div>`, mochiRoom(p, 'bedroom'))
    : v === 'garden' ? lay(`<div class="carebox"><p class="caremsg">${p.picked ? `🌷 You've picked ${p.picked} flower${p.picked === 1 ? '' : 's'}! ` : ''}Plant a seed, then water it 3 times to make it bloom.</p></div>`, mochiRoom(p, 'garden'))
    : v === 'treasure' ? lay(`<div class="mscroll">${treasureView(p)}</div>`, mochiRoom(p, 'treasure'))
    : v === 'adventures' ? adventuresView(p)
    : v === 'adv' ? adventureView(p)
    : v === 'game' ? playGameView()
    : v === 'playroom' ? lay((M.act ? '' : playroomPanel()) + careBar(), mochiRoom(p, 'playroom')) // during toy play, just the toy and Mochi
    : lay(careBar(), mochiRoom(p, v));
  return `<div class="petscreen view-${v}">${petHeader(p)}${petSubnav()}<main class="petmain" id="petmain">${body}</main></div>`;
};
function mochiSay(line, xp) { M.say = line + (xp ? ` (+${xp} friendship XP)` : ''); const el = $('#petsay'); if (el) el.textContent = M.say; speak(line); }
function finishCare(action, opts = {}) {
  const res = careAction(S, action, opts);
  if (res.needsConfirm) { const f = foodInfo(opts.food); return modal(`<div class="bigemoji">${f.e}</div><h3>${esc(S.pet.name)}'s tummy is full. Give the ${esc(f.name)} anyway?</h3><div class="row center"><button class="btn ghost" data-m="no">Save it for later</button><button class="btn" data-m="yes">Yes, a treat!</button></div>`, k => { if (k === 'yes') finishCare(action, Object.assign({}, opts, { confirmTreat: true })); }); }
  if (!res.ok) return;
  save(); checkTrophies();
  M.act = M.view === 'kitchen' && action === 'feed' ? { kind: 'feed', food: null } : null; M.mood = { feed: 'eat', play: 'play', cuddle: 'cuddle', rest: 'sleep' }[action] || 'happy'; M.sleeping = action === 'rest';
  M.result = `${{ cuddle: 'Cuddle', feed: 'Snack', wash: 'Bubble bath', brush: 'Brushing', play: 'Play time', rest: 'Nap' }[action]} done!${res.xp ? ` +${res.xp} friendship XP` : ''}`;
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
// Spots 20% of the scene apart, so the tap areas never overlap at any screen size (BUG-05).
const startTargets = (kind, icon, n = 3) => ({ kind, icon, targets: Array.from({ length: n }, (_, k) => ({ x: [30, 50, 70, 40, 60][k], y: [42, 62, 42, 78, 78][k], done: false })) });
HANDLERS.pet = t => {
  const p = S.pet, d = t.dataset;
  if (d.mview) { SFX.tap(); return mochiGo(d.mview); } // never blocked by an animation (BUG-01)
  if (d.act === 'rooms') return roomPicker();
  // Playroom games (2.1)
  if (d.gplay) { const m = playModeChoice[d.gplay]; SFX.tap(); return startGame(d.gplay, m && modeOpen(S, d.gplay, m) ? m : 'sprout'); }
  if (d.gmode) { const [g, m] = d.gmode.split(':'); if (modeOpen(S, g, m)) { playModeChoice[g] = m; SFX.tap(); render(); } return; }
  if (d.cact) return cafeAction(d.cact, t);
  if (d.cing) return cafeAction('ing', t);
  if (d.mpad !== undefined) return musicTapPad(+d.mpad);
  if (d.cx) return crystalTap(t);
  if (d.gact) { if (d.gact !== 'jump') gameAction(d.gact); return; } // Jump reacts on touch-down
  if (d.act === 'photo') return takePhoto();
  if (d.act === 'lullaby') { mochiSay('La la la, little lantern light… 🎵'); SFX.good(); return; }
  if (d.magic) return useMagic(d.magic);
  if (d.photo !== undefined) return showPhoto(+d.photo);
  if (d.plot !== undefined) return gardenTap(+d.plot);
  if (d.adv) { const a = ADVENTURES.find(z => z.id === d.adv); if (!a || !adventureOpen(S, a)) return; M.adv = startAdventure(a); mochiGo('adv'); speak(a.intro); if (a.puzzle === 'sequence') Timers.later(playSequence, 1500); return; }
  if (d.companion !== undefined) { setCompanion(S, d.companion === 'none' ? null : d.companion); save(); SFX.tap(); return render(); }
  if (M.view === 'adv' && advHandle(d, t)) return;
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
  if (d.act === 'cuddle') { if (!(isRoom(M.view) || M.view === 'home') || (M.act && M.act.kind !== 'feed')) return; /* never interrupts cooking, bath, brushing or play (BUG-03) */ if (M.sleeping) { M.sleeping = false; return render(); } return finishCare('cuddle'); }
  if (d.care) {
    const a = d.care;
    if (a === 'rest') { if (M.sleeping) { M.sleeping = false; M.mood = 'happy'; render(); mochiSay('Good morning! I feel rested!'); Timers.later(() => { M.mood = null; if (cur.screen === 'pet') render(); }, 1200); return; } return finishCare('rest'); }
    M.sleeping = false;
    M.result = null; M.act = a === 'feed' ? { kind: 'feed', food: null } : a === 'wash' ? startTargets('wash', '🫧') : a === 'brush' ? startTargets('brush', '✨') : { kind: 'play', toy: null };
    return render();
  }
  if (d.act === 'cook') { M.act = { kind: 'cook', stage: 'pick', picks: [], stirs: 0 }; render(); return speak('Let\'s cook! Pick 2 or 3 things to mix.'); }
  if (d.act === 'recipes') return recipeBook();
  if (d.ingr && M.act && M.act.kind === 'cook' && M.act.stage === 'pick') {
    const c = M.act, k = c.picks.indexOf(d.ingr);
    if (k >= 0) c.picks.splice(k, 1); else if (c.picks.length < 3 && ingr(d.ingr)) { c.picks.push(d.ingr); speak(ingr(d.ingr).name); }
    SFX.tap(); return render();
  }
  if (d.act === 'mix' && M.act && M.act.kind === 'cook' && M.act.picks.length >= 2) { M.act.stage = 'stir'; SFX.pop(); return render(); }
  if (d.act === 'stir' && M.act && M.act.kind === 'cook' && M.act.stage === 'stir') {
    const c = M.act; c.stirs++; SFX.pop();
    if (c.stirs >= 5) {
      c.dish = cookDish(c.picks); c.isNew = recordRecipe(S, c.dish.id); S.pet.cooked = Math.min(1e6, S.pet.cooked + 1); syncScrapbook(S, today()); save();
      c.stage = 'done'; render(); speak(`${c.isNew ? 'A new recipe! ' : ''}You made ${c.dish.name}!`); if (c.isNew) burst('🌟'); return;
    }
    return render();
  }
  if (d.act === 'cookagain' && M.act && M.act.kind === 'cook' && M.act.stage === 'done') { M.act = { kind: 'cook', stage: 'pick', picks: [], stirs: 0 }; return render(); }
  if (d.act === 'serve' && M.act && M.act.kind === 'cook' && M.act.stage === 'done' && !M.act.served) { M.act.served = true; const dish = M.act.dish; finishCare('feed', { food: 'basic' }); Timers.later(() => mochiSay(`Yum! I love the ${dish.name}! Thank you, chef!`), 200); return; }
  if (d.act === 'cancelcare') { Timers.reset(); stopSpeech(); M.act = M.view === 'kitchen' ? { kind: 'feed', food: null } : null; M.result = null; M.busy = false; M.sid++; render(); return focusMain('.mctl'); } // nothing was used or changed
  if (d.pickfood) { if (!M.act || M.act.kind !== 'feed') return; M.act.food = d.pickfood; render(); return speak(foodInfo(d.pickfood).name); }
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
  if (M.view === 'game') { if (!PG || PG.sid !== M.sid) afterGameRender(); return; }
  const added = syncScrapbook(S, today(), { met: true }); if (added.length) save();
  const cel = isRoom(M.view) && pendingCelebration(S.pet); if (cel) Timers.later(() => celebrate(cel), 400);
  // Swiping across bubbles or brush spots works as well as tapping them.
  showUpdateBanner(); // hidden while an activity runs, back once it ends
  const st = $('#stage'); if (!st) return;
  st.classList.toggle('swipe', !!(M.act && (M.act.kind === 'wash' || M.act.kind === 'brush')));
  // Drag the chosen food onto Mochi to feed.
  const chip = $('#foodchip'); if (!chip) return;
  chip.addEventListener('pointerdown', e => {
    e.preventDefault(); chip.setPointerCapture(e.pointerId); const r0 = st.getBoundingClientRect();
    const mv = ev => { chip.style.left = (ev.clientX - r0.left) + 'px'; chip.style.top = (ev.clientY - r0.top) + 'px'; };
    const up = ev => { chip.removeEventListener('pointermove', mv); chip.removeEventListener('pointerup', up); chip.removeEventListener('pointercancel', up);
      const pr = $('#petsvg').getBoundingClientRect(); if (ev.type === 'pointerup' && cur.screen === 'pet' && M.act && M.act.food && ev.clientX > pr.left && ev.clientX < pr.right && ev.clientY > pr.top && ev.clientY < pr.bottom) finishCare('feed', { food: M.act.food }); else { chip.style.left = ''; chip.style.top = ''; } };
    chip.addEventListener('pointermove', mv); chip.addEventListener('pointerup', up); chip.addEventListener('pointercancel', up);
  });
};
// BUG-05: swiping a finger or mouse across bubbles or brush spots works as well as tapping them. Touch keeps
// sending pointer events to where it started, so the spot under the finger is looked up on each move. This lives
// on the document so it survives the re-render after each bubble pops.
let mochiDown = false;
document.addEventListener('pointerdown', e => { mochiDown = cur.screen === 'pet' && !!(e.target.closest && e.target.closest('#stage.swipe')); });
['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, () => { mochiDown = false; }));
document.addEventListener('pointermove', e => {
  if (!mochiDown || cur.screen !== 'pet' || !M.act || !(M.act.kind === 'wash' || M.act.kind === 'brush')) return;
  const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('#stage [data-target]');
  if (b) HANDLERS.pet(b);
});
// Wardrobe checkbox ("always show the newest form").
document.addEventListener('change', e => { if (e.target && e.target.id === 'autoform' && cur.screen === 'pet') { if (e.target.checked) setPetForm(S, null); else setPetForm(S, currentForm(S.pet).id); save(); render(); } });

// ---- Garden ----
function gardenTap(i) {
  const pl = S.pet.garden[i], st = gardenStage(pl);
  if (st === 'empty') return modal(`<h3>🌱 What will you plant?</h3><div class="grid treats">${flowersAvailable(S).map(f => `<button class="card treat" data-m="${f.id}"><span class="te">${f.e}</span>${esc(f.name)}</button>`).join('')}</div><div class="row center"><button class="btn ghost" data-m="x">Not now</button></div>`, k => {
    if (k && k !== 'x' && plantFlower(S, i, k)) { save(); SFX.pop(); render(); mochiSay('A seed! Let\'s give it water.'); } });
  if (st === 'bloom') { const f = GARDEN_FLOWERS.find(x => x.id === pl.f); pickFlower(S, i); save(); SFX.win(); render(); burst(f.e); return mochiSay(`A ${f.name.toLowerCase()} for you! It's so pretty.`); }
  if (waterFlower(S, i)) { save(); SFX.pop(); render(); burst('💧'); mochiSay(gardenStage(S.pet.garden[i]) === 'bloom' ? 'It bloomed! Tap it to pick it.' : 'Drip, drop! It\'s growing.'); }
}
// ---- Treasure room: abilities, scrapbook, photos ----
function treasureView(p) {
  const earned = abilitiesEarned(S);
  const abil = SUBJECTS.map(s => { const a = MOCHI_ABILITIES[s.key], has = earned.includes(s.key);
    return `<button class="card treat ${has ? '' : 'locked'}" ${has ? `data-magic="${s.key}"` : 'disabled'} aria-label="${has ? `${a.name}: tap to use` : `${a.name}: pass ${s.name} level 5 to unlock`}"><span class="te">${has ? a.e : '🔒'}</span>${esc(a.name)}<small>${has ? 'Tap for magic!' : `${s.emoji} Pass level 5`}</small></button>`; }).join('');
  const book = Object.entries(p.scrapbook).sort((a, b) => milestoneIds().indexOf(a[0]) - milestoneIds().indexOf(b[0]));
  const pages = book.map(([id, day]) => { const m = milestoneInfo(id, p.name); return `<li class="spage"><span class="se" aria-hidden="true">${m.e}</span><span>${esc(m.caption)}<small>${esc(niceDay(day))}</small></span></li>`; }).join('');
  const photos = p.photos.map((u, k) => `<button class="galitem" data-photo="${k}" aria-label="Photo ${k + 1}"><img src="${u}" alt=""></button>`).join('');
  return `<div class="sectionh">✨ Mochi's magic</div><div class="grid treats">${abil}</div>
    <div class="sectionh">🐾 Forest friends</div><div class="grid treats">${MOCHI_COMPANIONS.map(c => { const has = companionsEarned(S).some(z => z.id === c.id), on = p.companion === c.id, sub = SUBJECTS.find(z => z.key === c.subj);
      return `<button class="card treat ${has ? (on ? 'sel' : '') : 'locked'}" ${has ? `data-companion="${on ? 'none' : c.id}" aria-pressed="${on}"` : 'disabled'} aria-label="${has ? `${c.name} the ${c.kind}${on ? ', visiting. Tap to say goodbye for now' : '. Tap to invite'}` : `${c.name}: master ${sub.name} (pass level 10) to meet them`}">${has && MOCHI_FILES.includes('mochi/companions/' + c.id) ? `<img class="compicon" src="art/mochi/companions/${c.id}.svg" alt="">` : `<span class="te">${has ? '🐾' : '🔒'}</span>`}${esc(c.name)}<small>${has ? (on ? 'Visiting ✓' : `The ${c.kind}`) : `${sub.emoji} Pass level 10`}</small></button>`; }).join('')}</div>
    ${p.relics.length ? `<div class="sectionh">🏺 Treasures found</div><div class="row">${p.relics.map(r => `<span class="pill" style="font-size:20px">${MOCHI_RELICS[r].e} ${esc(MOCHI_RELICS[r].name)}</span>`).join('')}</div>` : ''}
    <div class="sectionh">📔 Friendship scrapbook</div>${pages ? `<ul class="scrapbook">${pages}</ul>` : '<div class="card">Your adventures together will be saved here.</div>'}
    <div class="sectionh">📷 Photos <small>(${p.photos.length} of ${PHOTO_MAX})</small></div>${photos ? `<div class="row">${photos}</div>` : '<div class="card">Tap 📷 in any room to take a photo of Mochi.</div>'}`;
}
const niceDay = d => { const [y, m, dd] = d.split('-').map(Number); try { return new Date(y, m - 1, dd).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }); } catch (e) { return d; } };
function useMagic(subj) {
  if (!abilitiesEarned(S).includes(subj) || M.busy) return;
  const a = MOCHI_ABILITIES[subj]; M.magic = subj; M.mood = 'happy'; M.busy = true; render(); mochiSay(a.line);
  Timers.later(() => { M.magic = null; M.mood = null; M.busy = false; if (cur.screen === 'pet') render(); }, 3200);
}
// ---- Photos: the room, the furniture and Mochi drawn into a small JPEG kept only on this device ----
function figureSvgString(p, mood) {
  // One self-contained SVG of Mochi with clothes (no aura sparkles), for drawing into the photo.
  const html = mochiFigure(p, mood), parts = [...html.matchAll(/<svg[^>]*viewBox="0 0 320 320"[^>]*>([\s\S]*?)<\/svg>/g)].map(m => m[1]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320">${parts.join('').replace(/<image [^>]*\/>/g, '')}</svg>`; // art images are drawn separately
}
function loadImg(src) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }); }
// BUG-04: one photo at a time; the result is used only if the same place is still showing when it is ready.
let photoTok = 0, photoBusy = false;
async function takePhoto() {
  if (photoBusy || !hasMochiArt()) return;
  photoBusy = true; const tok = ++photoTok, sid = M.sid;
  const p = S.pet, room = M.view === 'decorate' ? 'bedroom' : isRoom(M.view) ? M.view : 'bedroom';
  try { await snapPhoto(p, room, () => tok === photoTok && sid === M.sid && cur.screen === 'pet'); }
  finally { if (tok === photoTok) photoBusy = false; }
}
async function snapPhoto(p, room, still) {
  try {
    const W = 480, H = 288, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#d9e9d9'; x.fillRect(0, 0, W, H);
    try { x.drawImage(await loadImg(`art/mochi/rooms/${room}.svg`), 0, 0, W, H); } catch (e) { }
    if (room === 'bedroom') { x.textAlign = 'center'; x.textBaseline = 'middle'; for (const sl of ROOM_SLOTS) { const f = p.room[sl.id] && MOCHI_FURNITURE.find(z => z.id === p.room[sl.id]); if (f) { x.font = `${sl.size * W / 100}px serif`; x.fillText(f.e, sl.x * W / 100, sl.y * H / 100); } } }
    const s = H * 0.72, ox = (W - s) / 2, oy = H * 0.96 - s, k = s / 320;
    const artWorn = PET_SLOTS.map(sl => p.wear[sl] && PET_ACC.find(a => a.id === p.wear[sl])).filter(a => wearArt(a, ART_FILES));
    const drawWear = async a => { try { const im = await loadImg(`art/wear_${a.id}.webp`), [bx, by, bw, bh] = wearBox(a), r = Math.min(bw / im.width, bh / im.height); x.drawImage(im, ox + (bx + (bw - im.width * r) / 2) * k, oy + (by + (bh - im.height * r) / 2) * k, im.width * r * k, im.height * r * k); } catch (e) { } };
    for (const a of artWorn.filter(a => a.slot === 'wings')) await drawWear(a);
    const url = URL.createObjectURL(new Blob([figureSvgString(p, 'happy')], { type: 'image/svg+xml' }));
    try { const im = await loadImg(url); x.drawImage(im, ox, oy, s, s); } finally { URL.revokeObjectURL(url); }
    for (const sl of ['body', 'neck', 'face', 'head', 'friend']) for (const a of artWorn.filter(a => a.slot === sl)) await drawWear(a);
    x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(0, H - 26, W, 26); x.fillStyle = '#2e2552'; x.font = 'bold 15px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(`${p.name} · ${niceDay(today())}`, W / 2, H - 9);
    const data = cv.toDataURL('image/jpeg', 0.72);
    if (!still()) return; // she moved on: drop it quietly
    const before = S.pet.photos.slice();
    if (!addPhoto(S, data)) return toast('That photo was too big to keep.');
    if (!save()) { S.pet.photos = before; save(); return toast('There is no room for more photos on this device. Remove some in 💎 Treasures.'); }
    SFX.pop(); if (!calm()) { const fl = document.createElement('div'); fl.className = 'flash'; document.body.appendChild(fl); Timers.later(() => fl.remove(), 400); }
    render(); mochiSay('Say cheese! 📷'); showPhoto(0);
  } catch (e) { if (still()) toast("Couldn't make a photo on this device."); }
}
function showPhoto(k) {
  const u = S.pet.photos[k]; if (!u) return;
  modal(`<img src="${u}" alt="Photo of ${esc(S.pet.name)}" style="width:100%;border-radius:14px"><div class="row center" style="margin-top:10px"><button class="btn" data-m="down">⬇️ Download</button><button class="btn rose" data-m="del">🗑️ Remove</button><button class="btn ghost" data-m="x">Close</button></div>`, m => {
    if (m === 'down') { const a = document.createElement('a'); a.href = u; a.download = `${S.pet.name}-photo-${k + 1}.jpg`; document.body.appendChild(a); a.click(); a.remove(); }
    if (m === 'del') { const before = S.pet.photos.slice(); S.pet.photos.splice(k, 1); if (!save()) { S.pet.photos = before; toast("Couldn't save that change."); } render(); }
  });
}

// ---- Mochi in lessons: small, quiet and out of the way. Never speaks, never shows answers, never blocks. ----
function lessonMochi() {
  if (!S.settings.mochiInLessons || !hasMochiArt() || !L) return '';
  const first = L.i === 0 && !L.answered;
  return `<div class="lmochi" id="lmochi" aria-hidden="true">${mochiFigure(S.pet, first ? 'happy' : 'idle')}<span class="lsay" id="lsay">${first ? "Let's learn together!" : ''}</span></div>`;
}
function mochiReact(ok) {
  const el = $('#lmochi'); if (!el) return;
  el.innerHTML = `${mochiFigure(S.pet, ok ? 'happy' : 'curious')}<span class="lsay">${ok ? R.pick(['Yay!', 'You did it!', 'Great thinking!']) : 'We can learn together.'}</span>`;
}

// ---- Adventures: untimed puzzles with no lesson questions; first clear gives a find and +30 XP ----
function adventuresView(p) {
  const lit = lanternsLit(S);
  return `<p class="center caremsg">🏮 You've lit ${lit} lantern${lit === 1 ? '' : 's'}. Light more by passing levels to open new places!</p><div class="grid treats advgrid">${ADVENTURES.map(a => { const open = adventureOpen(S, a), done = p.quests.includes(a.id);
    return `<button class="card treat advcard ${open ? '' : 'locked'}" ${open ? `data-adv="${a.id}"` : 'disabled'} aria-label="${esc(a.name)}${open ? (done ? ', explored. Play again' : ', ready to explore') : `, light ${a.need} lanterns to open`}">${a.bg && ART_FILES.concat(MOCHI_FILES).includes(a.bg) ? `<img class="advbg" src="art/${a.bg}.${a.bg.startsWith('mochi/') ? 'svg' : 'webp'}" alt="" decoding="async">` : ''}<span class="te">${open ? a.e : '🔒'}</span>${esc(a.name)}<small>${open ? (done ? 'Explored ✓ · Play again' : 'New! Tap to explore') : `🏮 ${a.need} lanterns`}</small></button>`; }).join('')}</div>`;
}
function startAdventure(a) {
  const st = { id: a.id, stage: 'play', tries: 0 };
  if (a.puzzle === 'path') { st.stage = 'path'; }
  if (a.puzzle === 'find' || a.puzzle === 'path') { const spots = R.shuffle(Array.from({ length: 15 }, (_, k) => k)); st.items = spots.map((k, j) => ({ e: j < 3 ? a.look : R.pick(a.decoys), x: 30 + (k % 5) * 16, y: 26 + Math.floor(k / 5) * 25, found: false, target: j < 3 })); }
  if (a.puzzle === 'pairs') { st.cards = R.shuffle(a.icons.concat(a.icons)).map(e => ({ e, open: false, done: false })); st.flip = []; }
  if (a.puzzle === 'sequence') { st.seq = Array.from({ length: a.steps || 3 }, () => R.int(0, a.icons.length - 1)); st.pos = 0; st.showing = true; }
  return st;
}
function adventureView(p) {
  const a = ADVENTURES.find(z => z.id === M.adv.id), st = M.adv;
  const bg = a.bg ? `<img class="mbg" src="art/${a.bg}.${a.bg.startsWith('mochi/') ? 'svg' : 'webp'}" alt="" decoding="async">` : '';
  let area = '', msg = a.intro;
  if (st.stage === 'path') { msg = 'Which way should we go?'; area = `<div class="advchoice"><button class="btn" data-path="left">⬅️ The twisty path</button><button class="btn" data-path="right">The sunny path ➡️</button></div>`; }
  else if (st.stage === 'done') { msg = st.first ? `You found ${st.reward.e} ${st.reward.name}! (+${st.xp} friendship XP)` : 'What a fun adventure! Want to play again?'; area = `<div class="advchoice"><button class="btn" data-advagain="1">🔁 Play again</button><button class="btn ghost" data-mview="adventures">🗺️ Back to the map</button></div>`; }
  else if (a.puzzle === 'find' || a.puzzle === 'path') { const left = st.items.filter(i => i.target && !i.found).length; msg = `${a.intro.split('!')[0]}! ${left} to go.`;
    area = st.items.map((it, k) => it.found ? `<span class="advitem found" style="left:${it.x}%;top:${it.y}%" aria-hidden="true">✨</span>` : `<button class="advitem" data-item="${k}" style="left:${it.x}%;top:${it.y}%" aria-label="${it.target ? 'Hidden ' : ''}${esc(it.e)}">${it.e}</button>`).join(''); }
  else if (a.puzzle === 'pairs') { const left = st.cards.filter(c => !c.done).length / 2; msg = `Find the matching pairs. ${left} to go.`;
    area = `<div class="pairs">${st.cards.map((c, k) => `<button class="pcard ${c.open || c.done ? 'open' : ''}" data-card="${k}" ${c.done ? 'disabled' : ''} aria-label="${c.open || c.done ? esc(c.e) : 'Card ' + (k + 1)}">${c.open || c.done ? c.e : '❔'}</button>`).join('')}</div>`; }
  else if (a.puzzle === 'sequence') { msg = st.showing ? 'Watch the pattern…' : `Your turn! Tap ${st.pos + 1} of ${st.seq.length}.`;
    area = `<div class="seqrow">${a.icons.map((e, k) => `<button class="seqbtn" data-seq="${k}" ${st.showing ? 'disabled' : ''} aria-label="Crystal ${k + 1}: ${esc(e)}">${e}<b>${k + 1}</b></button>`).join('')}</div>${st.showing ? '' : '<div class="advchoice"><button class="btn ghost" data-seqshow="1">👀 Show me again</button></div>'}`; }
  const ctl = `<div class="carebox"><p class="caremsg">${esc(msg)}</p>${st.stage !== 'play' || a.puzzle === 'sequence' || a.puzzle === 'pairs' ? area : ''}</div>`;
  return `<div class="mlayout advlayout"><div class="mctl">${ctl}</div><div class="mscene"><div class="mroom advscene" id="stage">${bg}<div class="advmochi" aria-hidden="true">${mochiFigure(p, st.stage === 'done' ? 'happy' : 'curious')}</div>${st.stage === 'play' && (a.puzzle === 'find' || a.puzzle === 'path') ? area : ''}<div class="petsay" id="petsay" aria-live="polite">${esc(msg)}</div></div></div></div>`;
}
function playSequence() {
  const st = M.adv, a = ADVENTURES.find(z => z.id === st.id); st.showing = true; st.pos = 0; render();
  st.seq.forEach((k, j) => Timers.later(() => { const b = document.querySelector(`[data-seq="${k}"]`); if (b) { b.classList.add('lit'); SFX.pop(); Timers.later(() => b.classList.remove('lit'), 550); } }, 700 + j * 900));
  Timers.later(() => { st.showing = false; if (cur.screen === 'pet' && M.view === 'adv') render(); }, 700 + st.seq.length * 900);
}
function finishAdventure() {
  const r = claimAdventure(S, M.adv.id); if (!r.ok) return;
  syncScrapbook(S, today()); save(); SFX.win();
  Object.assign(M.adv, { stage: 'done', first: r.first, reward: r.reward, xp: r.xp }); render();
  speak(r.first ? `Hooray! We found the ${r.reward.name}!` : 'What a fun adventure!');
  if (r.first) burst(r.reward.e);
}
function advHandle(d, t) {
  const st = M.adv, a = ADVENTURES.find(z => z.id === st.id);
  if (d.path) { st.stage = 'play'; render(); speak(d.path === 'left' ? 'Ooh, twisty! Look closely.' : 'So sunny! Look closely.'); return true; }
  if (d.advagain) { M.adv = startAdventure(a); render(); if (a.puzzle === 'sequence') playSequence(); return true; }
  if (d.item !== undefined) { const it = st.items[+d.item]; if (!it || it.found) return true;
    if (!it.target) { SFX.tap(); mochiSay('Not that one. Keep looking!'); return true; }
    it.found = true; SFX.pop(); if (st.items.every(i => !i.target || i.found)) finishAdventure(); else render(); return true; }
  if (d.card !== undefined) { const k = +d.card, c = st.cards[k]; if (!c || c.done || c.open || st.flip.length >= 2) return true;
    c.open = true; st.flip.push(k); SFX.tap(); render();
    if (st.flip.length === 2) { const [x, y] = st.flip.map(i => st.cards[i]);
      Timers.later(() => { if (x.e === y.e) { x.done = y.done = true; SFX.good(); } x.open = y.open = false; st.flip = []; if (st.cards.every(c => c.done)) finishAdventure(); else if (cur.screen === 'pet') render(); }, 700); }
    return true; }
  if (d.seqshow) { playSequence(); return true; }
  if (d.seq !== undefined && !st.showing) { const k = +d.seq;
    if (k === st.seq[st.pos]) { st.pos++; SFX.pop(); t.classList.add('lit'); Timers.later(() => t.classList.remove('lit'), 300); if (st.pos >= st.seq.length) finishAdventure(); else { const say = $('#petsay'); if (say) say.textContent = `Your turn! Tap ${st.pos + 1} of ${st.seq.length}.`; } }
    else { SFX.tap(); st.pos = 0; mochiSay("Oops! Let's watch again."); Timers.later(playSequence, 900); }
    return true; }
  return false;
}
