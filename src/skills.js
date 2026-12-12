// ---------- SKILLS: mastery, spaced review, recommendations, daily log (no DOM) ----------
// Every question belongs to a skill: either a fine-grained one set by its generator (e.g. 'math.add10')
// or its level ('math.L4'). Only FIRST, UNASSISTED answers in real lessons count toward mastery;
// hinted answers are recorded separately; practice questions never change mastery.

const SKILL_INFO = {
  'math.add10': { name: 'Adding within 10', subj: 'math', lvl: 2 },
  'math.sub10': { name: 'Taking away within 10', subj: 'math', lvl: 2 },
  'math.missing': { name: 'Missing numbers (? + 3 = 8)', subj: 'math', lvl: 3 },
  'math.add20': { name: 'Adding within 20', subj: 'math', lvl: 3 },
  'math.sub20': { name: 'Taking away within 20', subj: 'math', lvl: 3 },
};
const RECENT_LEN = 10, MASTER_RECENT = 8, MASTER_MIN = 8, WEAK_MIN = 5, WEAK_BELOW = 0.6;
const DAY_MS = 864e5, DAILY_KEEP = 120;
const levelSkill = (subj, lvl) => `${subj}.L${lvl}`;
function skillInfo(id) {
  if (SKILL_INFO[id]) return SKILL_INFO[id];
  const m = /^([a-z]+)\.L(\d+)$/.exec(id); if (!m) return null;
  const s = SUBJECTS.find(x => x.key === m[1]); if (!s) return null;
  const lvl = +m[2]; return { name: `${s.name} ${lvl}: ${s.levels[lvl - 1].title}`, subj: m[1], lvl };
}
function emptySkill() { return { n: 0, ok: 0, hinted: 0, recent: '', last: 0, mastered: 0, stage: 0, due: 0 }; }
const recentOk = r => (r.match(/1/g) || []).length;

// Records one finished lesson's question outcomes. outcomes: [{skill, ok, hinted}]
// Returns ids of skills newly mastered in this lesson.
function recordSkillOutcomes(state, subj, lvl, outcomes, now = Date.now()) {
  const days = reviewDays(state);
  const touched = {}; const newly = [];
  for (const o of outcomes) {
    const id = o.skill || levelSkill(subj, lvl);
    const k = state.skills[id] || (state.skills[id] = emptySkill());
    k.n++; if (o.ok && !o.hinted) k.ok++; if (o.hinted) k.hinted++;
    k.recent = (k.recent + (o.hinted ? 'h' : o.ok ? '1' : '0')).slice(-RECENT_LEN); k.last = now;
    (touched[id] = touched[id] || []).push(o);
  }
  for (const [id, os] of Object.entries(touched)) {
    const k = state.skills[id];
    const wasDue = k.mastered && k.due && k.due <= now;
    if (!k.mastered && k.n >= MASTER_MIN && recentOk(k.recent) >= MASTER_RECENT) {
      k.mastered = now; k.stage = 0; k.due = now + days[0] * DAY_MS; newly.push(id);
    } else if (wasDue) {
      // A review: did well → wait longer next time; struggled → review again soon. Never un-masters.
      const good = os.filter(o => o.ok && !o.hinted).length / os.length >= 0.8;
      k.stage = good ? Math.min(k.stage + 1, days.length) : 0;
      k.due = now + (k.stage < days.length ? days[k.stage] : days[days.length - 1] * 3) * DAY_MS;
    }
  }
  return newly;
}
function reviewDays(state) { const d = state.settings.reviewDays; return Array.isArray(d) && d.length ? d : [1, 3, 7]; }
function skillStatus(k, now = Date.now()) {
  if (!k || !k.n) return 'new';
  const acc = k.recent.length ? recentOk(k.recent) / k.recent.length : 0;
  if (k.n >= WEAK_MIN && acc < WEAK_BELOW) return 'practice';
  if (k.mastered) return k.due && k.due <= now ? 'review' : 'mastered';
  return 'learning';
}
// Pip's suggestion for what to do next. Order: grown-up's assignment, a skill that needs practice,
// a review that is due. Only suggests levels that are unlocked.
function recommendation(state, now = Date.now()) {
  const a = state.assignment;
  if (a && SUBJECT_KEYS.includes(a.subj) && !(a.doneDay && a.doneDay === today(new Date(now)))) {
    const lvl = Math.min(a.lvl, state.prog[a.subj].unlocked);
    return { kind: 'assigned', subj: a.subj, lvl, label: `${SUBJECTS.find(s => s.key === a.subj).name} level ${lvl}`, why: 'A grown-up picked this for today' };
  }
  if (state.settings.reviewOn === false) return null;
  const items = Object.entries(state.skills).map(([id, k]) => ({ id, k, info: skillInfo(id), st: skillStatus(k, now) })).filter(x => x.info && x.info.lvl <= state.prog[x.info.subj].unlocked);
  const weak = items.filter(x => x.st === 'practice').sort((x, y) => recentOk(x.k.recent) / x.k.recent.length - recentOk(y.k.recent) / y.k.recent.length)[0];
  if (weak) return { kind: 'practice', subj: weak.info.subj, lvl: weak.info.lvl, skill: weak.id, label: weak.info.name, why: 'Some extra practice will help' };
  const due = items.filter(x => x.st === 'review').sort((x, y) => x.k.due - y.k.due)[0];
  if (due) return { kind: 'review', subj: due.info.subj, lvl: due.info.lvl, skill: due.id, label: due.info.name, why: 'Time for a quick review' };
  return null;
}

