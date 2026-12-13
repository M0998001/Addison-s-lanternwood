// ---------- CORE: state schema, migration, validation, persistence, rewards ----------
// No DOM access here: everything in this file is exercised directly by tests/unit.

const SCHEMA_VERSION = 2;
const KEYS = {
  save: 'lanternwood_save_v1',            // primary save (key name kept from v1 so rollback keeps working)
  lastGood: 'lanternwood_save_lastgood',  // previous successfully written save
  lesson: 'lanternwood_lesson_v1',        // unfinished lesson (exact questions, position and answers)
  preMigration: 'lanternwood_save_premigration_v1', // untouched copy of a v1 save, written once before first v2 write
  preImport: 'lanternwood_save_preimport', // state just before the latest backup import (for "Undo import")
  preMochi: 'lanternwood_save_premochi',   // untouched copy written once before the Mochi friendship update
  corruptPrefix: 'lanternwood_corrupt_',   // quarantined unreadable saves, never deleted automatically
};
const HISTORY_MAX = 300;
const REWARDED_MAX = 50;
const BACKUP_MAX_BYTES = 2 * 1024 * 1024;
const GALLERY_MAX = 12;
const GALLERY_ITEM_MAX = 400000;

// One day-key format everywhere: local calendar date, unpadded "YYYY-M-D" (what every build has written).
// normDay accepts padded or unpadded keys ("2027-01-03" → "2027-1-3") and returns null for anything else.
function today(d = new Date()) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
// Daily log fields: learn/play (ticket games)/other, Mochi care and Mochi play time (seconds), lesson counts.
const DAILY_FIELDS = ['learn', 'play', 'other', 'petcare', 'petplay', 'lessons', 'q', 'first', 'hinted'];
function normDay(s) {
  const m = typeof s === 'string' && /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s); if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${mo}-${d}`;
}

function emptyStats() {
  const bySubj = {}; SUBJECT_KEYS.forEach(k => bySubj[k] = { lessons: 0, questions: 0, correct: 0, passed: 0 });
  return { lessons: 0, questions: 0, correct: 0, passed: 0, perfect: 0, hinted: 0, firstOk: 0, firstQ: 0, bySubj, reconstructed: false, capped: false, since: Date.now() };
}
function freshState() {
  const prog = {}; SUBJECT_KEYS.forEach(k => prog[k] = { unlocked: 1, best: {} });
  return {
    v: SCHEMA_VERSION, name: 'Addison', coins: 0, tickets: 0, totalCoins: 0, prog, history: [],
    stats: emptyStats(), rewarded: [], skills: {}, daily: {}, assignment: null, seenTeach: [], trackingSince: Date.now(),
    owned: { games: [], acc: [], colors: ['mint'], sky: [], toys: ['pinecone'], furniture: [] }, inv: { food: {}, village: {} },
    pet: { name: 'Mochi', color: 'mint', wear: {}, hearts: 3, lastTick: Date.now(), fedCount: 0,
      xp: 0, activeForm: null, care: Object.assign({}, CARE_START), daily: null, masteryXp: [], room: {}, rooms: {}, looks: {}, roomPresets: {}, outfits: [], favorites: [], seenForm: 0, scrapbook: {}, garden: Array(6).fill(null), picked: 0, photos: [], games: {}, quests: [], relics: [], companion: null, recipes: [], cooked: 0, mochiV: 1 },
    stickers: {}, trophies: [], village: { plots: Array(12).fill(null) }, gallery: [], bestGame: {},
    settings: { pin: null, limit: 0, rate: 0.9, music: true, musicVol: 0.5, track: 'lullaby', lessonMusic: 'quiet', gameMusic: true, sfx: true, sfxVol: 0.8, autoRead: false, voice: '',
      teach: 'first', mochiInLessons: true, mochiVoice: true, reviewOn: true, reviewDays: [1, 3, 7], gameLimit: 0, calm: false, relaxedGames: false, readAnswers: 'all', gameVoice: true, hints: true },
    time: { day: today(), sec: 0 }, updated: Date.now()
  };
}

// Rebuild permanent totals from the (possibly capped) v1 history. Never invents lessons that are not in history.
function statsFromHistory(history) {
  const st = emptyStats();
  for (const h of history) {
    const b = st.bySubj[h.subj]; if (!b) continue;
    st.lessons++; st.questions += 10; st.correct += h.score; if (h.score >= 8) st.passed++; if (h.score === 10) st.perfect++;
    b.lessons++; b.questions += 10; b.correct += h.score; if (h.score >= 8) b.passed++;
  }
  st.reconstructed = history.length > 0;
  st.capped = history.length >= HISTORY_MAX; // older lessons may be missing from v1 history
  st.since = history.length ? Math.min(...history.map(h => h.t)) : Date.now();
  return st;
}

// ---- Migrations: each step takes a plain object of version N and returns version N+1 ----
const MIGRATIONS = {
  1: s => { // v1 -> v2: permanent statistics, reward ledger, all settings present
    s = Object.assign({}, s);
    s.stats = statsFromHistory(Array.isArray(s.history) ? s.history.filter(h => h && typeof h === 'object' && SUBJECT_KEYS.includes(h.subj) && Number.isInteger(h.score)) : []);
    s.rewarded = [];
    s.v = 2; return s;
  },
};
function migrate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Save is not an object');
  let s = raw; let v = Number.isInteger(s.v) ? s.v : 1;
  if (v > SCHEMA_VERSION) throw new Error(`Save is from a newer version (v${v})`);
  while (v < SCHEMA_VERSION) { s = MIGRATIONS[v](s); v++; }
  return s;
}

// ---- Validation / normalization ----
// normalize(obj, {strict}) builds a brand-new, fully-typed state from untrusted input.
// Returns {state, issues}. Structural problems (missing progress, wrong types at the top) throw.
// strict=true is used for imports: any issue means the import is rejected.
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const ownKeys = o => isObj(o) ? Object.keys(o).filter(k => k !== '__proto__' && k !== 'constructor' && k !== 'prototype') : [];
function normalize(input, { strict = false } = {}) {
  const issues = [];
  const note = (m) => issues.push(m);
  if (!isObj(input)) throw new Error('Save is not an object');
  if (!isObj(input.prog)) throw new Error('Save has no progress data');
  const F = freshState();
  const int = (v, min, max, def, label) => { if (Number.isInteger(v) && v >= min && v <= max) return v; if (v !== undefined) note(`${label} out of range`); return def; };
  const num = (v, min, max, def, label) => { if (typeof v === 'number' && isFinite(v) && v >= min && v <= max) return v; if (v !== undefined) note(`${label} invalid`); return def; };
  const bool = (v, def, label) => { if (typeof v === 'boolean') return v; if (v !== undefined) note(`${label} invalid`); return def; };
  const str = (v, max, def, label) => { if (typeof v === 'string' && v.length <= max) return v; if (v !== undefined) note(`${label} invalid`); return def; };
  const idList = (arr, valid, label, max = 500) => { if (arr === undefined) return []; if (!Array.isArray(arr) || arr.length > max) { note(`${label} invalid`); return []; } const out = []; for (const x of arr) { if (valid.includes(x) && !out.includes(x)) out.push(x); else note(`${label}: unknown "${String(x).slice(0, 20)}"`); } return out; };
  const countMap = (m, valid, label, max = 9999) => { const out = {}; if (m === undefined) return out; if (!isObj(m)) { note(`${label} invalid`); return out; } for (const k of ownKeys(m)) { if (!valid.includes(k)) { note(`${label}: unknown "${k.slice(0, 20)}"`); continue; } const v = m[k]; if (Number.isInteger(v) && v >= 0 && v <= max) { if (v > 0) out[k] = v; } else note(`${label}.${k} invalid`); } return out; };

  const s = freshState();
  s.v = SCHEMA_VERSION;
  s.name = str(input.name, 30, F.name, 'name').trim() || F.name;
  s.coins = int(input.coins, 0, 1e7, 0, 'coins');
  s.tickets = int(input.tickets, 0, 1e5, 0, 'tickets');
  s.totalCoins = int(input.totalCoins, 0, 1e9, 0, 'totalCoins');
  for (const k of SUBJECT_KEYS) {
    const p = input.prog[k];
    if (p === undefined) { s.prog[k] = { unlocked: 1, best: {} }; continue; } // subjects added later start fresh
    if (!isObj(p)) { note(`prog.${k} invalid`); continue; }
    s.prog[k] = { unlocked: int(p.unlocked, 1, 10, 1, `prog.${k}.unlocked`), best: {} };
    if (p.best !== undefined && !isObj(p.best)) note(`prog.${k}.best invalid`);
    for (const lv of ownKeys(p.best)) { const n = Number(lv); if (Number.isInteger(n) && n >= 1 && n <= 10 && String(n) === lv) { const sc = p.best[lv]; if (Number.isInteger(sc) && sc >= 0 && sc <= 10) s.prog[k].best[lv] = sc; else note(`prog.${k}.best.${lv} invalid`); } else note(`prog.${k}.best key invalid`); }
  }
  for (const k of ownKeys(input.prog)) if (!SUBJECT_KEYS.includes(k)) note(`prog: unknown subject "${k.slice(0, 20)}"`);
  // history (bounded)
  if (input.history !== undefined && !Array.isArray(input.history)) note('history invalid');
  const hist = Array.isArray(input.history) ? input.history : [];
  if (hist.length > HISTORY_MAX) note('history too long');
  s.history = [];
  for (const h of hist.slice(0, HISTORY_MAX)) {
    if (isObj(h) && typeof h.t === 'number' && isFinite(h.t) && SUBJECT_KEYS.includes(h.subj) && Number.isInteger(h.lvl) && h.lvl >= 1 && h.lvl <= 10 && Number.isInteger(h.score) && h.score >= 0 && h.score <= 10 && Number.isInteger(h.coins) && h.coins >= 0 && h.coins <= 1000)
      s.history.push({ t: h.t, subj: h.subj, lvl: h.lvl, score: h.score, coins: h.coins });
    else note('history entry invalid');
  }
  // permanent stats
  const st = input.stats;
  if (st === undefined) { note('stats missing'); s.stats = statsFromHistory(s.history); }
  else if (!isObj(st)) { note('stats invalid'); s.stats = statsFromHistory(s.history); }
  else {
    const n = (v, l) => int(v, 0, 1e8, 0, `stats.${l}`);
    s.stats = { lessons: n(st.lessons, 'lessons'), questions: n(st.questions, 'questions'), correct: n(st.correct, 'correct'), passed: n(st.passed, 'passed'), perfect: n(st.perfect, 'perfect'), hinted: n(st.hinted, 'hinted'), firstOk: n(st.firstOk, 'firstOk'), firstQ: n(st.firstQ, 'firstQ'), bySubj: {}, reconstructed: bool(st.reconstructed, false, 'stats.reconstructed'), capped: bool(st.capped, false, 'stats.capped'), since: num(st.since, 0, 1e14, Date.now(), 'stats.since') };
    if (s.stats.correct > s.stats.questions) { note('stats.correct > questions'); s.stats.correct = s.stats.questions; }
    for (const k of SUBJECT_KEYS) { const b = isObj(st.bySubj) ? st.bySubj[k] : undefined; const bb = isObj(b) ? b : {}; s.stats.bySubj[k] = { lessons: n(bb.lessons, k), questions: n(bb.questions, k), correct: n(bb.correct, k), passed: n(bb.passed, k) }; if (s.stats.bySubj[k].correct > s.stats.bySubj[k].questions) { note(`stats.${k} correct > questions`); s.stats.bySubj[k].correct = s.stats.bySubj[k].questions; } }
  }
  s.rewarded = Array.isArray(input.rewarded) ? input.rewarded.filter(x => typeof x === 'string' && x.length <= 40).slice(-REWARDED_MAX) : (input.rewarded === undefined ? [] : (note('rewarded invalid'), []));
  // ownership
  const o = isObj(input.owned) ? input.owned : (input.owned === undefined ? {} : (note('owned invalid'), {}));
  s.owned.games = idList(o.games, GAMES.map(g => g.id), 'owned.games');
  s.owned.acc = idList(o.acc, PET_ACC.map(a => a.id), 'owned.acc');
  s.owned.toys = o.toys === undefined ? ['pinecone'] : idList(o.toys, MOCHI_TOYS.map(t => t.id), 'owned.toys'); if (!s.owned.toys.includes('pinecone')) s.owned.toys.unshift('pinecone');
  s.owned.furniture = o.furniture === undefined ? [] : idList(o.furniture, MOCHI_FURNITURE.map(t => t.id), 'owned.furniture');
  s.owned.colors = idList(o.colors, PET_COLORS.map(c => c.id), 'owned.colors'); if (!s.owned.colors.includes('mint')) s.owned.colors.unshift('mint');
  s.owned.sky = idList(o.sky, SKY.map(k => k.id), 'owned.sky');
  const inv = isObj(input.inv) ? input.inv : (input.inv === undefined ? {} : (note('inv invalid'), {}));
  s.inv.food = countMap(inv.food, PET_FOOD.map(f => f.id), 'inv.food');
  s.inv.village = countMap(inv.village, VILLAGE.map(v => v.id), 'inv.village');
  // pet
  const p = isObj(input.pet) ? input.pet : (input.pet === undefined ? {} : (note('pet invalid'), {}));
  s.pet.name = (str(p.name, 20, F.pet.name, 'pet.name').trim() || F.pet.name);
  s.pet.color = s.owned.colors.includes(p.color) ? p.color : (p.color !== undefined && note('pet.color invalid'), 'mint');
  s.pet.hearts = int(p.hearts, 0, 5, 3, 'pet.hearts');
  s.pet.lastTick = num(p.lastTick, 0, 1e14, Date.now(), 'pet.lastTick');
  s.pet.fedCount = int(p.fedCount, 0, 1e7, 0, 'pet.fedCount');
  // Mochi friendship (additive). hearts/lastTick above are kept only so older builds still open the save.
  s.pet.xp = int(p.xp, 0, PET_XP_MAX, 0, 'pet.xp');
  s.pet.activeForm = p.activeForm === null || p.activeForm === undefined ? null : (PET_FORMS.some(f => f.id === p.activeForm) && unlockedForms(s.pet.xp).some(f => f.id === p.activeForm) ? p.activeForm : (note('pet.activeForm invalid'), null));
  const pc = isObj(p.care) ? p.care : (p.care !== undefined && note('pet.care invalid'), {});
  s.pet.care = {}; for (const k of CARE_KEYS) s.pet.care[k] = int(pc[k], CARE_FLOOR, CARE_MAX, CARE_START[k], `pet.care.${k}`);
  s.pet.daily = null;
  if (isObj(p.daily) && normDay(p.daily.day)) {
    const counts = {}; if (isObj(p.daily.counts)) for (const k of Object.keys(CARE_ACTIONS)) { const v = p.daily.counts[k]; if (Number.isInteger(v) && v >= 0 && v <= 9999) counts[k] = v; else if (v !== undefined) note(`pet.daily.counts.${k} invalid`); }
    s.pet.daily = { day: normDay(p.daily.day), xp: int(p.daily.xp, 0, CARE_XP_DAILY_CAP, 0, 'pet.daily.xp'), counts };
  } else if (p.daily !== undefined && p.daily !== null) note('pet.daily invalid');
  s.pet.masteryXp = Array.isArray(p.masteryXp) ? [...new Set(p.masteryXp.filter(id => typeof id === 'string' && id.length <= 40))].slice(0, 500) : (p.masteryXp !== undefined && note('pet.masteryXp invalid'), []);
  s.pet.room = {};
  if (isObj(p.room)) for (const sl of ROOM_SLOTS) { const id = p.room[sl.id]; if (id === undefined || id === null) continue; if (s.owned.furniture.includes(id) && !Object.values(s.pet.room).includes(id)) s.pet.room[sl.id] = id; else note(`pet.room.${sl.id} invalid`); }
  else if (p.room !== undefined) note('pet.room invalid');
  normalizeRooms(p, s, note); // HOME-01: the other rooms, walls/floors and saved rooms (optional fields)
  s.pet.quests = idList(p.quests, ADVENTURES.map(a => a.id), 'pet.quests');
  s.pet.relics = idList(p.relics, Object.keys(MOCHI_RELICS), 'pet.relics');
  s.pet.recipes = idList(p.recipes, RECIPES.map(r => r.id), 'pet.recipes');
  s.pet.cooked = int(p.cooked, 0, 1e6, 0, 'pet.cooked');
  // Playroom game records (2.1): { [game]: { [mode]: {done, best, time, shots} } }
  s.pet.games = {};
  if (p.games !== undefined) {
    if (!isObj(p.games)) note('pet.games invalid');
    else for (const g of ownKeys(p.games)) {
      if (!PLAY_GAME_IDS.includes(g) || !isObj(p.games[g])) { note(`pet.games.${g} invalid`); continue; }
      for (const m of ownKeys(p.games[g])) {
        const r = p.games[g][m]; if (!PLAY_MODE_IDS.includes(m) || !isObj(r)) { note(`pet.games.${g}.${m} invalid`); continue; }
        (s.pet.games[g] || (s.pet.games[g] = {}))[m] = { done: int(r.done, 0, 1e6, 0, 'games.done'), best: int(r.best, 0, 1e6, 0, 'games.best'), time: int(r.time, 0, 1e7, 0, 'games.time'), shots: int(r.shots, 0, 1e6, 0, 'games.shots') };
      }
    }
  }
  s.pet.companion = p.companion === null || p.companion === undefined ? null : (MOCHI_COMPANIONS.some(c => c.id === p.companion) ? p.companion : (note('pet.companion invalid'), null));
  const dayRe = /^\d{4}-\d{1,2}-\d{1,2}$/, ms = milestoneIds();
  s.pet.scrapbook = {};
  if (isObj(p.scrapbook)) for (const [k, v] of Object.entries(p.scrapbook)) { if (ms.includes(k) && dayRe.test(v) && normDay(v)) s.pet.scrapbook[k] = normDay(v); else note(`pet.scrapbook.${k} invalid`); }
  else if (p.scrapbook !== undefined) note('pet.scrapbook invalid');
  s.pet.garden = Array(GARDEN_PLOTS).fill(null);
  if (Array.isArray(p.garden)) p.garden.slice(0, GARDEN_PLOTS).forEach((pl, i) => { if (pl === null) return; if (isObj(pl) && GARDEN_FLOWERS.some(f => f.id === pl.f) && Number.isInteger(pl.w) && pl.w >= 0 && pl.w <= GARDEN_GROW) s.pet.garden[i] = { f: pl.f, w: pl.w }; else note(`pet.garden.${i} invalid`); });
  else if (p.garden !== undefined) note('pet.garden invalid');
  s.pet.picked = int(p.picked, 0, 9999, 0, 'pet.picked');
  s.pet.photos = Array.isArray(p.photos) ? p.photos.filter(u => validPhoto(u) || (note('pet.photos item invalid'), false)).slice(0, PHOTO_MAX) : (p.photos !== undefined && note('pet.photos invalid'), []);
  s.pet.seenForm = int(p.seenForm, 0, PET_FORMS.length - 1, p.mochiV === 1 ? 0 : unlockedForms(s.pet.xp).length - 1, 'pet.seenForm');
  // One-time welcome gift for saves made before Mochi's update (marker stops it from ever repeating).
  if (p.mochiV === 1) s.pet.mochiV = 1;
  else { if (p.mochiV !== undefined) note('pet.mochiV invalid'); s.pet.xp = Math.min(PET_XP_MAX, s.pet.xp + legacyPetXp(s.stats.lessons, s.pet.fedCount)); s.pet.mochiV = 1; }
  s.pet.wear = {};
  if (p.wear !== undefined && !isObj(p.wear)) note('pet.wear invalid');
  for (const slot of PET_SLOTS) { const id = isObj(p.wear) ? p.wear[slot] : null; if (id === null || id === undefined) continue; const a = PET_ACC.find(x => x.id === id); if (a && a.slot === slot && s.owned.acc.includes(id)) s.pet.wear[slot] = id; else note(`pet.wear.${slot} invalid`); }
  normalizeOutfits(p, s, note); // SHOP-02: saved outfits and favorites (optional fields)
  // collections
  s.stickers = countMap(input.stickers, STICKERS.map(x => x[0]), 'stickers');
  s.trophies = idList(input.trophies, TROPHIES.map(t => t.id), 'trophies');
  const plots = isObj(input.village) ? input.village.plots : undefined;
  if (plots !== undefined && (!Array.isArray(plots) || plots.length !== 12)) note('village.plots invalid');
  s.village.plots = Array.from({ length: 12 }, (_, i) => { const id = Array.isArray(plots) ? plots[i] : null; if (id === null || id === undefined) return null; if (VILLAGE.some(v => v.id === id)) return id; note('village plot invalid'); return null; });
  if (input.gallery !== undefined && !Array.isArray(input.gallery)) note('gallery invalid');
  s.gallery = (Array.isArray(input.gallery) ? input.gallery : []).filter((g, i) => { const ok = i < GALLERY_MAX && typeof g === 'string' && g.length <= GALLERY_ITEM_MAX && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(g); if (!ok) note('gallery item invalid'); return ok; });
  s.bestGame = countMap(input.bestGame, GAMES.map(g => g.id), 'bestGame', 1e6);
  // settings
  const t = isObj(input.settings) ? input.settings : (input.settings === undefined ? {} : (note('settings invalid'), {}));
  const D = F.settings;
  s.settings = {
    pin: (t.pin === null || t.pin === undefined) ? null : (typeof t.pin === 'string' && /^\d{4}$/.test(t.pin) ? t.pin : (note('settings.pin invalid'), null)),
    limit: int(t.limit, 0, 240, D.limit, 'settings.limit'),
    rate: num(t.rate, 0.5, 1.5, D.rate, 'settings.rate'),
    music: bool(t.music, D.music, 'settings.music'), musicVol: num(t.musicVol, 0, 1, D.musicVol, 'settings.musicVol'),
    track: TRACK_IDS.includes(t.track) ? t.track : (t.track !== undefined && note('settings.track invalid'), D.track),
    lessonMusic: ['normal', 'quiet', 'off'].includes(t.lessonMusic) ? t.lessonMusic : (t.lessonMusic !== undefined && note('settings.lessonMusic invalid'), D.lessonMusic),
    gameMusic: bool(t.gameMusic, D.gameMusic, 'settings.gameMusic'), sfx: bool(t.sfx, D.sfx, 'settings.sfx'), sfxVol: num(t.sfxVol, 0, 1, D.sfxVol, 'settings.sfxVol'),
    autoRead: bool(t.autoRead, D.autoRead, 'settings.autoRead'), voice: str(t.voice, 120, '', 'settings.voice'),
    teach: ['first', 'always', 'off'].includes(t.teach) ? t.teach : (t.teach !== undefined && note('settings.teach invalid'), D.teach),
    mochiInLessons: bool(t.mochiInLessons, D.mochiInLessons, 'settings.mochiInLessons'), mochiVoice: bool(t.mochiVoice, D.mochiVoice, 'settings.mochiVoice'),
    reviewOn: bool(t.reviewOn, D.reviewOn, 'settings.reviewOn'),
    reviewDays: t.reviewDays === undefined ? D.reviewDays.slice() : (Array.isArray(t.reviewDays) && t.reviewDays.length >= 1 && t.reviewDays.length <= 5 && t.reviewDays.every((d, i) => Number.isInteger(d) && d >= 1 && d <= 90 && (i === 0 || d > t.reviewDays[i - 1])) ? t.reviewDays.slice() : (note('settings.reviewDays invalid'), D.reviewDays.slice())),
    gameLimit: int(t.gameLimit, 0, 240, D.gameLimit, 'settings.gameLimit'),
    calm: bool(t.calm, D.calm, 'settings.calm'), relaxedGames: bool(t.relaxedGames, D.relaxedGames, 'settings.relaxedGames'),
    readAnswers: ['all', 'smart'].includes(t.readAnswers) ? t.readAnswers : (t.readAnswers !== undefined && note('settings.readAnswers invalid'), D.readAnswers),
    gameVoice: bool(t.gameVoice, D.gameVoice, 'settings.gameVoice'), hints: bool(t.hints, D.hints, 'settings.hints'),
  };
  // Phase 2 additions (optional): skills, daily log, assignment, teaching intros seen
  s.skills = {};
  if (input.skills !== undefined && !isObj(input.skills)) note('skills invalid');
  const sk = ownKeys(input.skills);
  if (sk.length > 400) note('too many skills');
  for (const id of sk.slice(0, 400)) {
    const k = input.skills[id];
    if (!/^[a-z]+\.[A-Za-z0-9]+$/.test(id) || id.length > 40 || !isObj(k)) { note('skill invalid'); continue; }
    const ki = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : (note(`skills.${id} invalid`), 0);
    const recent = typeof k.recent === 'string' && /^[01h]{0,10}$/.test(k.recent) ? k.recent : (note(`skills.${id}.recent invalid`), '');
    s.skills[id] = { n: ki(k.n, 1e7), ok: ki(k.ok, 1e7), hinted: ki(k.hinted, 1e7), recent, last: ki(k.last, 1e14), mastered: ki(k.mastered, 1e14), stage: ki(k.stage, 10), due: ki(k.due, 1e14) };
    if (s.skills[id].ok > s.skills[id].n) { note(`skills.${id} ok > n`); s.skills[id].ok = s.skills[id].n; }
  }
  s.daily = {};
  if (input.daily !== undefined && !isObj(input.daily)) note('daily invalid');
  const dk = ownKeys(input.daily);
  if (dk.length > 400) note('daily too long');
  for (const day of dk.slice(-400)) {
    const d = input.daily[day];
    const key = normDay(day);
    if (!key || !isObj(d)) { note('daily entry invalid'); continue; }
    const out = {}; for (const f of DAILY_FIELDS) { const v = d[f] === undefined ? 0 : d[f]; out[f] = Number.isInteger(v) && v >= 0 && v <= 1e6 ? v : (note(`daily.${f} invalid`), 0); }
    // a padded and an unpadded key for the same day merge (largest value per field, so nothing is double-counted)
    s.daily[key] = s.daily[key] ? Object.fromEntries(DAILY_FIELDS.map(f => [f, Math.max(s.daily[key][f], out[f])])) : out;
  }
  const as = input.assignment;
  s.assignment = (as === null || as === undefined) ? null : (isObj(as) && SUBJECT_KEYS.includes(as.subj) && Number.isInteger(as.lvl) && as.lvl >= 1 && as.lvl <= 10
    ? { subj: as.subj, lvl: as.lvl, set: num(as.set, 0, 1e14, Date.now(), 'assignment.set'), doneDay: normDay(as.doneDay) }
    : (note('assignment invalid'), null));
  s.seenTeach = input.seenTeach === undefined ? [] : (Array.isArray(input.seenTeach) && input.seenTeach.length <= 100 && input.seenTeach.every(x => typeof x === 'string' && x.length <= 40) ? input.seenTeach.slice() : (note('seenTeach invalid'), []));
  s.trackingSince = num(input.trackingSince, 0, 1e14, Date.now(), 'trackingSince');
  const tm = isObj(input.time) ? input.time : {};
  s.time = { day: normDay(tm.day) || today(), sec: int(tm.sec, 0, 200000, 0, 'time.sec') };
  s.updated = num(input.updated, 0, 1e14, Date.now(), 'updated');
  if (strict && issues.length) return { state: null, issues };
  return { state: s, issues };
}

// Load = migrate then normalize (lenient: own data from this device).
function loadFromRaw(raw) {
  const obj = JSON.parse(raw);
  const fromVersion = Number.isInteger(obj && obj.v) ? obj.v : 1;
  const { state, issues } = normalize(migrate(obj));
  return { state, issues, fromVersion };
}

// ---- Persistence over a Storage-like object (localStorage in the app, a fake in tests) ----
function createStore(storage) {
  const st = {
    available: true, lastError: null,
    get(k) { try { return storage.getItem(k); } catch (e) { st.available = false; return null; } },
    set(k, v) { storage.setItem(k, v); },
    del(k) { try { storage.removeItem(k); } catch (e) { } },
    quarantine(raw, why) {
      if (raw == null) return null;
      const key = KEYS.corruptPrefix + Date.now();
      try { const keys = []; for (let i = 0; i < storage.length; i++) keys.push(storage.key(i)); if (keys.some(k => k && k.startsWith(KEYS.corruptPrefix) && storage.getItem(k) === raw)) return 'already'; storage.setItem(key, raw); return key; } catch (e) { return null; }
    },
    // Returns {state, status, message, issues}
    // status: fresh | ok | migrated | recovered | corrupt | nostorage
    load() {
      let raw;
      try { raw = storage.getItem(KEYS.save); } catch (e) { st.available = false; return { state: freshState(), status: 'nostorage', message: 'This browser is not allowing the game to save.' }; }
      if (raw === null) {
        const lg = st.get(KEYS.lastGood);
        if (lg) { try { const r = loadFromRaw(lg); return { state: r.state, status: 'recovered', message: 'The main save was missing, so the most recent backup copy was used.', issues: r.issues }; } catch (e) { } }
        return { state: freshState(), status: 'fresh' };
      }
      try {
        const r = loadFromRaw(raw);
        if (r.fromVersion < SCHEMA_VERSION && st.get(KEYS.preMigration) === null) { try { storage.setItem(KEYS.preMigration, raw); } catch (e) { } }
        if (!/"mochiV":1/.test(raw) && st.get(KEYS.preMochi) === null) { try { storage.setItem(KEYS.preMochi, raw); } catch (e) { } }
        return { state: r.state, status: r.fromVersion < SCHEMA_VERSION ? 'migrated' : 'ok', issues: r.issues };
      } catch (err) {
        const qk = st.quarantine(raw, String(err));
        const lg = st.get(KEYS.lastGood);
        if (lg && lg !== raw) { try { const r = loadFromRaw(lg); return { state: r.state, status: 'recovered', quarantined: qk, message: 'The latest save could not be read, so the previous good copy was restored. The unreadable copy was kept.', issues: r.issues }; } catch (e) { } }
        return { state: freshState(), status: 'corrupt', quarantined: qk, message: 'Saved progress could not be read. A copy was kept safely; you can restore from a backup in Grown-ups.' };
      }
    },
    // Validate, keep previous good copy, write, verify. Returns {ok, error}.
    save(state) {
      let json;
      try { normalize(state); json = JSON.stringify(state); } catch (e) { st.lastError = 'invalid'; return { ok: false, error: 'invalid', detail: String(e) }; }
      const attempt = () => {
        const prev = storage.getItem(KEYS.save);
        if (prev && prev !== json) { try { storage.setItem(KEYS.lastGood, prev); } catch (e) { /* keep going: the primary write matters most */ } }
        storage.setItem(KEYS.save, json);
        if (storage.getItem(KEYS.save) !== json) throw Object.assign(new Error('verify failed'), { name: 'VerifyError' });
      };
      try { attempt(); st.lastError = null; st.available = true; return { ok: true }; }
      catch (e) {
        // Out of space: drop optional copies and try once more
        if (/quota/i.test(e.name + e.message)) { st.del(KEYS.lastGood); st.del(KEYS.preImport); try { attempt(); st.lastError = null; return { ok: true, freed: true }; } catch (e2) { e = e2; } }
        st.lastError = /quota/i.test(e.name + e.message) ? 'quota' : e.name === 'VerifyError' ? 'verify' : 'denied';
        return { ok: false, error: st.lastError };
      }
    },
    saveLesson(L) { try { storage.setItem(KEYS.lesson, JSON.stringify(L)); return true; } catch (e) { return false; } },
    loadLesson() { const raw = st.get(KEYS.lesson); if (!raw) return null; try { return JSON.parse(raw); } catch (e) { st.del(KEYS.lesson); return null; } },
    clearLesson() { st.del(KEYS.lesson); },
  };
  return st;
}

// ---- Lessons and rewards ----
const PASS_SCORE = 8, QUESTIONS_PER_LESSON = 10, PERFECT_BONUS_COINS = 15;
const lessonCoins = (lvl, score) => score >= PASS_SCORE ? 10 + 2 * lvl : 3;
function newLessonId() { return 'L' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }

// Checks a saved unfinished lesson before resuming it.
function validLessonSnapshot(L, state) {
  if (!isObj(L) || typeof L.id !== 'string' || !SUBJECT_KEYS.includes(L.subj) || !Number.isInteger(L.lvl) || L.lvl < 1 || L.lvl > 10) return false;
  if (!Array.isArray(L.qs) || L.qs.length !== QUESTIONS_PER_LESSON || L.qs.some(q => validQuestion(q) !== null)) return false;
  if (!Number.isInteger(L.i) || L.i < 0 || L.i > QUESTIONS_PER_LESSON) return false;
  if (!Array.isArray(L.marks) || L.marks.length > QUESTIONS_PER_LESSON || L.marks.some(m => m !== true && m !== false && m !== null)) return false;
  if (state && (state.rewarded.includes(L.id) || L.lvl > state.prog[L.subj].unlocked)) return false;
  return true;
}

// Applies a finished lesson exactly once (keyed by lesson id). Mutates state.
function applyLessonResult(state, { id, subj, lvl, marks, t = Date.now() }) {
  if (state.rewarded.includes(id)) return { duplicate: true };
  const score = marks.filter(m => m === true).length;
  const pr = state.prog[subj];
  const passed = score >= PASS_SCORE, perfect = score === QUESTIONS_PER_LESSON;
  const coins = lessonCoins(lvl, score) + (perfect ? PERFECT_BONUS_COINS : 0);
  state.coins = Math.min(1e7, state.coins + coins); state.totalCoins += coins; state.tickets = Math.min(1e5, state.tickets + 1);
  if (pr.best[lvl] === undefined || score > pr.best[lvl]) pr.best[lvl] = score;
  let unlocked = false;
  if (passed && lvl === pr.unlocked && pr.unlocked < 10) { pr.unlocked++; unlocked = true; }
  state.history.unshift({ t, subj, lvl, score, coins });
  if (state.history.length > HISTORY_MAX) state.history.length = HISTORY_MAX;
  const S2 = state.stats, b = S2.bySubj[subj];
  const petXp = addPetXp(state, lessonPetXp(passed, perfect));
  S2.lessons++; S2.questions += QUESTIONS_PER_LESSON; S2.correct += score; if (passed) S2.passed++; if (perfect) S2.perfect++;
  b.lessons++; b.questions += QUESTIONS_PER_LESSON; b.correct += score; if (passed) b.passed++;
  state.rewarded.push(id); if (state.rewarded.length > REWARDED_MAX) state.rewarded.splice(0, state.rewarded.length - REWARDED_MAX);
  return { duplicate: false, score, coins, passed, perfect, unlocked, perfectBonus: perfect ? PERFECT_BONUS_COINS : 0, petXp };
}
// Spending never goes below zero
function spendCoins(state, price) { if (!Number.isInteger(price) || price < 0 || state.coins < price) return false; state.coins -= price; return true; }
function spendTicket(state) { if (state.tickets < 1) return false; state.tickets--; return true; }

// ---- Backups ----
// New portable backup: no PIN, no daily timer, explicit format/version.
function exportBackup(state, appVersion = '') {
  const copy = JSON.parse(JSON.stringify(state));
  copy.settings.pin = null; delete copy.time; copy.rewarded = [];
  return { format: 'lanternwood-backup', version: SCHEMA_VERSION, app: appVersion, exported: new Date().toISOString(), state: copy };
}
const b64encode = s => typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64');
const b64decode = s => typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8');
function backupCode(state, appVersion) { return 'LW2:' + b64encode(JSON.stringify(exportBackup(state, appVersion))); }

// Rejects prototype-polluting keys and absurd nesting anywhere in an imported object.
function hasHostileKeys(x, depth = 0) {
  if (depth > 40) return true;
  if (Array.isArray(x)) return x.some(v => hasHostileKeys(v, depth + 1));
  if (x && typeof x === 'object') return Object.keys(x).some(k => k === '__proto__' || k === 'constructor' || k === 'prototype' || hasHostileKeys(x[k], depth + 1));
  return false;
}
// Parses a backup file's text or a pasted code. Never touches current state.
// Returns {ok, state, meta, errors}
function parseBackup(text) {
  const fail = (...errors) => ({ ok: false, errors });
  if (typeof text !== 'string') return fail('Nothing to import.');
  text = text.trim();
  if (!text) return fail('Nothing to import.');
  if (text.length > BACKUP_MAX_BYTES * 1.4) return fail('That backup is too large.');
  let obj, legacy = false;
  try {
    if (/^LW1:/.test(text)) { obj = JSON.parse(b64decode(text.slice(4))); legacy = true; }
    else if (/^LW2:/.test(text)) obj = JSON.parse(b64decode(text.slice(4)));
    else if (text[0] === '{') obj = JSON.parse(text);
    else return fail('That is not a Lanternwood backup.');
  } catch (e) { return fail('The backup is incomplete or damaged. Make sure the whole code or file was copied.'); }
  if (JSON.stringify(obj).length > BACKUP_MAX_BYTES) return fail('That backup is too large.');
  if (hasHostileKeys(obj)) return fail('The backup contains data the game does not accept.');
  let raw, meta = {};
  if (isObj(obj) && obj.format === 'lanternwood-backup') {
    if (!Number.isInteger(obj.version) || obj.version > SCHEMA_VERSION) return fail('This backup is from a newer version of the game.');
    raw = obj.state; meta = { exported: typeof obj.exported === 'string' ? obj.exported.slice(0, 40) : '', app: typeof obj.app === 'string' ? obj.app.slice(0, 20) : '' };
  } else { raw = obj; legacy = true; } // v1 code or a raw v1 save
  let migrated;
  try { migrated = migrate(raw); } catch (e) { return fail(String(e.message || e)); }
  let res;
  try { res = normalize(migrated, { strict: true }); } catch (e) { return fail(String(e.message || e)); }
  if (!res.state) return fail('The backup has data the game does not recognize:', ...res.issues.slice(0, 5));
  res.state.settings.pin = null; // PIN never travels with a backup; the device's PIN is kept
  meta.legacy = legacy;
  return { ok: true, state: res.state, meta, errors: [] };
}
// Apply an import: keeps the device PIN and today's timer.
function applyImport(current, incoming) {
  const next = JSON.parse(JSON.stringify(incoming));
  next.settings.pin = current.settings.pin;
  next.time = JSON.parse(JSON.stringify(current.time));
  next.rewarded = Array.from(new Set([...(current.rewarded || []), ...(next.rewarded || [])])).slice(-REWARDED_MAX);
  next.updated = Date.now();
  return next;
}
function backupSummary(s) {
  return { name: s.name, coins: s.coins, tickets: s.tickets, lessons: s.stats.lessons, levels: SUBJECT_KEYS.map(k => [k, s.prog[k].unlocked]), stickers: Object.keys(s.stickers).length, games: s.owned.games.length, gallery: s.gallery.length };
}
