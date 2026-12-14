// ---------- ADV-01: playing a multi-stage adventure (screens; rules in quests.js) ----------
// M.adv = { id, stage: 'quest' | 'done', q } for upgraded destinations. The trail map (top of the panel) shows each
// stage and the clue stickers collected; Back to Map leaves at any time and nothing is lost or counted.
const FIND_DECOYS = ['🌿', '🪨', '🌰', '🍂', '🌱'];
let QT = null; // the raft clock: { q, raf, last }
function stopQuestLoop() { if (QT) { cancelAnimationFrame(QT.raf); QT = null; } }
function questMap(q) {
  const Q = QUESTS[q.id];
  return `<ol class="qmap" aria-label="Adventure trail">${Q.stages.map((st, k) => { const s = st.kind === 'fork' && q.path ? st.paths[q.path] : st, done = q.got.includes(k), now = k === q.i;
    return `<li class="qnode ${done ? 'done' : ''} ${now ? 'now' : ''}" aria-label="${esc(s.name)}${done ? ', done, clue ' + q.clues[k] : now ? ', now' : ''}"><span class="qe" aria-hidden="true">${done ? q.clues[k] : s.e}</span><small>${esc(s.name)}</small></li>`; }).join('')}</ol>`;
}
function questMsg(q) {
  const st = questStage(q), s = q.s;
  if (q.cleared) return `You found a clue sticker: ${q.clues[q.i]}! Remember it for the treasure chest.`;
  const M2 = { find: () => `Find ${s.need} mushrooms! Some hide under leaves. (${s.found} of ${s.need})`, raft: () => `Hop on the raft when it's right in front of ${S.pet.name}! (${s.hops} of ${s.need})`, fork: () => 'Two paths! Which way should we go?',
    trail: () => s.brushed ? 'Which way do the paw prints go?' : `Brush away the leaves to find the paw prints. (${s.at} of ${s.need} crossings)`, helper: () => `Hedgehog lost 3 apples! Shake the bushes to find them. (${s.got} of ${s.need})`,
    cave: () => `It's dark! Tap to shine the lantern and find ${s.need} glowing crystals. (${s.found} of ${s.need})`, chest: () => 'Tap the clue stickers in the order you found them to open the chest!',
    pattern: () => `What comes next in the crystal pattern? (${s.at} of ${s.need})`, beam: () => `Tap the mirrors to turn them. Shine the light out of the cave on the ⭐ side! (Room ${Math.min(s.room + 1, s.need)} of ${s.need})`,
    echo: () => `Listen to the crystals, then tap them in the same order. (${s.rounds} of ${s.need})`, sort: () => `Tap the crystals from the smallest to the biggest! (${s.round + 1} of ${s.need})`,
    door: () => s.rounds[s.at] ? `Open the door with ${s.rounds[s.at].want} stars! (${s.at} of ${s.need})` : '',
    stones: () => `Hop across on the rainbow! Tap the ${RAINBOW_COLS[Math.min(s.at, 4)][2]} stone. (${s.at} of ${s.need})`, bridge: () => `Fix the bridge! Pick a plank as long as the gap. (${s.at} of ${s.need})`,
    mix: () => s.wants[s.at] ? `Mix two paints to make ${s.wants[s.at]}! (${s.at} of ${s.need})` : '', colorhunt: () => s.asks[s.at] ? `Find something ${s.asks[s.at]}! (${s.at} of ${s.need})` : '',
    flutter: () => `Butterflies rest on flowers for a moment. Tap one while it rests! (${s.got} of ${s.need})`, match: () => `Find the flower pairs! (${s.pairs} of ${s.need})`,
    flowerbed: () => `Plant the flowers to look like the picture! (${s.round} of ${s.need})`, shadow: () => s.pick ? 'Now tap its shadow!' : `Tap a butterfly, then its shadow. (${s.done.length} of ${s.need})`,
    album: () => s.pick !== null ? 'Which page does it go on?' : `Put each butterfly on its own page in the album. (${s.done} of ${s.need})`,
    fishing: () => s.cast ? 'Wait for the bobber to dip… then Reel!' : `Pick where to fish: near the top, the middle or deep down. (${s.got} of ${s.need})`,
    lily: () => `Hop on the lily pads in number order: 1, 2, 3… (${s.at} of ${s.need})`, reflect: () => `The stars shine in the lake upside down! Which picture is the reflection? (${s.at} of ${s.need})`,
    boat: () => `Steer the paper boat around the rocks! (${s.passed} of ${s.need})`, discover: () => `Tap the water friends to learn about them! (${s.seen} of ${s.need})`,
    mist: () => s.cleared < 2 ? 'Something is hiding in the mist! Tap the clouds to blow them away.' : 'What is hiding in the mist? Tap a picture when you know!' };
  return (M2[st.kind] || (() => ''))();
}
function questControls(q) {
  const st = questStage(q), s = q.s;
  if (q.cleared) return `<div class="row center"><button class="btn amber" data-qact="next">${q.i >= QUESTS[q.id].stages.length - 2 ? '🧰 To the treasure!' : '➡️ Keep going'}</button></div>`;
  if (st.kind === 'fork') { const P = st.paths; return `<div class="advchoice"><button class="btn" data-qpath="left">⬅️ ${P.left.e} ${esc(P.left.name)}</button><button class="btn" data-qpath="right">${P.right.e} ${esc(P.right.name)} ➡️</button></div>`; }
  if (st.kind === 'raft') return '<div class="row center"><button class="btn big" data-qact="jump">🐸 Hop!</button></div>';
  if (st.kind === 'trail') return s.brushed ? '<div class="advchoice"><button class="btn" data-qway="left">⬅️ Left</button><button class="btn" data-qway="right">Right ➡️</button></div>' : '<div class="row center"><button class="btn" data-qact="brush">🍂 Brush the leaves</button></div>';
  if (st.kind === 'pattern') { const row = s.rows[s.at]; return row ? `<div class="qopts">${row.opts.map(o => `<button class="qkey big" data-qpick="${o}" aria-label="${o}">${o}</button>`).join('')}</div>` : ''; }
  if (st.kind === 'echo') return `<div class="row center"><button class="btn ghost" data-qact="listen">👂 Listen</button></div>`;
  if (st.kind === 'mix') { const w = s.wants[s.at]; return `<div class="qopts">${['red', 'yellow', 'blue'].map(c => `<button class="qpaint p-${c} ${s.picks.includes(c) ? 'sel' : ''}" data-qpaint="${c}" aria-pressed="${s.picks.includes(c)}" aria-label="${c} paint">🎨<small>${c}</small></button>`).join('')}</div>${w ? `<p class="center small">Make <span class="qswatch p-${w}"></span> ${w}</p>` : ''}`; }
  if (st.kind === 'mist' && s.cleared >= 2) return `<div class="qopts">${s.opts.map((o, i) => `<button class="qkey big" data-qguess="${i}" aria-label="${o[1]}">${o[0]}</button>`).join('')}</div>`;
  if (st.kind === 'flowerbed') return `<div class="qopts">${MATCH_FLOWERS.slice(0, 4).map(f => `<button class="qkey big" data-qflower="${f}" aria-label="${f}">${f}</button>`).join('')}</div>`;
  if (st.kind === 'fishing') return s.cast ? '<div class="row center"><button class="btn big" data-qact="reel">🎣 Reel!</button><button class="btn ghost" data-qact="uncast">↩️ Fish somewhere else</button></div>'
    : `<div class="qopts">${['Near the top', 'Middle', 'Deep down'].map((n, d) => `<button class="btn" data-qdepth="${d}">${['🌊', '🐟', '🐚'][d]} ${n}</button>`).join('')}</div>`;
  if (st.kind === 'reflect') { const r = s.rounds[Math.min(s.at, s.need - 1)]; return `<div class="qopts">${r.opts.map((o, i) => `<button class="qrefl" data-qrefl="${i}" aria-label="Reflection picture ${i + 1}">${starGrid(o)}</button>`).join('')}</div>`; }
  if (st.kind === 'boat') return '<div class="row center"><button class="btn big" data-qact="left" aria-label="Steer left">⬅️</button><button class="btn big" data-qact="right" aria-label="Steer right">➡️</button></div>';
  if (st.kind === 'bridge') return `<div class="qplanks" role="group" aria-label="Planks">${s.planks.map((p, k) => `<button class="qplank n${p.n}" data-qplank="${k}" ${p.used ? 'disabled' : ''} aria-label="Plank ${p.n} long${p.used ? ', used' : ''}">${'🪵'.repeat(p.n)}</button>`).join('')}</div>`;
  if (st.kind === 'chest') return `<div class="qslots" aria-label="Your code">${q.clues.map((_, k) => `<span class="qslot">${s.entry[k] || ''}</span>`).join('')}</div><div class="qkeys">${QUEST_CLUES.map(c => `<button class="qkey" data-qsym="${c}" aria-label="Sticker ${c}">${c}</button>`).join('')}<button class="qkey" data-qact="back" aria-label="Take one back">⌫</button></div>`;
  return '';
}
function questScene(q) {
  const st = questStage(q), s = q.s;
  if (st.kind === 'find') return s.items.map((it, k) => it.done ? (it.target ? `<span class="qitem got" style="left:${it.x}%;top:${it.y}%" aria-hidden="true">✨</span>` : '') : `<button class="qitem" data-qtap="${k}" style="left:${it.x}%;top:${it.y}%" aria-label="${it.leaf ? 'Leaf pile' : it.target ? 'Mushroom' : 'Something in the grass'}">${it.leaf ? '🍂' : it.target ? '🍄' : FIND_DECOYS[k % FIND_DECOYS.length]}</button>`).join('');
  if (st.kind === 'raft') return `<div class="qwater" aria-hidden="true"></div><span class="qspot" aria-hidden="true"></span><span class="qraft" id="qraft" style="left:${raftX(s, s.t || 0)}%" aria-hidden="true">🛶</span><div class="qhops" aria-hidden="true">${'🪵'.repeat(s.hops)}</div>`;
  if (st.kind === 'fork') return `<span class="qsign" aria-hidden="true">🪧</span><span class="qpathl" aria-hidden="true">⬅️${st.paths.left.e}</span><span class="qpathr" aria-hidden="true">${st.paths.right.e}➡️</span>`;
  if (st.kind === 'trail') return `<span class="qsign" aria-hidden="true">🪧</span><span class="qleaves ${s.brushed ? 'away' : ''}" aria-hidden="true">${s.brushed ? (s.ways[s.at] === 'left' ? '⬅️🐾🐾' : '🐾🐾➡️') : '🍂🍂🍂'}</span><div class="qhops" aria-hidden="true">${'🐾'.repeat(s.at)}</div>`;
  if (st.kind === 'helper') return `<span class="qhog" aria-hidden="true">🦔🧺${'🍎'.repeat(s.got)}</span>${s.bushes.map((b, k) => `<button class="qbush ${b.shaken ? 'shaken' : ''}" data-qbush="${k}" style="left:${12 + (k % 3) * 34}%;top:${k < 3 ? 34 : 64}%" ${b.shaken ? 'disabled' : ''} aria-label="Bush ${k + 1}${b.shaken ? (b.apple ? ', apple found' : ', just leaves') : ''}">🌳${b.shaken && b.apple ? '<i>🍎</i>' : ''}</button>`).join('')}`;
  if (st.kind === 'cave') return `<div class="qdark" id="qdark" role="application" aria-label="Dark cave: tap to shine the lantern">${s.lights.map(l => `<span class="qlight" style="left:${l.x}%;top:${l.y}%"></span>`).join('')}${s.gems.map(g => `<span class="qgem ${g.done ? 'got' : ''}" style="left:${g.x}%;top:${g.y}%" aria-hidden="true">💎</span>`).join('')}</div>`;
  if (st.kind === 'chest') return `<span class="qchest" aria-hidden="true">🧰</span>`;
  if (st.kind === 'pattern') { const row = s.rows[Math.min(s.at, s.need - 1)]; return `<div class="qrow" aria-label="Pattern">${row.seq.map(c => `<span>${c}</span>`).join('')}<span class="qq">❓</span></div>`; }
  if (st.kind === 'beam' && s.room >= s.need) return '<span class="qchest" aria-hidden="true">🌟</span>';
  if (st.kind === 'beam') { const R = BEAM_ROOMS[Math.min(s.room, s.need - 1)], lit = new Set(beamTrace(s).path), on = beamLit(s), cells = [];
    for (let y = 0; y < R.rows; y++) { cells.push(`<span class="bedge" aria-hidden="true">${y === R.from ? '🔦' : ''}</span>`);
      for (let x = 0; x < R.cols; x++) { const k = x + ',' + y, m = s.m[k]; cells.push(m ? `<button class="bcell mirror ${lit.has(k) ? 'lit' : ''}" data-qmirror="${k}" aria-label="Mirror, tap to turn">${m === '/' ? '╱' : '╲'}</button>` : `<span class="bcell ${lit.has(k) ? 'lit' : ''}" aria-hidden="true"></span>`); }
      cells.push(`<span class="bedge" aria-hidden="true">${y === R.to ? (on ? '🌟' : '⭐') : ''}</span>`); }
    return `<div class="bgrid2" style="--bc:${R.cols + 2};--br:${R.rows}">${cells.join('')}</div>`; }
  if (st.kind === 'echo') return `<div class="qecho">${CRYSTALS.slice(0, 4).map((c, k) => `<button class="qcrys" id="qe${k}" data-qecho="${k}" aria-label="Crystal ${k + 1}">${c}</button>`).join('')}</div>`;
  if (st.kind === 'sort') return `<div class="qsort">${s.sizes.map((n, k) => `<button class="qcrys sz${n} ${s.placed.includes(k) ? 'placed' : ''}" data-qsort="${k}" ${s.placed.includes(k) ? 'disabled' : ''} aria-label="Crystal size ${n}${s.placed.includes(k) ? ', in line' : ''}" style="font-size:${18 + n * 9}px">💎</button>`).join('')}</div>`;
  if (st.kind === 'door') { const r = s.rounds[Math.min(s.at, s.need - 1)]; return `<div class="qdoors">${r.counts.map((n, k) => `<button class="qdoor" data-qdoor="${k}" aria-label="Door with ${n} stars"><b>🚪</b><span>${'⭐'.repeat(n)}</span></button>`).join('')}</div>`; }
  if (st.kind === 'stones') { const row = s.rows[Math.min(s.at, s.need - 1)]; return `<div class="qwater falls" aria-hidden="true"></div><div class="qhops" aria-hidden="true">${RAINBOW_COLS.slice(0, s.at).map(c => c[1]).join('')}</div><div class="qstones">${row.map((c, k) => `<button class="qstone p-${c}" data-qstone="${k}" aria-label="${c} stone"></button>`).join('')}</div>`; }
  if (st.kind === 'bridge') return `<div class="qwater falls" aria-hidden="true"></div><div class="qbridge" aria-label="Bridge">${s.gaps.map((n, k) => `<span class="qgap n${n} ${k < s.at ? 'fixed' : k === s.at ? 'now' : ''}" aria-label="Gap ${n} long${k < s.at ? ', fixed' : ''}">${k < s.at ? '🪵'.repeat(n) : '·'.repeat(n)}</span>`).join('<span class="qplankok">🪵</span>')}</div>`;
  if (st.kind === 'mix') return `<div class="qpot ${s.made ? 'p-' + s.made : ''}" aria-hidden="true">🫙</div>`;
  if (st.kind === 'colorhunt') return s.things.map((t, k) => t.done ? `<span class="qitem got" style="left:${t.x}%;top:${t.y}%" aria-hidden="true">✨</span>` : `<button class="qitem" data-qhunt="${k}" style="left:${t.x}%;top:${t.y}%" aria-label="Something ${t.c}">${COLOR_THINGS[t.c]}</button>`).join('');
  if (st.kind === 'flutter') return MATCH_FLOWERS.slice(0, 5).map((f, k) => `<span class="qflow" style="left:${12 + k * 19}%;top:${k % 2 ? 78 : 64}%" aria-hidden="true">${f}</span>`).join('') + s.bf.map((b, k) => { const p = flutterPos(b, s.t || 0); return b.done ? '' : `<button class="qbf bf-${b.kind} ${p.resting ? 'resting' : ''}" id="qbf${k}" data-qbf="${k}" style="left:${p.x}%;top:${p.y}%" aria-label="${b.kind} butterfly">🦋</button>`; }).join('') + `<div class="qhops" aria-hidden="true">${'🦋'.repeat(s.got)}</div>`;
  if (st.kind === 'match') return `<div class="qcards">${s.cards.map((c, k) => `<button class="pcard ${c.open || c.done ? 'open' : ''}" data-qcard="${k}" ${c.done ? 'disabled' : ''} aria-label="${c.open || c.done ? c.e : 'Card ' + (k + 1)}">${c.open || c.done ? c.e : '🍃'}</button>`).join('')}</div>`;
  if (st.kind === 'flowerbed') { const want = s.want[Math.min(s.round, s.need - 1)]; return `<div class="qbedwant" aria-label="The picture: ${want.join(' ')}">🖼️ ${want.join('')}</div><div class="qbed">${s.bed.map((f, i) => `<button class="qslot2" data-qbed="${i}" aria-label="Flower spot ${i + 1}${f ? ': ' + f + ', tap to take it out' : ''}">${f || '🟫'}</button>`).join('')}</div>`; }
  if (st.kind === 'shadow') return `<div class="qcol l">${s.kinds.map(k => `<button class="qbf bf-${k} ${s.pick === k ? 'sel' : ''} ${s.done.includes(k) ? 'placed' : ''}" data-qshb="${k}" ${s.done.includes(k) ? 'disabled' : ''} aria-label="${k} butterfly">🦋</button>`).join('')}</div><div class="qcol r">${s.shadows.map(k => `<button class="qbf shadow sh-${k} ${s.done.includes(k) ? 'lit' : ''}" data-qshs="${k}" aria-label="A shadow">🦋</button>`).join('')}</div>`;
  if (st.kind === 'album') return `<div class="qalbum">${s.pages.map(pg => `<button class="qpage bf-${pg}" data-qpage="${pg}" aria-label="${pg} page">📒<span>${s.loose.filter(b => b.done && b.k === pg).map(() => '🦋').join('')}</span></button>`).join('')}</div><div class="qloose">${s.loose.map((b, i) => b.done ? '' : `<button class="qbf bf-${b.k} ${s.pick === i ? 'sel' : ''}" data-qloose="${i}" aria-label="${b.k} butterfly">🦋</button>`).join('')}</div>`;
  if (st.kind === 'fishing') return `<div class="qlake" aria-hidden="true"></div>${s.fish.map((f, k) => `<span class="qfish" id="qfish${k}" style="left:${fishX(f, s.t || 0)}%;top:${48 + f.d * 16}%" aria-hidden="true">🐟</span>`).join('')}${s.cast ? `<span class="qline" style="height:${40 + s.depth * 16}%" aria-hidden="true"></span><span class="qbob" id="qbob" aria-hidden="true">🔴</span>` : ''}<div class="qhops" aria-hidden="true">${'🐟'.repeat(s.got)}</div>`;
  if (st.kind === 'lily') return `<div class="qlake full" aria-hidden="true"></div>${s.pads.map((p, k) => `<button class="qpad ${p.n && p.n <= s.at ? 'done' : ''}" data-qlily="${k}" style="left:${p.x}%;top:${p.y}%" aria-label="Lily pad ${p.n || p.n2}">🪷<b>${p.n || p.n2}</b>${p.n === s.at ? '<i>🐸</i>' : ''}</button>`).join('')}`;
  if (st.kind === 'reflect') { const r = s.rounds[Math.min(s.at, s.need - 1)]; return `<div class="qsky" aria-label="Stars in the sky">${starGrid(r.sky)}</div><div class="qlake" aria-hidden="true"></div>`; }
  if (st.kind === 'boat') return `<div class="qlake full" aria-hidden="true"></div>${[0, 1, 2].map(l => `<button class="qlane" data-qlane="${l}" style="left:${l * 33.3}%" aria-label="Lane ${l + 1}"></button>`).join('')}<div id="qrocks"></div><span class="qboat" id="qboat" style="left:${16.6 + s.lane * 33.3}%" aria-hidden="true">⛵</span><div class="qhops" aria-hidden="true">${s.passed} / ${s.need}</div>`;
  if (st.kind === 'discover') return `<div class="qlake full" aria-hidden="true"></div>${s.things.map((t, k) => `<button class="qitem ${t.seen ? 'seen' : ''}" data-qfind="${k}" style="left:${t.x}%;top:${t.y}%" aria-label="${t.seen ? 'Seen' : 'A water friend'}">${t.e}</button>`).join('')}`;
  if (st.kind === 'mist') return `<span class="qmistpic" aria-hidden="true">${s.pic[0]}</span><div class="qfog">${s.fog.map((f, k) => f ? `<button class="qcloud" data-qfog="${k}" aria-label="Cloud, tap to blow it away">☁️</button>` : '<span></span>').join('')}</div>`;
  return '';
}
function questView(p, a, st) {
  const q = st.q, bg = a.bg ? `<img class="mbg" src="art/${a.bg}.${a.bg.startsWith('mochi/') ? 'svg' : 'webp'}" alt="" decoding="async">` : '';
  const kind = questStage(q).kind;
  const ctl = `<div class="carebox advqbox">${questMap(q)}<p class="caremsg" id="qmsg" aria-live="polite">${esc(q.msg || questMsg(q))}</p>${questControls(q)}</div>`;
  return `<div class="mlayout advlayout"><div class="mctl">${ctl}</div><div class="mscene"><div class="mroom advscene qscene q-${kind}" id="stage">${bg}<div class="advmochi" aria-hidden="true">${mochiFigure(p, q.cleared ? 'happy' : 'curious', q.cleared ? 'react-jump' : '')}</div><div class="qlayer">${questScene(q)}</div></div></div></div>`;
}
function questCleared(q) { q.cleared = true; q.msg = null; SFX.good(); render(); speak(questMsg(q)); }
function questSay(q, t) { q.msg = t; const m = $('#qmsg'); if (m) m.textContent = t; speak(t); }
// Input. Returns true when handled.
function questHandle(d, t) {
  const st = M.adv; if (!st || !st.q || st.stage !== 'quest') return false; const q = st.q, s = q.s, kind = questStage(q).kind;
  if (d.qact === 'next' && q.cleared) { q.cleared = false; q.msg = null; stopQuestLoop(); if (questAdvance(q) === 'done') return finishAdventure(), true; SFX.tap(); render(); speak(questMsg(q)); return true; }
  if (q.cleared) return true;
  if (d.qpath) { if (questPickPath(q, d.qpath)) { SFX.tap(); q.msg = null; render(); speak(questMsg(q)); if (questStage(q).kind === 'echo') Timers.later(() => playEcho(q), 1800); } return true; }
  if (d.qtap !== undefined && kind === 'find') {
    const r = findTap(s, +d.qtap); if (r === 'clear') return questCleared(q), true;
    q.msg = { peek: 'A mushroom was hiding under there!', leaf: 'Just leaves here.', decoy: 'Not a mushroom. Keep looking!', found: null }[r] || null; SFX[r === 'found' || r === 'peek' ? 'pop' : 'tap'](); render(); if (q.msg) speak(q.msg); return true;
  }
  if (d.qact === 'jump' && kind === 'raft') {
    const r = raftJump(s, s.t || 0); if (r === 'clear') return questCleared(q), true;
    if (r === 'hop') { SFX.pop(); q.msg = 'Hop! Onto the next stream!'; render(); speak(q.msg); return true; }
    SFX.tap(); questSay(q, r === 'early' ? 'Wait for it… the raft is still coming!' : 'Oops, it floated past. It will come back!'); return true;
  }
  if (d.qact === 'brush' && kind === 'trail') { trailBrush(s); SFX.pop(); q.msg = null; render(); speak(questMsg(q)); return true; }
  if (d.qway && kind === 'trail') { const r = trailPick(s, d.qway); if (r === 'clear') return questCleared(q), true; if (r === 'wrong') { SFX.tap(); questSay(q, 'Hmm, no paw prints that way. Look again!'); return true; } SFX.good(); q.msg = 'This way! Another crossing ahead.'; render(); speak(q.msg); return true; }
  if (d.qbush !== undefined && kind === 'helper') { const r = helperShake(s, +d.qbush); if (r === 'clear') return questCleared(q), true; q.msg = r === 'apple' ? 'An apple! Hedgehog is so happy!' : r === 'empty' ? 'Just leaves in this one.' : null; SFX[r === 'apple' ? 'pop' : 'tap'](); render(); if (q.msg) speak(q.msg); return true; }
  if (d.qsym && kind === 'chest') { const r = chestEnter(q, d.qsym); SFX.tap(); if (r === 'clear') { SFX.win(); return finishAdventure(), true; } q.msg = r === 'wrong' ? 'The lock didn\'t open. Look at the trail map and try again!' : null; render(); if (q.msg) speak(q.msg); return true; }
  if (d.qact === 'back' && kind === 'chest') { chestBack(q); render(); return true; }
  const say = (r, ok, msgs) => { if (r === 'clear') return questCleared(q), true; q.msg = msgs[r] || null; SFX[ok.includes(r) ? 'pop' : 'tap'](); render(); if (q.msg) speak(q.msg); return true; };
  if (d.qpick && kind === 'pattern') return say(patternPick(s, d.qpick), ['right'], { right: 'Yes! Here\'s another pattern.', wrong: 'Look again: what repeats?' });
  if (d.qmirror && kind === 'beam') { const r = beamTap(s, d.qmirror); tone(660, .05, 'triangle');
    if (r === 'lit') { SFX.good(); const n = beamNext(s); if (n === 'clear') return questCleared(q), true; q.msg = 'The light got out! Next room.'; render(); speak(q.msg); return true; }
    q.msg = null; render(); return true; }
  if (d.qact === 'listen' && kind === 'echo') { playEcho(q); return true; }
  if (d.qecho !== undefined && kind === 'echo') { if (q.echoing) return true; const k = +d.qecho; tone(ECHO_NOTES[k], .25, 'sine', 0, .2);
    const r = echoTap(s, k); if (r === 'ok') return true; if (r === 'round') { q.msg = 'Yes! Now a longer one.'; render(); speak(q.msg); Timers.later(() => playEcho(q), 1200); return true; }
    return say(r, [], { oops: 'Oops! Listen again.' }); }
  if (d.qsort !== undefined && kind === 'sort') return say(sortTap(s, +d.qsort), ['right', 'round'], { wrong: 'Hmm, is there a smaller one?', round: 'Now five crystals!' });
  if (d.qdoor !== undefined && kind === 'door') return say(doorPick(s, +d.qdoor), ['right'], { right: 'The door opens! One more door.', wrong: 'Count the stars again!' });
  if (d.qstone !== undefined && kind === 'stones') return say(stonePick(s, +d.qstone), ['right'], { right: 'Hop!', wrong: 'Remember the rainbow: red, orange, yellow, green, blue!' });
  if (d.qplank !== undefined && kind === 'bridge') return say(bridgePick(s, +d.qplank), ['right'], { right: 'It fits!', short: 'Too short! Try a longer plank.', long: 'Too long! Try a shorter plank.' });
  if (d.qpaint && kind === 'mix') { const r = mixPick(s, d.qpaint); return say(r, ['right', 'more'], { right: `You made ${s.made}!`, wrong: `That makes ${s.made}! Try a different pair.` }); }
  if (d.qhunt !== undefined && kind === 'colorhunt') return say(huntPick(s, +d.qhunt), ['right'], { right: 'You found it!', wrong: `That's not ${s.asks[s.at]}. Look again!` });
  if (d.qbf !== undefined && kind === 'flutter') return say(flutterTap(s, +d.qbf, s.t || 0), ['caught'], { caught: 'Got one! So gently.', flying: 'Too fast! Wait until it rests on a flower.' });
  if (d.qcard !== undefined && kind === 'match') { const r = matchFlip(s, +d.qcard); if (r === 'miss') { render(); const sid = M.sid; Timers.later(() => { if (M.sid === sid && M.adv?.q === q) { matchHide(s); render(); } }, 900); SFX.tap(); return true; } return say(r, ['pair'], { pair: 'A pair!' }); }
  if (d.qflower && kind === 'flowerbed') { const i = s.bed.indexOf(null); if (i < 0) return true; return say(bedPlant(s, i, d.qflower), ['planted', 'right'], { right: 'Just like the picture! Here\'s another.', wrong: 'Not quite like the picture. Tap a flower in the bed to take it out.' }); }
  if (d.qbed !== undefined && kind === 'flowerbed') { s.bed[+d.qbed] = null; SFX.tap(); q.msg = null; render(); return true; }
  if (d.qshb && kind === 'shadow') { s.pick = d.qshb; SFX.tap(); q.msg = null; render(); return true; }
  if (d.qshs && kind === 'shadow') { if (!s.pick) return true; const r = shadowMatch(s, s.pick, d.qshs); s.pick = null; return say(r, ['right'], { right: 'A perfect match!', wrong: 'That shadow has a different shape or size. Try another!' }); }
  if (d.qloose !== undefined && kind === 'album') { s.pick = +d.qloose; SFX.tap(); q.msg = null; render(); return true; }
  if (d.qpage && kind === 'album') { if (s.pick === null) return true; const r = albumPut(s, s.pick, d.qpage); s.pick = null; return say(r, ['right'], { wrong: 'Look at the colors: which page matches?' }); }
  if (d.qdepth !== undefined && kind === 'fishing') { fishCast(s, +d.qdepth); SFX.pop(); q.msg = null; render(); return true; }
  if (d.qact === 'uncast' && kind === 'fishing') { s.cast = false; q.msg = null; render(); return true; }
  if (d.qact === 'reel' && kind === 'fishing') return say(fishReel(s, s.t || 0), ['fish'], { fish: 'A fish! Hello, fishy! (Back it goes.)', empty: 'Not yet! Wait for the bobber to dip.' });
  if (d.qlily !== undefined && kind === 'lily') return say(lilyHop(s, +d.qlily), ['hop'], { wrong: `Which number comes after ${s.at || 'the start'}? Look for ${s.at + 1}!` });
  if (d.qrefl !== undefined && kind === 'reflect') return say(reflectPick(s, +d.qrefl), ['right'], { right: 'Yes! Upside down, like in water.', wrong: 'Hmm. In water, the top goes to the bottom. Try again!' });
  if ((d.qact === 'left' || d.qact === 'right') && kind === 'boat') { boatSteer(s, s.lane + (d.qact === 'left' ? -1 : 1)); SFX.tap(); const b = $('#qboat'); if (b) b.style.left = (16.6 + s.lane * 33.3) + '%'; return true; }
  if (d.qlane !== undefined && kind === 'boat') { boatSteer(s, +d.qlane); SFX.tap(); const b = $('#qboat'); if (b) b.style.left = (16.6 + s.lane * 33.3) + '%'; return true; }
  if (d.qfind !== undefined && kind === 'discover') { const th = s.things[+d.qfind], r = discoverTap(s, +d.qfind); if (r === 'again') return true; q.msg = `${th.e} ${th.fact}`; SFX.pop(); if (r === 'clear') { speak(th.fact); q.lastFact = q.msg; return questCleared(q), true; } render(); speak(th.fact); return true; }
  if (d.qfog !== undefined && kind === 'mist') return say(mistWipe(s, +d.qfog), ['wiped'], {});
  if (d.qguess !== undefined && kind === 'mist') return say(mistGuess(s, +d.qguess), [], { wrong: 'Not quite! Blow away another cloud and look again.' });
  return false;
}
function caveTap(e) {
  const st = M.adv, q = st && st.q; if (!q || q.cleared || questStage(q).kind !== 'cave') return;
  const el = $('#qdark'), r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
  const res = caveShine(q.s, x, y); if (res === 'clear') return questCleared(q);
  q.msg = res === 'gem' ? 'A glowing crystal!' : null; SFX[res === 'gem' ? 'pop' : 'tap'](); render(); if (q.msg) speak(q.msg);
}
// After each render: the cave listens for taps; the raft drifts (paused while hidden).
function afterQuestRender() {
  const st = M.adv, q = st && st.q; if (!q || st.stage !== 'quest') return stopQuestLoop();
  const dark = $('#qdark'); if (dark) dark.addEventListener('pointerdown', caveTap);
  if (['raft', 'flutter', 'fishing', 'boat'].includes(questStage(q).kind) && !q.cleared) {
    if (QT && QT.q === q && QT.i === q.i) return;
    stopQuestLoop(); const s = q.s; s.t = s.t || 0; QT = { q, i: q.i, last: 0 };
    const frame = ts => { if (!QT || QT.q !== M.adv?.q || cur.screen !== 'pet' || M.view !== 'adv' || q.cleared) return stopQuestLoop();
      if (!QT.last || isHidden()) QT.last = ts; s.t += Math.min(0.1, (ts - QT.last) / 1000) * (calm() ? 0.7 : 1); QT.last = ts;
      questTick(q, s); if (q.cleared) return stopQuestLoop(); QT.raf = requestAnimationFrame(frame); };
    QT.raf = requestAnimationFrame(frame);
  } else stopQuestLoop();
}

