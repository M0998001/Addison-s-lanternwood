// Loads the DOM-free game sources (same order as build.py) into an isolated VM context for tests.
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', '..', 'src');
const FILES = ['util.js', 'math.js', 'reading.js', 'science.js', 'art.js', 'health.js', 'history.js', 'explain.js', 'catalog.js', 'pet.js', 'minigames.js', 'toys.js', 'cooking.js', 'core.js', 'skills.js'];
const EXPORTS = ['R', 'MC', 'NUM', 'W', 'buildLesson', 'validQuestion', 'lessonKey', 'SUBJECTS', 'SUBJECT_KEYS', 'GAMES', 'PET_ACC', 'PET_COLORS', 'PET_FOOD', 'VILLAGE', 'SKY', 'STICKERS', 'TROPHIES', 'TRACK_IDS', 'CARE_KEYS', 'CARE_START', 'CARE_ACTIONS', 'PET_FORMS', 'PET_XP', 'petLevel', 'unlockedForms', 'currentForm', 'petProgress', 'addPetXp', 'setPetForm', 'careAction', 'MOCHI_REACT', 'MOCHI_IDLES', 'careChangeList', 'CARE_FLOOR', 'legacyPetXp', 'petMoodLine', 'awardMasteryXp', 'lessonPetXp', 'MOCHI_TOYS', 'MOCHI_FURNITURE', 'ROOM_SLOTS', 'PET_SLOTS', 'buyMochiItem', 'wearItem', 'takeOff', 'placeFurniture', 'pendingCelebration', 'mochiSvg', 'MOCHI_WEAR_SVG', 'formStage', 'SUBJECT_KEYS', 'MOCHI_ABILITIES', 'abilitiesEarned', 'milestoneIds', 'milestoneInfo', 'syncScrapbook', 'GARDEN_FLOWERS', 'gardenStage', 'plantFlower', 'waterFlower', 'pickFlower', 'addPhoto', 'PHOTO_MAX', 'MOCHI_COMPANIONS', 'companionsEarned', 'setCompanion', 'ADVENTURES', 'adventureOpen', 'claimAdventure', 'flowersAvailable', 'lanternsLit', 'MOCHI_RELICS', 'COOK_INGREDIENTS', 'RECIPES', 'MYSTERY_DISH', 'cookDish', 'recordRecipe', 'WEAR_BOX', 'WEAR_ITEM_BOX', 'wearBox', 'wearArt', 'wearImageSvg',
  'SCHEMA_VERSION', 'KEYS', 'HISTORY_MAX', 'PLAY_MODES', 'PLAY_GAMES', 'PLAY_GAME_IDS', 'PLAY_MODE_IDS', 'modeOpen', 'recordPlay', 'DASH', 'DASH_MODES', 'DASH_LAYOUTS', 'makeCourse', 'dashStart', 'dashStep', 'dashRating', 'dashThreat', 'dashJumpLead', 'BUB', 'BUB_MODES', 'BUB_LAYOUTS', 'BUB_CRITTERS', 'makeBoard', 'bubNeighbors', 'bubCenter', 'traceShot', 'placeBubble', 'nextKind', 'bubClone', 'bestAim', 'bubRng', 'CAFE_STEPS', 'CAFE_LAYOUTS', 'CAFE_MODES', 'makeCafeDay', 'cafeOrder', 'cafeStep', 'cafeGather', 'cafePourOk', 'cafeTap', 'cafeNeed', 'cafeNext', 'cafeRating', 'HUNT_ITEMS', 'HUNT_SCENES', 'HUNT_MODES', 'makeHunt', 'huntTap', 'huntHint', 'huntRating', 'huntDist', 'MUSIC_LAYOUTS', 'MUSIC_MODES', 'makeMusic', 'musicTap', 'musicRating', 'CRYSTAL_LAYOUTS', 'CRYSTAL_MODES', 'makeCrystal', 'findRuns', 'findMove', 'wouldMatch', 'crystalSwap', 'crystalWon', 'crystalRating', 'crystalHint', 'gravity', 'TOY_PLAY', 'TOY_IDS', 'toyReflect', 'makeToy', 'makeCatch', 'catchPos', 'catchTap', 'BALL_LEVELS', 'BALL_FROM', 'ballPath', 'ballThrow', 'makeBall', 'makeWand', 'wandPos', 'wandTap', 'TEA_GUESTS', 'TEA_TREATS', 'makeTea', 'teaServe', 'makePuzzle', 'puzzleTurn', 'KITE', 'makeKite', 'kiteStep', 'kiteSteer', 'kiteObjX', 'makeDrum', 'drumSet', 'drumWrong', 'drumCheck', 'TRAIN_LEVELS', 'TRACK_ORDER', 'makeTrain', 'trainCycle', 'trainRun', 'trainGo', 'CAROUSEL', 'makeCarousel', 'carouselStep', 'carouselGrab', 'carouselOff', 'KITCHEN_FLOWS', 'COOK_TAP_STEPS', 'makeKitchenDish', 'kitchenTap', 'kitchenHint', 'mixName', 'cafeOrder', 'cafeStep', 'cafeGather', 'cafeNext', 'cafePourOk', 'cafeNeed', 'today', 'normDay', 'DAILY_FIELDS', 'freshState', 'statsFromHistory', 'migrate', 'normalize', 'loadFromRaw', 'createStore', 'validLessonSnapshot', 'applyLessonResult', 'spendCoins', 'spendTicket',
  'choiceSpeech', 'noRead', 'exportBackup', 'backupCode', 'parseBackup', 'applyImport', 'backupSummary', 'newLessonId', 'lessonCoins', 'PASS_SCORE', 'SKILL_INFO', 'skillInfo', 'recordSkillOutcomes', 'skillStatus', 'recommendation', 'dayEntry', 'logLesson', 'weekSummary', 'lanternsLit', 'reportCSV', 'levelSkill', 'similarQ', 'lanternFrame', 'hintText', 'FACT_WHY', 'GROUP_WHY', 'likeQ', 'hintRemoves', 'stripTags', 'LEVEL_TIPS', 'voiceScore', 'voiceQuality', 'rankVoices'];
