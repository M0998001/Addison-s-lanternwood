// ---------- SHOP-02: saved outfits, favorites, take-all-off and themed sets (rules only, no DOM) ----------
// Nothing here buys anything or changes a price: sets are only ideas for putting owned pieces together, and every
// piece is still bought one at a time in the Boutique. Wearing a saved outfit or a set only puts on pieces she owns.
const OUTFIT_MAX = 6;
const OUTFIT_SETS = [
  { id: 'princess', e: '👸', name: 'Princess', items: ['tiara', 'pearls', 'tutu', 'heartaura'] },
  { id: 'space', e: '🚀', name: 'Space Explorer', items: ['astro', 'moth', 'stardust'] },
  { id: 'fairy', e: '🧚', name: 'Woodland Fairy', items: ['fcrown', 'daisychain', 'fwings', 'bfly', 'flowertrail'] },
  { id: 'hero', e: '🦸', name: 'Superhero', items: ['cape', 'shades', 'medal', 'sparkletrail'] },
  { id: 'winter', e: '⛄', name: 'Cozy Winter', items: ['beanie', 'scarf', 'sweater', 'snowsparkle'] },
  { id: 'pirate', e: '🏴‍☠️', name: 'Pirate', items: ['pirate', 'monocle', 'sscarf', 'chick'] },
  { id: 'rainy', e: '☔', name: 'Rainy Day', items: ['raincoat', 'rglasses', 'snail', 'bubbleaura'] },
];
const accById = id => PET_ACC.find(a => a.id === id) || null;
// A wear map with only pieces she owns, each in its own slot.
function ownedWear(state, wear) { const out = {}; for (const [slot, id] of Object.entries(wear || {})) { const a = accById(id); if (a && a.slot === slot && state.owned.acc.includes(id)) out[slot] = id; } return out; }
function outfitList(state) { return state.pet.outfits || (state.pet.outfits = []); }
// Saves what Mochi wears now (and the fur). Returns the outfit, or null when 6 are saved already.
function saveOutfit(state, name) {
  const list = outfitList(state); if (list.length >= OUTFIT_MAX) return null;
  const o = { name: String(name || `Outfit ${list.length + 1}`).trim().slice(0, 24) || `Outfit ${list.length + 1}`, wear: ownedWear(state, state.pet.wear), color: state.pet.color };
  list.push(o); return o;
}
// Puts on a saved outfit. Pieces she doesn't own (or a fur she doesn't have) are skipped and listed.
function wearOutfit(state, ix) {
  const o = outfitList(state)[ix]; if (!o) return null;
  const missing = Object.values(o.wear).filter(id => !state.owned.acc.includes(id));
  state.pet.wear = ownedWear(state, o.wear);
  if (o.color && state.owned.colors.includes(o.color)) state.pet.color = o.color;
  return { missing };
}
function renameOutfit(state, ix, name) { const o = outfitList(state)[ix], n = String(name || '').trim().slice(0, 24); if (!o || !n) return false; o.name = n; return true; }
function deleteOutfit(state, ix) { const list = outfitList(state); if (!list[ix]) return false; list.splice(ix, 1); return true; }
// Favorites: pieces she owns, marked with a star.
function toggleFavorite(state, id) {
  if (!state.owned.acc.includes(id)) return false;
  const f = state.pet.favorites || (state.pet.favorites = []), k = f.indexOf(id);
  if (k >= 0) f.splice(k, 1); else f.push(id); return true;
}
// Take everything off; returns what was worn so it can be put back (Undo).
function takeAllOff(state) { const was = Object.assign({}, state.pet.wear); state.pet.wear = {}; return was; }
function putBack(state, was) { state.pet.wear = ownedWear(state, was); return true; }
// A themed set: owned pieces go on (replacing those slots); the rest are listed so she knows what to look for.
function setStatus(state, setId) { const st = OUTFIT_SETS.find(s => s.id === setId); if (!st) return null; const own = st.items.filter(id => state.owned.acc.includes(id)); return { set: st, own, missing: st.items.filter(id => !own.includes(id)) }; }
function wearSet(state, setId) {
  const s = setStatus(state, setId); if (!s || !s.own.length) return s ? Object.assign(s, { ok: false }) : null;
  for (const id of s.own) state.pet.wear[accById(id).slot] = id;
  return Object.assign(s, { ok: true });
}
// Save validation (core.js normalize): outfits keep known pieces in their right slots and known furs; favorites keep owned pieces.
function normalizeOutfits(src, s, note) {
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  s.pet.outfits = [];
  if (Array.isArray(src.outfits)) {
    for (const o of src.outfits.slice(0, OUTFIT_MAX)) {
      if (!isObj(o) || typeof o.name !== 'string' || !isObj(o.wear)) { note('pet.outfits item invalid'); continue; }
      const wear = {}; for (const [slot, id] of Object.entries(o.wear)) { const a = accById(id); if (a && a.slot === slot) wear[slot] = id; else note(`pet.outfits wear.${slot} invalid`); }
      s.pet.outfits.push({ name: o.name.slice(0, 24) || 'Outfit', wear, color: PET_COLORS.some(c => c.id === o.color) ? o.color : 'mint' });
    }
    if (src.outfits.length > OUTFIT_MAX) note('pet.outfits too many');
  } else if (src.outfits !== undefined) note('pet.outfits invalid');
  s.pet.favorites = [];
  if (Array.isArray(src.favorites)) { for (const id of src.favorites) if (s.owned.acc.includes(id) && !s.pet.favorites.includes(id)) s.pet.favorites.push(id); else note('pet.favorites item invalid'); }
  else if (src.favorites !== undefined) note('pet.favorites invalid');
}
