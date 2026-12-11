// ---------- MOCHI: friendship, care and growth (no DOM) ----------
// Rules (Mochi handoff, P0): nothing ever decays while Addison is away. Friendship XP only goes up.
// Care meters (40–100) change only when she plays with Mochi, never punish, never lock anything.
const CARE_KEYS = ['fullness', 'playfulness', 'cleanliness', 'energy'];
const CARE_START = { fullness: 75, playfulness: 60, cleanliness: 85, energy: 90 };
const CARE_FLOOR = 40, CARE_MAX = 100;
const CARE_LABELS = { fullness: ['🍎', 'Tummy'], playfulness: ['🎈', 'Play'], cleanliness: ['🫧', 'Sparkle'], energy: ['🌙', 'Energy'] };
// Each action: meter changes, XP, and how many times a day it can earn XP. The actions always work.
const CARE_ACTIONS = {
  cuddle: { change: {}, xp: 2, xpTimes: 3 },
  feed: { change: { fullness: 20 }, xp: 5, xpTimes: 1 },
  wash: { change: { cleanliness: 20 }, xp: 5, xpTimes: 1 },
  brush: { change: { cleanliness: 10 }, xp: 5, xpTimes: 1 },
  play: { change: { playfulness: 20, energy: -5 }, xp: 5, xpTimes: 1 },
  rest: { change: { energy: 25 }, xp: 5, xpTimes: 1 },
};
const CARE_XP_DAILY_CAP = 30;
const BASIC_SNACK = { id: 'basic', e: '🍃', name: 'Leafy snack' };
// Friendship XP for learning (granted inside applyLessonResult, once per lesson).
const PET_XP = { lessonDone: 15, lessonPassed: 10, lessonPerfect: 10, mastery: 25, quest: 30 };
const PET_LEVEL_MAX = 50;
const PET_FORMS = [
  { id: 'baby', name: 'Baby Sprout', xp: 0 },
  { id: 'forest', name: 'Forest Sprout', xp: 400 },
  { id: 'enchanted', name: 'Enchanted Mochi', xp: 1400 },
  { id: 'guardian', name: 'Lantern Guardian', xp: 2900 },
  { id: 'legendary', name: 'Legendary Mochi', xp: 4900 },
];
const PET_XP_MAX = 1e7;

