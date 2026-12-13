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
  // CARE-01 (owner-approved values, 2026-12): an adventure is busy fun. Its XP comes from the first clear (claimAdventure), not from care.
  adventure: { change: { fullness: -10, playfulness: 15, cleanliness: -10, energy: -15 }, xp: 0, xpTimes: 0 },
};
// CARE-02: what Mochi says and does right after something happens. Only warm, happy lines (a unit test checks
// that none of them sound sad, lonely or blaming). anim is a short CSS reaction on Mochi's figure.
const MOCHI_REACT = {
  cuddle: { anim: 'wiggle', say: ['I love cuddles!', 'You make me so happy!', "I'm so happy you're here!", 'Squishy hug!'] },
  feed: { anim: 'chew', say: ['Yum, yum!', 'Thank you, that was tasty!', 'Munch, munch… delicious!', 'My tummy is smiling!'] },
  cook: { anim: 'chew', say: ['You are a super chef!', 'Mmm, I can taste the love!', 'Best dish ever!'] },
  wash: { anim: 'shake', say: ['Bubbles! So sparkly!', 'Splish, splash! I feel shiny!', 'Shake, shake… all clean!'] },
  brush: { anim: 'shake', say: ['Ooh, so fluffy!', 'My fur feels so soft!', 'Brushy, brushy!'] },
  play: { anim: 'hop', say: ['Wheee! That was fun!', 'Again, again!', 'You are the best playmate!'] },
  rest: { anim: 'yawn', say: ['Sweet dreams!', '*yawn* Cozy time…', 'Night-night!'] },
  explore: { anim: 'jump', say: ['What an adventure!', 'We explored together!', 'Exploring with you is the best!'] },
  learn: { anim: 'cheer', say: ['You learned so much! My lantern heart is glowing!', 'Wow, look how smart you are!', 'Learning with you makes me grow!'] },
};
const MOCHI_IDLES = ['stretch', 'sway', 'look', 'bounce', 'blink2'];
// What changed, for showing after an activity: [[emoji, label, +/-n], ...] for each meter that moved.
const careChangeList = changes => CARE_KEYS.filter(k => changes && changes[k]).map(k => [CARE_LABELS[k][0], CARE_LABELS[k][1], changes[k]]);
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