const ECHO_NOTES = [523, 659, 784, 988];
function playEcho(q) {
  const s = q.s, sid = M.sid; if (q.echoing || q.cleared || !s || s.kind !== 'echo' || M.adv?.q !== q) return; q.echoing = true; q.msg = 'Listen…'; render();
  s.seq.slice(0, s.len).forEach((k, j) => Timers.later(() => { if (M.sid !== sid) return; tone(ECHO_NOTES[k], .3, 'sine', 0, .2); const b = $('#qe' + k); if (b) { b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 450); } }, 300 + j * 650));
  Timers.later(() => { q.echoing = false; if (M.sid !== sid) return; q.msg = 'Your turn!'; s.pos = 0; render(); }, 300 + s.len * 650);
}

const starGrid = dots => `<span class="sgrid">${Array.from({ length: 9 }, (_, i) => `<i class="${dots.includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
// One frame of a moving stage: move things on screen without a full redraw.
function questTick(q, s) {
  if (s.kind === 'raft') { const el = $('#qraft'); if (el) el.style.left = raftX(s, s.t) + '%'; }
  if (s.kind === 'flutter') s.bf.forEach((b, k) => { const el = $('#qbf' + k); if (!el) return; const p = flutterPos(b, s.t); el.style.left = p.x + '%'; el.style.top = p.y + '%'; el.classList.toggle('resting', p.resting); });
  if (s.kind === 'fishing') { s.fish.forEach((f, k) => { const el = $('#qfish' + k); if (el) { el.style.left = fishX(f, s.t) + '%'; el.style.transform = `translate(-50%,-50%) scaleX(${f.v > 0 ? -1 : 1})`; } }); const b = $('#qbob'); if (b) b.classList.toggle('dip', fishNibble(s, s.t)); }
  if (s.kind === 'boat') {
    const ev = boatStep(s, 0); // (time already advanced by the caller)
    for (const e of ev) { if (e === 'clear') return questCleared(q); if (e === 'bump') { SFX.tap(); questSay(q, 'Bump! Boats are tough. Keep steering!'); } }
    const box = $('#qrocks'); if (box) box.innerHTML = s.rocks.filter(r => !r.done && r.at - s.t < 3).map(r => `<span class="qrock" style="left:${16.6 + r.lane * 33.3}%;top:${Math.min(86, 86 - (r.at - s.t) * 26)}%">🪨</span>`).join('');
    const hop = document.querySelector('.q-boat .qhops'); if (hop) hop.textContent = `${s.passed} / ${s.need}`;
  }
}