const petLevel = xp => Math.min(PET_LEVEL_MAX, 1 + Math.floor(Math.max(0, xp) / 100));
const unlockedForms = xp => PET_FORMS.filter(f => xp >= f.xp);
// The form shown: the one she picked if it's unlocked, otherwise the highest unlocked form.
function currentForm(pet) {
  const un = unlockedForms(pet.xp);
  return (pet.activeForm && un.find(f => f.id === pet.activeForm)) || un[un.length - 1];
}
// Progress toward the next level and the next form, for the progress bars.
function petProgress(xp) {
  const lvl = petLevel(xp), nextForm = PET_FORMS.find(f => f.xp > xp) || null;
  const lvlStart = (lvl - 1) * 100;
  return { level: lvl, maxLevel: lvl >= PET_LEVEL_MAX, inLevel: lvl >= PET_LEVEL_MAX ? 100 : xp - lvlStart, nextForm, toForm: nextForm ? nextForm.xp - xp : 0 };
}
// Adds XP and reports level-ups and newly unlocked forms. Switching to a new form happens unless she
// chose to keep an earlier one (activeForm set to something below the top).
function addPetXp(state, amount) {
  const p = state.pet, before = p.xp, beforeLvl = petLevel(before), beforeForms = unlockedForms(before).length;
  if (!Number.isFinite(amount) || amount <= 0) return { xp: 0, levelUp: false, newForm: null };
  const keptEarlier = p.activeForm && unlockedForms(before).slice(-1)[0].id !== p.activeForm;
  p.xp = Math.min(PET_XP_MAX, before + Math.round(amount));
  const forms = unlockedForms(p.xp), newForm = forms.length > beforeForms ? forms[forms.length - 1] : null;
  if (newForm && !keptEarlier) p.activeForm = null; // null = always show the newest form
  return { xp: p.xp - before, levelUp: petLevel(p.xp) > beforeLvl, level: petLevel(p.xp), newForm };
}
function setPetForm(state, id) {
  if (id === null) { state.pet.activeForm = null; return true; }
  if (!unlockedForms(state.pet.xp).some(f => f.id === id)) return false; // can't skip ahead
  state.pet.activeForm = id; return true;
}
// Daily counters live in the save, so reloading never resets them; a new local day starts fresh.
function petDaily(state, day) {
  const p = state.pet;
  if (!p.daily || p.daily.day !== day) p.daily = { day, xp: 0, counts: {} };
  return p.daily;
}
// Does one care action. Returns { ok, xp, needsConfirm?, consumed?, changes }. The state changes only when ok.
// food: undefined/'basic' for the free snack, or an inventory food id. A specialty food at a full tummy
// needs confirmTreat so a treat is never used up by accident.
function careAction(state, action, { day, food, confirmTreat } = {}) {
  const a = CARE_ACTIONS[action]; if (!a) return { ok: false, error: 'unknown action' };
  const p = state.pet, inv = state.inv.food;
  let useFood = null;
  if (action === 'feed' && food && food !== 'basic') {
    if (!PET_FOOD.some(f => f.id === food)) return { ok: false, error: 'unknown food' };
    if (!(inv[food] > 0)) return { ok: false, error: 'none left' };
    if (p.care.fullness >= CARE_MAX && !confirmTreat) return { ok: false, needsConfirm: true };
    useFood = food;
  }
  const changes = {};
  for (const [k, d] of Object.entries(a.change)) { const v = Math.max(CARE_FLOOR, Math.min(CARE_MAX, p.care[k] + d)); changes[k] = v - p.care[k]; p.care[k] = v; }
  if (useFood) { inv[useFood]--; if (!inv[useFood]) delete inv[useFood]; }
  if (action === 'feed') p.fedCount = Math.min(1e7, p.fedCount + 1);
  const dly = petDaily(state, day || today()), n = dly.counts[action] || 0;
  dly.counts[action] = Math.min(9999, n + 1);
  let xp = 0;
  if (n < a.xpTimes) { xp = Math.min(a.xp, CARE_XP_DAILY_CAP - dly.xp); if (xp > 0) { dly.xp += xp; addPetXp(state, xp); } else xp = 0; }
  return { ok: true, xp, consumed: useFood, changes };
}
// Friendship XP for one finished lesson (called from applyLessonResult, which is once per lesson ID).
const lessonPetXp = (passed, perfect) => PET_XP.lessonDone + (passed ? PET_XP.lessonPassed : 0) + (perfect ? PET_XP.lessonPerfect : 0);
// One-time welcome gift for saves from before Mochi's update: past learning and feeding count.
const legacyPetXp = (lessons, fedCount) => Math.min(1400, 15 * Math.max(0, lessons | 0)) + Math.min(100, 5 * Math.max(0, fedCount | 0));
// Friendly line for the current care meters: always positive, never "sad" or "lonely".
function petMoodLine(pet) {
  const c = pet.care, low = CARE_KEYS.filter(k => c[k] < 60);
  if (!low.length) return `${pet.name} feels wonderful!`;
  return { fullness: `${pet.name} would love a snack.`, playfulness: `${pet.name} would love to play!`, cleanliness: `${pet.name} would love a bubble bath.`, energy: `${pet.name} could use a cozy nap.` }[low[0]];
}
// +25 the first time each skill is mastered in a real lesson. The ledger makes it once per skill, ever.
function awardMasteryXp(state, skillIds) {
  const p = state.pet; let xp = 0;
  for (const id of skillIds) if (!p.masteryXp.includes(id)) { p.masteryXp.push(id); xp += addPetXp(state, PET_XP.mastery).xp; }
  return xp;
}