// ---- Daily log: learning vs game vs other time, lessons, first-try accuracy ----
function dayEntry(state, day = today()) {
  const d = state.daily[day] || (state.daily[day] = Object.fromEntries(DAILY_FIELDS.map(f => [f, 0])));
  const keys = Object.keys(state.daily);
  if (keys.length > DAILY_KEEP) keys.sort((x, y) => dayNum(x) - dayNum(y)).slice(0, keys.length - DAILY_KEEP).forEach(k => delete state.daily[k]);
  return d;
}
function dayNum(key) { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).getTime(); }
function logLesson(state, outcomes, now = Date.now()) {
  const d = dayEntry(state, today(new Date(now))); d.lessons++; d.q += outcomes.length;
  d.first += outcomes.filter(o => o.ok && !o.hinted).length; d.hinted += outcomes.filter(o => o.hinted).length;
  state.stats.hinted = (state.stats.hinted || 0) + outcomes.filter(o => o.hinted).length;
  state.stats.firstOk = (state.stats.firstOk || 0) + outcomes.filter(o => o.ok && !o.hinted).length;
  state.stats.firstQ = (state.stats.firstQ || 0) + outcomes.length;
}
function weekSummary(state, now = Date.now()) {
  const days = []; for (let i = 6; i >= 0; i--) { const t = new Date(now - i * DAY_MS); const k = today(t); days.push({ key: k, date: t, ...Object.fromEntries(DAILY_FIELDS.map(f => [f, 0])), ...(state.daily[k] || {}) }); }
  const sum = f => days.reduce((s, d) => s + (d[f] || 0), 0);
  return { days, learnMin: Math.round(sum('learn') / 60), playMin: Math.round(sum('play') / 60), otherMin: Math.round(sum('other') / 60), petCareMin: Math.round(sum('petcare') / 60), petPlayMin: Math.round(sum('petplay') / 60), lessons: sum('lessons'), q: sum('q'), first: sum('first'), hinted: sum('hinted') };
}
const lanternsLit = state => SUBJECT_KEYS.reduce((n, k) => n + Object.values(state.prog[k].best).filter(b => b >= PASS_SCORE).length, 0);

// Plain-text CSV of lesson history and the past week, for the grown-up's report download.
function reportCSV(state, now = Date.now()) {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['Lanternwood progress report', state.name, new Date(now).toISOString().slice(0, 10)].map(q).join(','), '',
    ['Day', 'Learning minutes', 'Game minutes', 'Other minutes', 'Mochi care minutes', 'Mochi play minutes', 'Lessons', 'Questions', 'Right first try', 'With a hint'].map(q).join(',')];
  for (const d of weekSummary(state, now).days) rows.push([d.key, Math.round(d.learn / 60), Math.round(d.play / 60), Math.round(d.other / 60), Math.round(d.petcare / 60), Math.round(d.petplay / 60), d.lessons, d.q, d.first, d.hinted].join(','));
  rows.push('', ['Skill', 'Status', 'Answered', 'Right first try (no hint)', 'With a hint', 'Last practiced'].map(q).join(','));
  for (const [id, k] of Object.entries(state.skills)) { const info = skillInfo(id); if (!info) continue; rows.push([q(info.name), skillStatus(k, now), k.n, k.ok, k.hinted, k.last ? new Date(k.last).toISOString().slice(0, 10) : ''].join(',')); }
  rows.push('', ['Date', 'Subject', 'Level', 'Score', 'Coins'].map(q).join(','));
  for (const h of state.history) rows.push([new Date(h.t).toISOString().slice(0, 16).replace('T', ' '), h.subj, h.lvl, h.score, h.coins].join(','));
  return rows.join('\n');
}
