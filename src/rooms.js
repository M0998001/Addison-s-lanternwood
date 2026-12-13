// ---------- HOME-01: decorating every room (rules only, no DOM) ----------
// Furniture can go in the bedroom, kitchen, bathroom, playroom and garden. Each owned piece is in at most one spot
// in the whole home; placing it somewhere new moves it (never a copy, never bought again). Walls, floors and themes
// are free looks. Saved rooms (up to 3 per room) remember a layout and look. Loading one only uses furniture Addison
// owns, moving it from wherever it is; nothing is ever lost.
// The bedroom keeps its original spots and save field (pet.room) so older versions still show it.
const DECO_ROOMS = ['bedroom', 'kitchen', 'bathroom', 'playroom', 'garden'];
const ROOM_SPOTS = {
  bedroom: ROOM_SLOTS,
  kitchen: [{ id: 'wallL', name: 'Top left wall', x: 13, y: 27, size: 10 }, { id: 'wallR', name: 'Right wall', x: 80, y: 30, size: 11 }, { id: 'floorR', name: 'Right corner', x: 88, y: 76, size: 15 }],
  bathroom: [{ id: 'wallL', name: 'Top left wall', x: 13, y: 27, size: 10 }, { id: 'wallR', name: 'Right wall', x: 80, y: 30, size: 11 }, { id: 'floorR', name: 'Right corner', x: 88, y: 76, size: 15 }],
  playroom: [{ id: 'wallL', name: 'Top left wall', x: 13, y: 27, size: 10 }, { id: 'wallR', name: 'Right wall', x: 80, y: 30, size: 11 }, { id: 'floorR', name: 'Right corner', x: 88, y: 76, size: 15 }],
  garden: [{ id: 'hillL', name: 'Left hill', x: 10, y: 52, size: 14 }, { id: 'hillR', name: 'Right hill', x: 89, y: 56, size: 14 }],
};
// Free looks for the four indoor rooms. ids are stored; colors live in styles.css (.wall-<id>, .floor-<id>).
const ROOM_WALLS = [['plain', 'Plain', '⬜'], ['sunny', 'Sunny', '🌞'], ['mint', 'Mint', '🍃'], ['lilac', 'Lilac', '💜'], ['sky', 'Sky', '☁️'], ['stripes', 'Candy stripes', '🍬'], ['dots', 'Polka dots', '🔵'], ['stars', 'Starry', '⭐']];
const ROOM_FLOORS = [['plain', 'Plain', '⬜'], ['wood', 'Wood', '🪵'], ['checks', 'Checks', '🏁'], ['rug', 'Cozy rug', '🧶'], ['tiles', 'Tiles', '🔷'], ['grassy', 'Grassy', '🌱']];
const ROOM_THEMES = [['sunnyday', 'Sunny Day', '🌻', 'sunny', 'wood'], ['starry', 'Starry Night', '🌙', 'stars', 'rug'], ['candy', 'Candy Shop', '🍭', 'stripes', 'checks'], ['ocean', 'Ocean', '🐳', 'sky', 'tiles'], ['forest', 'Forest', '🌲', 'mint', 'grassy'], ['classic', 'Just Mochi', '🏠', 'plain', 'plain']];
const ROOM_PRESET_MAX = 3;
const decoRoom = r => DECO_ROOMS.includes(r);
const lookRoom = r => decoRoom(r) && r !== 'garden';
// The spot map for a room ({spot: furniture id}); the bedroom's lives in pet.room.
function roomSpots(state, room) { const p = state.pet; if (room === 'bedroom') return p.room; p.rooms = p.rooms || {}; return p.rooms[room] || (p.rooms[room] = {}); }
// Where a piece of furniture is now: { room, spot } or null (put away).
function furnitureWhere(state, id) {
  for (const room of DECO_ROOMS) { const m = room === 'bedroom' ? state.pet.room : (state.pet.rooms || {})[room]; if (!m) continue; for (const [spot, v] of Object.entries(m)) if (v === id) return { room, spot }; }
  return null;
}
// Put a piece in a spot (moving it from wherever it was), or id null to put the spot's piece away.
function placeItem(state, room, spot, id) {
  if (!decoRoom(room) || !ROOM_SPOTS[room].some(s => s.id === spot)) return false;
  const m = roomSpots(state, room);
  if (id === null) { delete m[spot]; return true; }
  if (!state.owned.furniture.includes(id)) return false;
  const was = furnitureWhere(state, id); if (was) delete roomSpots(state, was.room)[was.spot];
  m[spot] = id; return true;
}
function roomLook(state, room) { const l = (state.pet.looks || {})[room] || {}; return { wall: l.wall || 'plain', floor: l.floor || 'plain' }; }
function setRoomLook(state, room, { wall, floor } = {}) {
  if (!lookRoom(room)) return false;
  if (wall !== undefined && !ROOM_WALLS.some(w => w[0] === wall)) return false;
  if (floor !== undefined && !ROOM_FLOORS.some(f => f[0] === floor)) return false;
  const looks = state.pet.looks || (state.pet.looks = {}), cur = roomLook(state, room);
  looks[room] = { wall: wall === undefined ? cur.wall : wall, floor: floor === undefined ? cur.floor : floor };
  if (looks[room].wall === 'plain' && looks[room].floor === 'plain') delete looks[room];
  return true;
}
function applyTheme(state, room, id) { const t = ROOM_THEMES.find(x => x[0] === id); return !!t && setRoomLook(state, room, { wall: t[3], floor: t[4] }); }
function roomPresets(state, room) { const all = state.pet.roomPresets || (state.pet.roomPresets = {}); return all[room] || (all[room] = []); }
// Saves the room as it is now. Returns the new preset, or null when the room already has 3 saved (or isn't decoratable).
function saveRoomPreset(state, room, name) {
  if (!decoRoom(room)) return null; const list = roomPresets(state, room); if (list.length >= ROOM_PRESET_MAX) return null;
  const look = roomLook(state, room), pr = { name: String(name || `Room ${list.length + 1}`).slice(0, 24), slots: Object.assign({}, roomSpots(state, room)) };
  if (lookRoom(room)) Object.assign(pr, look);
  list.push(pr); return pr;
}
// Loads a saved room: furniture she still owns moves here (from anywhere); spots whose piece is gone stay empty.
function loadRoomPreset(state, room, ix) {
  const pr = roomPresets(state, room)[ix]; if (!pr) return false;
  const m = roomSpots(state, room); for (const k of Object.keys(m)) delete m[k];
  for (const [spot, id] of Object.entries(pr.slots)) if (state.owned.furniture.includes(id)) placeItem(state, room, spot, id);
  if (lookRoom(room)) setRoomLook(state, room, { wall: pr.wall || 'plain', floor: pr.floor || 'plain' });
  return true;
}
function deleteRoomPreset(state, room, ix) { const list = roomPresets(state, room); if (!list[ix]) return false; list.splice(ix, 1); return true; }
function renameRoomPreset(state, room, ix, name) { const pr = roomPresets(state, room)[ix]; const n = String(name || '').trim().slice(0, 24); if (!pr || !n) return false; pr.name = n; return true; }
// Validation for normalize (core.js): rebuilds rooms/looks/presets from a loaded save, dropping anything not owned,
// unknown or placed twice (the bedroom, then the other rooms in order, keep the first copy). Calls note() for issues.
function normalizeRooms(src, s, note) {
  const own = s.owned.furniture, used = new Set(Object.values(s.pet.room));
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  s.pet.rooms = {};
  if (isObj(src.rooms)) for (const room of DECO_ROOMS.slice(1)) {
    const m = src.rooms[room]; if (m === undefined) continue; if (!isObj(m)) { note(`pet.rooms.${room} invalid`); continue; }
    const out = {};
    for (const sp of ROOM_SPOTS[room]) { const id = m[sp.id]; if (id === undefined || id === null) continue; if (own.includes(id) && !used.has(id)) { out[sp.id] = id; used.add(id); } else note(`pet.rooms.${room}.${sp.id} invalid`); }
    if (Object.keys(out).length) s.pet.rooms[room] = out;
  } else if (src.rooms !== undefined) note('pet.rooms invalid');
  s.pet.looks = {};
  if (isObj(src.looks)) for (const room of DECO_ROOMS.filter(lookRoom)) {
    const l = src.looks[room]; if (l === undefined) continue;
    if (isObj(l) && ROOM_WALLS.some(w => w[0] === l.wall) && ROOM_FLOORS.some(f => f[0] === l.floor)) s.pet.looks[room] = { wall: l.wall, floor: l.floor }; else note(`pet.looks.${room} invalid`);
  } else if (src.looks !== undefined) note('pet.looks invalid');
  s.pet.roomPresets = {};
  if (isObj(src.roomPresets)) for (const room of DECO_ROOMS) {
    const list = src.roomPresets[room]; if (list === undefined) continue; if (!Array.isArray(list)) { note(`pet.roomPresets.${room} invalid`); continue; }
    const out = [];
    for (const pr of list.slice(0, ROOM_PRESET_MAX)) {
      if (!isObj(pr) || typeof pr.name !== 'string' || !isObj(pr.slots)) { note(`pet.roomPresets.${room} item invalid`); continue; }
      const slots = {}; for (const sp of ROOM_SPOTS[room]) { const id = pr.slots[sp.id]; if (typeof id === 'string' && MOCHI_FURNITURE.some(f => f.id === id)) slots[sp.id] = id; }
      const o = { name: pr.name.slice(0, 24), slots };
      if (lookRoom(room)) { o.wall = ROOM_WALLS.some(w => w[0] === pr.wall) ? pr.wall : 'plain'; o.floor = ROOM_FLOORS.some(f => f[0] === pr.floor) ? pr.floor : 'plain'; }
      out.push(o);
    }
    if (list.length > ROOM_PRESET_MAX) note(`pet.roomPresets.${room} too many`);
    if (out.length) s.pet.roomPresets[room] = out;
  } else if (src.roomPresets !== undefined) note('pet.roomPresets invalid');
}
// What tapping a placed piece does (outside decorating). Every piece does something.
const FURNITURE_TAP = {
  lamp: 'light', mushlamp: 'light', bed: 'nap', sofa: 'cuddle', mirror: 'mirror', bookshelf: 'book', fountain: 'splash', plant: 'water', playhouse: 'peek',
};
// The room's own built-in furniture (drawn in its picture), and what it opens.
const ROOM_FIXTURES = {
  bedroom: { name: 'Bed', act: 'nap', x: 4, y: 48, w: 29, h: 24 },
  kitchen: { name: 'Cupboard', act: 'cupboard', x: 3, y: 42, w: 28, h: 28 },
  bathroom: { name: 'Bathtub', act: 'tub', x: 3, y: 46, w: 30, h: 24 },
  playroom: { name: 'Toy box', act: 'toybox', x: 3, y: 44, w: 24, h: 26 },
};
