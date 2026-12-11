// Loads the DOM-free game sources (same order as build.py) into an isolated VM context for tests.
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = path.join(__dirname, '..', '..', 'src');
const FILES = ['util.js', 'math.js', 'reading.js', 'science.js', 'art.js', 'health.js', 'history.js', 'explain.js', 'catalog.js', 'pet.js', 'core.js', 'skills.js'];
const EXPORTS = ['R', 'MC', 'NUM', 'W', 'buildLesson', 'validQuestion', 'lessonKey', 'SUBJECTS', 'SUBJECT_KEYS', 'GAMES', 'PET_ACC', 'PET_COLORS', 'PET_FOOD', 'VILLAGE', 'SKY', 'STICKERS', 'TROPHIES', 'TRACK_IDS', 'CARE_KEYS', 'CARE_START', 'CARE_ACTIONS', 'PET_FORMS', 'PET_XP', 'petLevel', 'unlockedForms', 'currentForm', 'petProgress', 'addPetXp', 'setPetForm', 'careAction', 'legacyPetXp', 'petMoodLine', 'awardMasteryXp', 'lessonPetXp',
  'SCHEMA_VERSION', 'KEYS', 'HISTORY_MAX', 'today', 'freshState', 'statsFromHistory', 'migrate', 'normalize', 'loadFromRaw', 'createStore', 'validLessonSnapshot', 'applyLessonResult', 'spendCoins', 'spendTicket',
  'choiceSpeech', 'noRead', 'exportBackup', 'backupCode', 'parseBackup', 'applyImport', 'backupSummary', 'newLessonId', 'lessonCoins', 'PASS_SCORE', 'SKILL_INFO', 'skillInfo', 'recordSkillOutcomes', 'skillStatus', 'recommendation', 'dayEntry', 'logLesson', 'weekSummary', 'lanternsLit', 'reportCSV', 'levelSkill', 'similarQ', 'lanternFrame', 'hintText', 'FACT_WHY', 'GROUP_WHY', 'likeQ', 'hintRemoves', 'stripTags', 'LEVEL_TIPS', 'voiceScore', 'voiceQuality', 'rankVoices'];
function load() {
  const code = FILES.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n;\n') + `\n;({${EXPORTS.join(',')}})`;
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