// ---------- Mochi art (P1) ----------
// Character SVGs come from art/mochi/characters (embedded by build.py as MOCHI_ART, already checked to
// contain only plain shapes). Fur and paw colors are swapped by class; nothing imported is ever interpolated.
const MOCHI_MOODS = ['idle', 'happy', 'curious', 'sleep', 'eat', 'play', 'cuddle'];
const MOCHI_ANCHORS = { head: [160, 75], face: [160, 153], neck: [160, 203], friend: [266, 98] };
const formStage = form => PET_FORMS.findIndex(f => f.id === form.id) + 1;
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), c = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))); return '#' + [16, 8, 0].map(s => c(s).toString(16).padStart(2, '0')).join(''); }
function mochiSvg(stage, mood, colorId) {
  const key = `stage-${stage}-${MOCHI_MOODS.includes(mood) ? mood : 'idle'}`;
  let svg = (typeof MOCHI_ART === 'object' && MOCHI_ART[key]) || '';
  if (!svg) return '';
  const col = PET_COLORS.find(c => c.id === colorId);
  if (col && col.id !== 'mint') {
    svg = svg.replace(/(<[^>]*class="mochi-fur"[^>]*fill=")#[0-9a-fA-F]{6}/g, `$1${col.c}`)
      .replace(/(<[^>]*class="mochi-paw"[^>]*fill=")#[0-9a-fA-F]{6}/g, `$1${col.d}`)
      .replace(/<g stroke="#416f59"/g, `<g stroke="${shade(col.d, 0.62)}"`);
  }
  // CARE-02: open eyes get a class so they can blink (the closed, happy and sleepy eyes are drawn as lines and don't)
  return svg.replace('<g fill="#263f3d"><ellipse', '<g class="mochi-eyes" fill="#263f3d"><ellipse').replace('<svg ', '<svg class="mochi-body" aria-hidden="true" focusable="false" ');
}
// Vector clothes for the boutique items, in the character's 320×320 space. Wings sit behind Mochi.
const MOCHI_WEAR_SVG = {
  rbow: `<g transform="translate(212 92) rotate(18)"><path d="M0 0 C-34 -30 -46 6 -30 18 C-18 26 -8 12 0 0Z" fill="#ff8fa3" stroke="#b44d68" stroke-width="3"/><path d="M0 0 C34 -30 46 6 30 18 C18 26 8 12 0 0Z" fill="#8fd0ff" stroke="#4d7db4" stroke-width="3"/><path d="M-30 6 Q-18 -6 -6 2M30 6 Q18 -6 6 2" stroke="#ffe066" stroke-width="5" fill="none"/><circle r="9" fill="#c49bff" stroke="#7a4db4" stroke-width="3"/></g>`,
  fcrown: `<g>${[[108, 98], [130, 84], [160, 79], [190, 84], [212, 98]].map(([x, y], k) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="7" ry="11" transform="rotate(${a}) translate(0 -9)" fill="${['#ffb3c7', '#fff1a8', '#c9b6ff', '#ffb3c7', '#b8f0c8'][k]}" stroke="#a66a7c" stroke-width="2"/>`).join('')}<circle r="6" fill="#ffd25e"/></g>`).join('')}</g>`,
  mhat: `<g><ellipse cx="160" cy="92" rx="70" ry="14" fill="#6b4bb8" stroke="#3f2a78" stroke-width="4"/><path d="M118 90 Q150 50 176 -4 Q190 50 202 90Z" fill="#7e5bd6" stroke="#3f2a78" stroke-width="4" stroke-linejoin="round"/><path d="M150 56l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="#ffe066"/><circle cx="183" cy="38" r="4" fill="#ffe066"/><circle cx="140" cy="78" r="3" fill="#ffe066"/></g>`,
  rcrown: `<g stroke="#a8741a" stroke-width="4" stroke-linejoin="round"><path d="M112 96 L116 52 L138 76 L160 40 L182 76 L204 52 L208 96Z" fill="#ffd34f"/><rect x="112" y="88" width="96" height="14" rx="5" fill="#f5b82e"/></g><circle cx="160" cy="70" r="7" fill="#ff6b8b"/><circle cx="134" cy="94" r="5" fill="#6bc6ff"/><circle cx="186" cy="94" r="5" fill="#6bc6ff"/><circle cx="116" cy="52" r="4" fill="#fff"/><circle cx="204" cy="52" r="4" fill="#fff"/><circle cx="160" cy="40" r="5" fill="#fff"/>`,
  rglasses: `<g fill="rgba(200,235,255,.35)" stroke="#5b3b2a" stroke-width="5"><circle cx="123" cy="150" r="27"/><circle cx="197" cy="150" r="27"/></g><path d="M150 148 Q160 140 170 148" stroke="#5b3b2a" stroke-width="5" fill="none"/>`,
  sscarf: `<g stroke="#9c3d4f" stroke-width="3"><path d="M84 196 Q160 222 236 196 L238 214 Q160 242 82 214Z" fill="#ff8c8c"/><path d="M196 214 L214 262 L194 266 L180 220Z" fill="#ff8c8c"/></g><path d="M110 204 L108 223M140 210 L139 230M170 212 L170 232M200 208 L201 227" stroke="#fff4c2" stroke-width="7"/><path d="M190 238 L208 234M196 252 L212 248" stroke="#fff4c2" stroke-width="6"/>`,
  fwings: `<g fill="rgba(206,234,255,.85)" stroke="#86a9d6" stroke-width="3"><path d="M78 150 C20 90 6 160 30 186 C50 204 74 184 82 168Z"/><path d="M80 176 C36 196 40 238 70 236 C88 234 92 206 86 186Z"/><path d="M242 150 C300 90 314 160 290 186 C270 204 246 184 238 168Z"/><path d="M240 176 C284 196 280 238 250 236 C232 234 228 206 234 186Z"/></g>`,
  wizard: `<g stroke="#3f2a78" stroke-width="4" stroke-linejoin="round"><path d="M92 196 Q160 222 228 196 L250 268 Q160 282 70 268Z" fill="#7e5bd6"/><path d="M120 204 L160 232 L200 204" fill="none" stroke="#ffe066" stroke-width="5"/></g><g fill="#ffe066"><path d="M110 240l3 7 8 1-6 5 2 8-7-5-7 5 2-8-6-5 8-1z"/><path d="M206 246l3 6 7 1-5 4 2 7-7-4-6 4 2-7-5-4 7-1z"/><circle cx="160" cy="258" r="4"/></g>`,
};
// Where ChatGPT clothing art (art/wear_<id>.webp, square, trimmed) sits on Mochi: x, y, width, height in the
// character's 320×320 space. Wings are drawn behind Mochi.
const WEAR_BOX = { head: [80, -12, 160, 120], face: [78, 108, 164, 96], neck: [84, 180, 152, 70], body: [62, 168, 196, 124], wings: [-10, 60, 340, 210], friend: [226, 36, 96, 96] };
// Per-item placement, tuned by looking at each picture on Mochi (x, y, width, height).
const WEAR_ITEM_BOX = {
  sunhat: [58, 10, 204, 104], beanie: [84, 22, 152, 104], pirate: [62, 18, 196, 104], bunnyears: [82, 2, 156, 120], astro: [46, 30, 228, 222], tiara: [104, 36, 112, 74],
  heartshades: [82, 112, 156, 86], freckles: [66, 156, 188, 42], monocle: [172, 116, 62, 96],
  pearls: [78, 190, 164, 50], bowtie: [110, 192, 100, 54], daisychain: [72, 186, 176, 58],
  raincoat: [72, 192, 176, 98], tutu: [56, 210, 208, 78], cape: [44, 188, 232, 104], sweater: [68, 192, 184, 94],
  snail: [222, 40, 98, 96], bunnybud: [224, 32, 94, 104],
};
const wearBox = a => WEAR_ITEM_BOX[a.id] || WEAR_BOX[a.slot];
const wearArt = (a, files) => a && a.art && files.includes('wear_' + a.id);
function wearImageSvg(a) { const [x, y, w, h] = wearBox(a); return `<image href="art/wear_${a.id}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`; }
// Buying from the boutique. kind: food | acc | toy | furniture. Rejects unknown items, too few coins and
// buying something permanent twice. Food is the only thing you can buy more than once.
function mochiItem(kind, id) { return ({ food: PET_FOOD, acc: PET_ACC, toy: MOCHI_TOYS, furniture: MOCHI_FURNITURE }[kind] || []).find(x => x.id === id) || null; }
function buyMochiItem(state, kind, id) {
  const it = mochiItem(kind, id); if (!it || it.reward) return { ok: false, error: 'unknown' }; // adventure finds can't be bought
  const own = { acc: state.owned.acc, toy: state.owned.toys, furniture: state.owned.furniture }[kind];
  if (own && own.includes(id)) return { ok: false, error: 'owned' };
  if (!spendCoins(state, it.price)) return { ok: false, error: 'coins' };
  if (kind === 'food') state.inv.food[id] = Math.min(9999, (state.inv.food[id] || 0) + 1); else own.push(id);
  return { ok: true, item: it };
}
// Wear or take off. Each slot is independent; only owned items can be worn.
function wearItem(state, id) {
  const a = PET_ACC.find(x => x.id === id); if (!a || !state.owned.acc.includes(id)) return false;
  state.pet.wear[a.slot] = state.pet.wear[a.slot] === id ? null : id; return true;
}
function takeOff(state, slot) { if (!PET_SLOTS.includes(slot)) return false; state.pet.wear[slot] = null; return true; }
// Put furniture in a room spot (moving it if it's elsewhere), or null to put the spot's item away.
function placeFurniture(state, slot, id) {
  if (!ROOM_SLOTS.some(s => s.id === slot)) return false;
  const room = state.pet.room;
  if (id === null) { delete room[slot]; return true; }
  if (!state.owned.furniture.includes(id)) return false;
  for (const k of Object.keys(room)) if (room[k] === id) delete room[k];
  room[slot] = id; return true;
}
// Evolution celebration: true once for each newly unlocked form.
function pendingCelebration(pet) { const n = unlockedForms(pet.xp).length; return n - 1 > pet.seenForm ? PET_FORMS[n - 1] : null; }

// ---------- Phase 2: abilities, scrapbook, garden, photos (no DOM) ----------
// Abilities unlock the first time a subject's level 5 is passed (old saves count too).
const MOCHI_ABILITIES = {
  reading: { e: '📖', name: 'Story Magic', fx: ['📖', '✨', '📚'], line: 'Once upon a time… I can make stories glow!' },
  math: { e: '🔷', name: 'Crystal Magic', fx: ['🔷', '🔶', '💠'], line: 'Look! Shapes and numbers, all sparkly!' },
  science: { e: '🌿', name: 'Nature Magic', fx: ['🌸', '🍄', '🦋'], line: 'Flowers! Mushrooms! Butterflies! Nature is amazing!' },
  art: { e: '🌈', name: 'Rainbow Magic', fx: ['🌈', '🎨', '💜'], line: 'Swirly rainbow colors, just for you!' },
  health: { e: '💖', name: 'Friendship Magic', fx: ['💖', '🤝', '🐿️'], line: 'Being kind makes everyone glow!' },
  history: { e: '⏳', name: 'Time Magic', fx: ['⏳', '🏺', '🗺️'], line: 'Whoosh! A peek at long, long ago!' },
};
const passedLevel = (state, subj, lvl) => (state.prog[subj] && state.prog[subj].best[lvl] || 0) >= PASS_SCORE;
const abilitiesEarned = state => SUBJECT_KEYS.filter(k => passedLevel(state, k, 5));
// Scrapbook milestones are IDs only; captions are made when shown, so nothing free-form is stored.
const FORM_IDS = () => PET_FORMS.map(f => f.id);
function milestoneIds() { return ['meet', 'outfit', 'perfect', 'cook', 'chef', ...FORM_IDS().slice(1).map(f => 'form:' + f), ...SUBJECT_KEYS.map(k => 'ability:' + k), ...SUBJECT_KEYS.map(k => 'mastery:' + k), ...ADVENTURES.map(a => 'quest:' + a.id)]; }
function milestoneInfo(id, petName = 'Mochi') {
  const [kind, x] = id.split(':');
  if (kind === 'meet') return { e: '🌱', caption: `The day you and ${petName} became friends` };
  if (kind === 'outfit') return { e: '👒', caption: `${petName}'s first outfit` };
  if (kind === 'perfect') return { e: '⭐', caption: 'Your first perfect lesson' };
  if (kind === 'cook') return { e: '🥣', caption: `The first dish you cooked for ${petName}` };
  if (kind === 'chef') return { e: '👩‍🍳', caption: 'You found every recipe in the recipe book!' };
  if (kind === 'form') { const f = PET_FORMS.find(z => z.id === x); return { e: '🌟', caption: `${petName} grew into ${f.name}` }; }
  if (kind === 'quest') { const a = ADVENTURES.find(z => z.id === x); return { e: a.e, caption: `Adventure: ${petName} explored ${a.name}` }; }
  if (kind === 'ability') return { e: MOCHI_ABILITIES[x].e, caption: `${petName} learned ${MOCHI_ABILITIES[x].name}` };
  const s = SUBJECTS.find(z => z.key === x), c = MOCHI_COMPANIONS.find(z => z.subj === x); return { e: '🏆', caption: `You mastered ${s.name}, and ${c.name} the ${c.kind} became your friend` };
}
// Records every milestone that has happened and isn't in the book yet. Returns the new IDs.
function syncScrapbook(state, day, { met = false } = {}) {
  const p = state.pet, book = p.scrapbook, added = [];
  const add = id => { if (!book[id]) { book[id] = day; added.push(id); } };
  if (met) add('meet');
  if (PET_SLOTS.some(s => p.wear[s])) add('outfit');
  if (state.stats.perfect > 0) add('perfect');
  if (p.recipes.length || p.cooked > 0) add('cook');
  if (p.recipes.length >= RECIPES.length) add('chef');
  unlockedForms(p.xp).slice(1).forEach(f => add('form:' + f.id));
  abilitiesEarned(state).forEach(k => add('ability:' + k));
  SUBJECT_KEYS.filter(k => passedLevel(state, k, 10)).forEach(k => add('mastery:' + k));
  p.quests.forEach(q => add('quest:' + q));
  return added;
}
// Garden: plant a free flower in a plot, water it, and it grows one step per watering (never by time).
const GARDEN_FLOWERS = [{ id: 'moonflower', e: '🪻', name: 'Moonflower', reward: true }, { id: 'tulip', e: '🌷', name: 'Tulip' }, { id: 'sunflower', e: '🌻', name: 'Sunflower' }, { id: 'rose', e: '🌹', name: 'Rose' }, { id: 'daisy', e: '🌼', name: 'Daisy' }, { id: 'hibiscus', e: '🌺', name: 'Hibiscus' }, { id: 'blossom', e: '🌸', name: 'Blossom' }];
const GARDEN_PLOTS = 6, GARDEN_GROW = 3; // 3 waterings: seed → sprout → bud → bloom
const gardenStage = plot => !plot ? 'empty' : plot.w >= GARDEN_GROW ? 'bloom' : ['seed', 'sprout', 'bud'][plot.w];
const flowersAvailable = state => GARDEN_FLOWERS.filter(f => !f.reward || state.pet.quests.includes('secretgarden'));
function plantFlower(state, i, flower) {
  if (!(i >= 0 && i < GARDEN_PLOTS) || !flowersAvailable(state).some(f => f.id === flower)) return false;
  if (state.pet.garden[i]) return false; state.pet.garden[i] = { f: flower, w: 0 }; return true;
}
function waterFlower(state, i) { const pl = state.pet.garden[i]; if (!pl || pl.w >= GARDEN_GROW) return false; pl.w++; return true; }
function pickFlower(state, i) { const pl = state.pet.garden[i]; if (!pl || pl.w < GARDEN_GROW) return false; state.pet.garden[i] = null; state.pet.picked = Math.min(9999, state.pet.picked + 1); return true; }
// Photos: small JPEGs kept on the device only. Bounded in count and size; deleting a photo never touches milestones.
const PHOTO_MAX = 12, PHOTO_BYTES = 120000;
const validPhoto = u => typeof u === 'string' && u.length <= PHOTO_BYTES && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u);
function addPhoto(state, url) { if (!validPhoto(url)) return false; state.pet.photos.unshift(url); state.pet.photos = state.pet.photos.slice(0, PHOTO_MAX); return true; }

// ---------- Phase 3: companions and adventures (no DOM) ----------
// Companions join when a subject's level 10 is passed (old saves count). Optional friends: no care, no meters.
const MOCHI_COMPANIONS = [
  { id: 'blossom', subj: 'reading', name: 'Blossom', kind: 'flower fox' }, { id: 'ember', subj: 'math', name: 'Ember', kind: 'baby dragon' },
  { id: 'nimbus', subj: 'science', name: 'Nimbus', kind: 'cloud sprite' }, { id: 'prism', subj: 'art', name: 'Prism', kind: 'rainbow unicorn' },
  { id: 'luna', subj: 'health', name: 'Luna', kind: 'moon bunny' }, { id: 'twinkle', subj: 'history', name: 'Twinkle', kind: 'star owl' },
];
const companionsEarned = state => MOCHI_COMPANIONS.filter(c => passedLevel(state, c.subj, 10));
function setCompanion(state, id) { if (id === null) { state.pet.companion = null; return true; } if (!companionsEarned(state).some(c => c.id === id)) return false; state.pet.companion = id; return true; }
// Adventures unlock by lanterns lit (levels passed). Each has an untimed puzzle with no lesson questions,
// a fixed first-clear find and +30 friendship XP once; replaying is free play.
const ADVENTURES = [
  { id: 'mushroom', name: 'Mushroom Forest', e: '🍄', need: 1, bg: 'region_reading', puzzle: 'find', look: '🍄', decoys: ['🌿', '🍂', '🪨', '🌱', '🌳'], reward: { kind: 'furniture', id: 'mushlamp' }, intro: 'Mushrooms are hiding! Can you find 3?' },
  { id: 'caverns', name: 'Crystal Caverns', e: '💎', need: 3, bg: 'region_math', puzzle: 'sequence', icons: ['🔷', '🔶', '💜', '💚'], reward: { kind: 'relic', id: 'gem' }, intro: 'The crystals glow in a pattern. Tap them in the same order!' },
  { id: 'falls', name: 'Rainbow Falls', e: '🌈', need: 5, bg: 'region_art', puzzle: 'pairs', icons: ['🌈', '🐠', '🌺'], reward: { kind: 'color', id: 'aqua' }, intro: 'Find the matching pairs by the waterfall.' },
  { id: 'meadow', name: 'Butterfly Meadow', e: '🦋', need: 8, bg: 'region_health', puzzle: 'find', look: '🦋', decoys: ['🌼', '🌸', '🌿', '🐝', '🍀'], reward: { kind: 'acc', id: 'petalaura' }, intro: 'Butterflies are playing hide-and-seek. Find 3!' },
  { id: 'lake', name: 'Moonlight Lake', e: '🌙', need: 12, bg: 'region_science', puzzle: 'pairs', icons: ['🐸', '🪷', '🌙', '🐟'], reward: { kind: 'acc', id: 'lilycap' }, intro: 'Match the pairs by the moonlit lake.' },
  { id: 'ruins', name: 'Ancient Ruins', e: '🏛️', need: 18, bg: 'region_history', puzzle: 'sequence', icons: ['🏺', '🗿', '📜', '🪙'], steps: 4, reward: { kind: 'relic', id: 'vase' }, intro: 'Old stones glow in a pattern. Repeat it to open the door!' },
  { id: 'secretgarden', name: 'Secret Garden', e: '🌸', need: 24, bg: 'mochi/rooms/garden', puzzle: 'path', look: '🗝️', decoys: ['🌷', '🌹', '🍃', '🌻', '🐞'], reward: { kind: 'flower', id: 'moonflower' }, intro: 'Two paths! Pick one, then find the hidden keys.' },
  { id: 'starlight', name: 'Starlight Mountain', e: '⭐', need: 36, bg: null, puzzle: 'path', look: '⭐', decoys: ['☁️', '🌙', '🪨', '❄️', '🌲'], reward: { kind: 'acc', id: 'starcrown' }, intro: 'Two trails to the top! Pick one, then catch 3 falling stars.' },
];
const MOCHI_RELICS = { gem: { e: '💎', name: 'Glow Gem' }, vase: { e: '🏺', name: 'Ancient Vase' } };
const adventureOpen = (state, a) => lanternsLit(state) >= a.need;
function rewardInfo(r) {
  if (r.kind === 'relic') return MOCHI_RELICS[r.id];
  if (r.kind === 'flower') { const f = GARDEN_FLOWERS.find(x => x.id === r.id); return { e: f.e, name: f.name + ' seeds' }; }
  if (r.kind === 'color') { const c = PET_COLORS.find(x => x.id === r.id); return { e: '🎨', name: c.name + ' fur' }; }
  return mochiItem(r.kind, r.id);
}
// Finishing an adventure. The first time gives the find and +30 XP; after that it's free play (nothing extra).
function claimAdventure(state, id) {
  const a = ADVENTURES.find(z => z.id === id); if (!a || !adventureOpen(state, a)) return { ok: false };
  const p = state.pet; if (p.quests.includes(id)) return { ok: true, first: false, xp: 0 };
  p.quests.push(id);
  const r = a.reward, own = { acc: state.owned.acc, furniture: state.owned.furniture, color: state.owned.colors, relic: p.relics }[r.kind];
  if (own && !own.includes(r.id)) own.push(r.id);
  const xp = addPetXp(state, PET_XP.quest);
  return { ok: true, first: true, xp: xp.xp, reward: rewardInfo(r), newForm: xp.newForm };
}

// ---------- Kitchen cooking (free play, no coins) ----------
// Pick 2–3 free ingredients, stir, serve. Each exact combination is a recipe to discover; anything else
// makes Mochi's Mystery Mix (still yummy). Serving counts as a normal free feed (careAction 'feed').
const COOK_INGREDIENTS = [
  { id: 'strawberry', e: '🍓', name: 'Strawberries' }, { id: 'blueberry', e: '🫐', name: 'Blueberries' }, { id: 'banana', e: '🍌', name: 'Banana' },
  { id: 'apple', e: '🍎', name: 'Apple' }, { id: 'carrot', e: '🥕', name: 'Carrot' }, { id: 'honey', e: '🍯', name: 'Honey' },
  { id: 'oats', e: '🌾', name: 'Oats' }, { id: 'milk', e: '🥛', name: 'Milk' }, { id: 'chocolate', e: '🍫', name: 'Chocolate' }, { id: 'cheese', e: '🧀', name: 'Cheese' },
];
const RECIPES = [
  { id: 'smoothie', e: '🥤', name: 'Strawberry-Banana Smoothie', needs: ['strawberry', 'banana', 'milk'] },
  { id: 'berrybowl', e: '🍓', name: 'Berry Bowl', needs: ['strawberry', 'blueberry'] },
  { id: 'oatmeal', e: '🥣', name: 'Honey Oatmeal', needs: ['oats', 'milk', 'honey'] },
  { id: 'chocobanana', e: '🍌', name: 'Choco-Banana Bites', needs: ['banana', 'chocolate'] },
  { id: 'honeyapple', e: '🍎', name: 'Honey Apple Slices', needs: ['apple', 'honey'] },
  { id: 'sunsalad', e: '🥗', name: 'Sunshine Salad', needs: ['carrot', 'apple'] },
  { id: 'parfait', e: '🍨', name: 'Forest Parfait', needs: ['blueberry', 'oats', 'honey'] },
  { id: 'cheeseplate', e: '🧀', name: 'Apple & Cheese Plate', needs: ['apple', 'cheese'] },
  { id: 'muffin', e: '🧁', name: 'Carrot Muffin', needs: ['carrot', 'oats', 'honey'] },
  { id: 'cocoa', e: '☕', name: 'Hot Cocoa', needs: ['milk', 'chocolate'] },
];
const MYSTERY_DISH = { id: 'mystery', e: '🍲', name: "Mochi's Mystery Mix", needs: [] };
// The dish for a set of picks (order doesn't matter); null if fewer than 2 or more than 3, or unknown ingredients.
function cookDish(picks) {
  const set = [...new Set(picks)];
  if (set.length !== picks.length || set.length < 2 || set.length > 3 || !set.every(id => COOK_INGREDIENTS.some(i => i.id === id))) return null;
  const key = set.slice().sort().join('+');
  return RECIPES.find(r => r.needs.slice().sort().join('+') === key) || MYSTERY_DISH;
}
// Adds a found recipe to the recipe book; true the first time.
function recordRecipe(state, id) { if (!RECIPES.some(r => r.id === id) || state.pet.recipes.includes(id)) return false; state.pet.recipes.push(id); return true; }