function load() {
  const cdir = path.join(SRC, '..', 'art', 'mochi', 'characters');
  const art = fs.existsSync(cdir) ? Object.fromEntries(fs.readdirSync(cdir).filter(f => f.endsWith('.svg')).map(f => [f.slice(0, -4), fs.readFileSync(path.join(cdir, f), 'utf8').trim()])) : {};
  const code = `const MOCHI_ART = ${JSON.stringify(art)};\n` + FILES.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n;\n') + `\n;({${EXPORTS.join(',')}})`;
  const ctx = vm.createContext({ console, Buffer, Date, Math, JSON, Error, Set, Map, Array, Object, String, Number, RegExp, isFinite, unescape, escape, encodeURIComponent, decodeURIComponent });
  return vm.runInContext(code, ctx, { filename: 'lanternwood-core.js' });
}
// In-memory Storage with optional failure injection
class FakeStorage {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); this.failSet = null; this.quotaBytes = Infinity; this.corruptOnSet = null; }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { if (this.failGet) throw new Error('SecurityError'); return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) {
    if (this.failSet && this.failSet(k)) { const e = new Error('The quota has been exceeded.'); e.name = 'QuotaExceededError'; throw e; }
    const size = [...this.m.entries()].reduce((n, [kk, vv]) => n + (kk === k ? 0 : vv.length), 0) + String(v).length;
    if (size > this.quotaBytes) { const e = new Error('The quota has been exceeded.'); e.name = 'QuotaExceededError'; throw e; }
    this.m.set(k, this.corruptOnSet && this.corruptOnSet(k) ? String(v).slice(0, 10) : String(v));
  }
  removeItem(k) { this.m.delete(k); }
}
module.exports = { load, FakeStorage, FILES };
