// ---------- READING ----------
const BEGIN = {
  b: ['🐝 bee', '🐻 bear', '🍌 banana', '🚌 bus', '🦋 butterfly'], c: ['🐱 cat', '🎂 cake', '🚗 car', '🐮 cow'], d: ['🐶 dog', '🦆 duck', '🥁 drum', '🦌 deer'],
  f: ['🐟 fish', '🦊 fox', '🐸 frog', '🍟 fries'], g: ['🐐 goat', '🍇 grapes', '🎁 gift', '👻 ghost'], h: ['🎩 hat', '🐴 horse', '🏠 house', '❤️ heart'],
  j: ['🧃 juice', '🪼 jellyfish', '🫙 jar'], k: ['🪁 kite', '🔑 key', '🐨 koala', '🦘 kangaroo'], l: ['🦁 lion', '🍋 lemon', '🍃 leaf', '🦙 llama'],
  m: ['🌙 moon', '🐭 mouse', '🥛 milk', '🐒 monkey'], n: ['👃 nose', '🪺 nest', '🥜 nut', '🍜 noodles'], p: ['🐷 pig', '🍕 pizza', '🍐 pear', '🐧 penguin'],
  r: ['🐰 rabbit', '🌧️ rain', '💍 ring', '🤖 robot'], s: ['☀️ sun', '🐍 snake', '🧦 sock', '⭐ star'], t: ['🐯 tiger', '🌳 tree', '⛺ tent', '🐢 turtle'],
  v: ['🚐 van', '🎻 violin', '🌋 volcano'], w: ['🪱 worm', '🍉 watermelon', '🐺 wolf', '🌊 wave'], y: ['🧶 yarn', '🪀 yo-yo'], z: ['🦓 zebra']
};
const CVC = ['🐱 cat', '🐶 dog', '🐷 pig', '🎩 hat', '☀️ sun', '🚌 bus', '🛏️ bed', '🦇 bat', '🦊 fox', '🐔 hen', '📦 box', '🗺️ map', '🖊️ pen', '🐛 bug', '🕸️ web', '🪵 log', '🚐 van', '🥜 nut', '🧢 cap', '🔟 ten', '🐜 ant', '🥚 egg', '🪤 trap'].filter(w => w.split(' ')[1].length === 3);
const VOWELS = ['a', 'e', 'i', 'o', 'u'];
const FAMILIES = { at: ['cat', 'hat', 'bat', 'mat', 'rat', 'sat'], ig: ['pig', 'dig', 'wig', 'big', 'fig'], og: ['dog', 'log', 'frog', 'fog', 'jog'], un: ['sun', 'run', 'bun', 'fun'],
  en: ['hen', 'ten', 'pen', 'men'], ug: ['bug', 'rug', 'hug', 'mug'], op: ['top', 'hop', 'mop', 'stop'], ake: ['cake', 'lake', 'snake', 'rake'],
  ing: ['ring', 'king', 'sing', 'wing'], ell: ['bell', 'shell', 'well', 'tell'], ee: ['bee', 'tree', 'see', 'three'], ight: ['night', 'light', 'right', 'bright'] };
const SIGHT = [
  'a and away big blue can come down find for funny go help here I in is it jump little look make me my not one play red run said see the three to two up we where yellow you'.split(' '),
  'all am are at ate be black brown but came did do eat four get good have he into like must new no now on our out please pretty ran ride saw say she so soon that there they this too under want was well went what white who will with yes'.split(' '),
  'after again an any as ask by could every fly from give going had has her him his how just know let live may of old once open over put round some stop take thank them then think walk were when'.split(' '),
  'always around because been before best both buy call cold does fast first five found gave goes green its made many off or pull read right sing sit sleep tell their these those upon us use very wash which why wish work would write your'.split(' '),
  'about better bring carry clean cut done draw drink eight fall far full got grow hold hot hurt if keep kind laugh light long much myself never only own pick seven shall show six small start ten today together try warm'.split(' ')
];
function sightQ(listIdx) {
  const pool = SIGHT.slice(0, listIdx + 1).flat();
  const list = SIGHT[listIdx];
  const w = R.pick(list);
  // distractors: similar first letter or length
  const sim = pool.filter(x => x !== w && (x[0] === w[0] || Math.abs(x.length - w.length) <= 0)).concat(R.sample(pool, 6));
  return MC('Find the word you hear. 🔊', w, R.shuffle([...new Set(sim)]).filter(x => x !== w), { say: `Find the word: ${w}.`, style: 'word', autoSay: true, explain: `This word is "${w}". It is spelled ${w.split('').join('-')}.` });
}
function beginSoundQ() {
  const letters = Object.keys(BEGIN);
  const L = R.pick(letters);
  const correct = R.pick(BEGIN[L]);
  const wrongs = R.sample(letters.filter(x => x !== L && !(L === 'c' && x === 'k') && !(L === 'k' && x === 'c')).map(x => R.pick(BEGIN[x])), 3);
  return MC(`Which one starts with <span class="hl">${L.toUpperCase()} ${L}</span>?`, correct, wrongs, { style: 'emoji', label: labelItem, say: `Which picture starts with the letter ${L.toUpperCase()}?`, explain: `${correct.split(' ').slice(1).join(' ')} starts with ${L}. Say it slowly and listen to the first sound.` });
}
function letterForPicQ() {
  const letters = Object.keys(BEGIN);
  const L = R.pick(letters), item = R.pick(BEGIN[L]);
  const [e, word] = item.split(' ');
  return MC('What letter does this start with?', L, R.others(letters, [L, L === 'c' ? 'k' : L === 'k' ? 'c' : L], 3), { visual: `<div class="bigemoji">${e}</div>`, say: `This is a ${word}. What letter does ${word} start with?`, style: 'num', explain: `${word} starts with ${L}.` });
}
function caseQ() {
  const L = R.pick('abdefghjmnqrty'.split(''));
  const confuse = { b: 'dpq', d: 'bpq', p: 'bdq', q: 'bdp', m: 'nwh', n: 'mhu' };
  const pool = (confuse[L] || '').split('').concat(R.sample('abcdefghijklmnopqrstuvwxyz'.split('').filter(x => x !== L), 4));
  return MC(`Find the small letter for <span class="hl">${L.toUpperCase()}</span>`, L, pool, { style: 'num', say: `Find the lowercase letter that matches capital ${L.toUpperCase()}.`, explain: `Big ${L.toUpperCase()} and small ${L} are the same letter.` });
}
function picWordQ(list, mutate) {
  const item = R.pick(list); const [e, w] = item.split(' ');
  let wrongs = mutate(w);
  return MC('Which word matches the picture?', w, R.shuffle(wrongs), { visual: `<div class="bigemoji">${e}</div>`, style: 'word', say: 'Which word matches the picture?', explain: `The picture is a ${w}. Sound it out: ${w.split('').join('-')}.` });
}
function vowelSwaps(w) { const out = []; for (let i = 0; i < w.length; i++) if (VOWELS.includes(w[i])) for (const v of VOWELS) if (v !== w[i]) out.push(w.slice(0, i) + v + w.slice(i + 1)); return R.shuffle(out); }
function consSwaps(w) { const c = 'bcdfghlmnprstw'; const out = []; out.push(R.pick(c) + w.slice(1)); out.push(w.slice(0, -1) + R.pick(c)); return out; }
function missingVowelQ() {
  const item = R.pick(CVC); const [e, w] = item.split(' ');
  const i = [...w].findIndex(ch => VOWELS.includes(ch));
  const shown = w.slice(0, i) + '_' + w.slice(i + 1);
  return MC(`<span class="spell">${shown}</span>`, w[i], VOWELS.filter(v => v !== w[i]), { visual: `<div class="bigemoji">${e}</div>`, say: `This is a ${w}. What letter is missing?`, style: 'num', explain: `${w} is spelled ${w.split('').join('-')}. The missing letter is ${w[i]}.` });
}
function rhymeQ() {
  const fams = Object.keys(FAMILIES); const f = R.pick(fams);
  const [a, b] = R.sample(FAMILIES[f], 2);
  const wrongs = R.sample(fams.filter(x => x !== f).map(x => R.pick(FAMILIES[x])), 3);
  return MC(`Which word rhymes with <span class="hl">${a}</span>?`, b, wrongs, { say: `Which word rhymes with ${a}?`, explain: `${a} and ${b} both end with the same sound: -${f}.` });
}
const DIGRAPH_PICS = { sh: ['🚢 ship', '🐚 shell', '👟 shoe', '🐑 sheep', '🦈 shark'], ch: ['🐥 chick', '🧀 cheese', '🪑 chair', '🍒 cherry', '🍫 chocolate'], th: ['👍 thumb', '🤔 think', '🧵 thread'], wh: ['🐋 whale', '🛞 wheel', '🌾 wheat'],
  st: ['⭐ star', '🛑 stop', '🍓 strawberry'], tr: ['🌳 tree', '🚂 train', '🚚 truck'], sn: ['🐍 snake', '🐌 snail', '☃️ snowman'], cl: ['🕰️ clock', '☁️ cloud', '🤡 clown'], fr: ['🐸 frog', '🍟 fries'], dr: ['🥁 drum', '🐉 dragon'], pl: ['✈️ plane', '🪴 plant'], sp: ['🕷️ spider', '🥄 spoon'], br: ['🍞 bread', '🧹 broom', '🌉 bridge'], cr: ['🦀 crab', '👑 crown', '🖍️ crayon'], gr: ['🍇 grapes', '🦗 grasshopper'] };
function digraphQ() {
  const keys = Object.keys(DIGRAPH_PICS); const k = R.pick(keys); const [e, w] = R.pick(DIGRAPH_PICS[k]).split(' ');
  return MC('What sound does this start with?', k, R.others(keys.filter(x => x[0] !== k[0] || x === k), k, 3), { visual: `<div class="bigemoji">${e}</div>`, say: `This is a ${w}. What sound does ${w} start with?`, style: 'num', explain: `${w} starts with ${k}.` });
}
const LONG_PICS = ['🎂 cake', '🪁 kite', '🚲 bike', '🌹 rose', '🧊 cube', '✈️ plane', '🦴 bone', '🐍 snake', '5️⃣ five', '9️⃣ nine', '🧺 basket', '🐋 whale', '🍇 grape', '🦓 zebra'].filter(x => /e$/.test(x));
function longSwaps(w) { const base = w.replace(/e$/, ''); return [base, base.replace(/[aeiou](?=[^aeiou]*$)/, m => ({ a: 'ay', i: 'iy', o: 'oa', u: 'ue', e: 'ee' }[m])), w.replace(/[aeiou]/, v => R.pick(VOWELS.filter(x => x !== v))), base + 'ee']; }
const SILENT_E = [['cap', 'cape'], ['tap', 'tape'], ['kit', 'kite'], ['hop', 'hope'], ['cub', 'cube'], ['pin', 'pine'], ['not', 'note'], ['tub', 'tube'], ['can', 'cane'], ['bit', 'bite'], ['rid', 'ride'], ['cut', 'cute'], ['mad', 'made'], ['plan', 'plane'], ['slid', 'slide'], ['rob', 'robe'], ['man', 'mane']];
function silentEQ() { const [a, b] = R.pick(SILENT_E); return MC(`Add a magic <span class="hl">e</span> to <b>${a}</b>. What new word do you get?`, b, [a + 'ee', a.replace(/[aeiou]/, v => v + v), b.replace(/[aeiou]/, v => R.pick(VOWELS.filter(x => x !== v)))], { say: `Add a magic e to the end of ${a}. What new word do you get?`, explain: `${a} + e = ${b}. The magic e makes the vowel say its name!` }); }
const TEAM_PICS = [['🌧️ rain', ['rane', 'ran', 'rian']], ['🌳 tree', ['tre', 'trea', 'trie']], ['⛵ boat', ['bote', 'bot', 'boet']], ['🐑 sheep', ['sheap', 'shep', 'shipe']], ['🚂 train', ['trane', 'tran', 'treen']], ['🐐 goat', ['gote', 'got', 'geat']], ['🐝 bee', ['be', 'bea', 'bie']], ['🐌 snail', ['snale', 'snal', 'sneel']], ['🧼 soap', ['sope', 'sop', 'saop']], ['🦶 feet', ['fete', 'fet', 'feat']], ['🍃 leaf', ['leef', 'lef', 'laef']], ['🧥 coat', ['cote', 'cot', 'ceat']], ['🍑 peach', ['peech', 'pech', 'paech']], ['📬 mail', ['male', 'mal', 'meel']], ['🎨 paint', ['pant', 'paynt', 'peent']], ['👸 queen', ['quean', 'quen', 'qeen']], ['🛣️ road', ['rode', 'rod', 'raod']], ['🦭 seal', ['seel', 'sel', 'sael']]];
const RCTRL_PICS = [['🚗 car', ['cur', 'cor', 'cer']], ['⭐ star', ['ster', 'stor', 'stur']], ['🐦 bird', ['burd', 'berd', 'bard']], ['🍴 fork', ['ferk', 'fark', 'furk']], ['🌽 corn', ['curn', 'carn', 'cern']], ['👕 shirt', ['shurt', 'shert', 'shart']], ['🐢 turtle', ['tertle', 'tirtle', 'tortle']], ['🐴 horse', ['hurse', 'harse', 'herse']], ['👛 purse', ['perse', 'pirse', 'parse']], ['👧 girl', ['gurl', 'gerl', 'garl']], ['🦈 shark', ['sherk', 'shork', 'shirk']], ['⛈️ storm', ['sturm', 'starm', 'stirm']], ['🌿 fern', ['furn', 'farn', 'firn']], ['🎸 guitar', ['guiter', 'guitur', 'guitor']]];
function spellPicQ(bank) { const [item, wrongs] = R.pick(bank); const [e, w] = item.split(' '); return MC('Which word is spelled right for the picture?', w, wrongs, { visual: `<div class="bigemoji">${e}</div>`, say: `This is a ${w}. Which word is spelled right?` , explain: `${w} is spelled ${w.split('').join('-')}.` }); }

const FILL = [['The ___ can fly in the sky.', 'bird', ['fish', 'rock', 'cup']], ['I wear a ___ on my head.', 'hat', ['shoe', 'sock', 'cake']], ['The fish swims in the ___.', 'water', ['tree', 'bed', 'sky']], ['A cow says ___.', 'moo', ['quack', 'woof', 'oink']], ['I sleep in my ___.', 'bed', ['sink', 'car', 'box']], ['The sun is ___ and yellow.', 'hot', ['cold', 'wet', 'sad']], ['We read a ___ at night.', 'book', ['shoe', 'fork', 'ball']], ['I drink ___ from a cup.', 'milk', ['sand', 'socks', 'rocks']], ['The frog can ___ high.', 'jump', ['read', 'sing', 'cook']], ['Ice is very ___.', 'cold', ['hot', 'soft', 'loud']], ['I brush my ___ every day.', 'teeth', ['shoes', 'cars', 'kites']], ['A duck says ___.', 'quack', ['moo', 'neigh', 'meow']], ['We see the ___ at night.', 'moon', ['sun', 'rain', 'lunch']], ['My dog likes to ___ a ball.', 'chase', ['bake', 'read', 'paint']], ['I use a ___ to eat soup.', 'spoon', ['comb', 'sock', 'brush']], ['The ___ grows in the garden.', 'flower', ['car', 'phone', 'chair']], ['A bee makes ___.', 'honey', ['milk', 'eggs', 'wool']], ['Put on your ___ when it rains.', 'raincoat', ['swimsuit', 'crown', 'sunglasses']], ['The baby is ___. She needs a nap.', 'sleepy', ['purple', 'tall', 'noisy']], ['We ___ the birthday cake.', 'ate', ['wore', 'drove', 'read']], ['The snow is soft and ___.', 'white', ['green', 'loud', 'hot']], ['A cat has four ___.', 'legs', ['wings', 'wheels', 'fins']]];
function fillQ() { const [s, a, w] = R.pick(FILL); return MC(s.replace('___', '<span class="blank">____</span>'), a, w, { say: s.replace('___', 'blank') + ' Which word fits?', explain: `"${s.replace('___', a)}" makes sense.` }); }
const COMPOUND = [['sun', 'flower', '🌻'], ['rain', 'bow', '🌈'], ['star', 'fish', '⭐'], ['cup', 'cake', '🧁'], ['foot', 'ball', '🏈'], ['snow', 'man', '☃️'], ['pan', 'cake', '🥞'], ['butter', 'fly', '🦋'], ['tooth', 'brush', '🪥'], ['pop', 'corn', '🍿'], ['back', 'pack', '🎒'], ['lady', 'bug', '🐞'], ['mail', 'box', '📬'], ['sail', 'boat', '⛵'], ['bath', 'tub', '🛁'], ['sea', 'shell', '🐚'], ['fire', 'fly', '✨'], ['bed', 'room', '🛏️']];
function compoundQ() { const [a, b, e] = R.pick(COMPOUND); const others = R.sample(COMPOUND.filter(x => x[0] !== a), 3); return MC(`${a} + ${b} = ?`, a + b, [a + others[0][1], others[1][0] + b, b + a], { visual: `<div class="bigemoji">${e}</div>`, say: `Put ${a} and ${b} together. What word do they make?` , explain: `${a} + ${b} makes ${a + b}: two small words join to make one bigger word.` }); }
const PLURALS = [['cat', 'cats', ['cates', 'caties']], ['fox', 'foxes', ['foxs', 'foxies']], ['bus', 'buses', ['buss', 'busies']], ['box', 'boxes', ['boxs', 'boxies']], ['dish', 'dishes', ['dishs', 'dishies']], ['bench', 'benches', ['benchs', 'benchies']], ['dog', 'dogs', ['doges', 'dogies']], ['wish', 'wishes', ['wishs', 'wishies']], ['frog', 'frogs', ['froges', 'frogies']], ['brush', 'brushes', ['brushs', 'brushies']], ['lunch', 'lunches', ['lunchs', 'lunchies']], ['kite', 'kites', ['kitees', 'kiteses']]];
const IRREG = [['baby', 'babies', ['babys', 'babyes']], ['mouse', 'mice', ['mouses', 'mices']], ['child', 'children', ['childs', 'childes']], ['foot', 'feet', ['foots', 'feets']], ['tooth', 'teeth', ['tooths', 'teeths']], ['sheep', 'sheep', ['sheeps', 'sheepes']], ['leaf', 'leaves', ['leafs', 'leafes']], ['man', 'men', ['mans', 'manes']], ['goose', 'geese', ['gooses', 'geeses']], ['puppy', 'puppies', ['puppys', 'puppyes']], ['knife', 'knives', ['knifes', 'knifs']], ['woman', 'women', ['womans', 'womens']]];
function pluralQ(bank) { const [s, p, w] = R.pick(bank); return MC(`One ${s}, two <span class="blank">____</span>`, p, w.concat([s]), { say: `One ${s}, two what?`, explain: pluralRule(s, p) }); }

const ANTONYMS = [['hot', 'cold'], ['big', 'small'], ['up', 'down'], ['happy', 'sad'], ['fast', 'slow'], ['day', 'night'], ['wet', 'dry'], ['open', 'closed'], ['full', 'empty'], ['loud', 'quiet'], ['hard', 'soft'], ['light', 'dark'], ['tall', 'short'], ['in', 'out'], ['push', 'pull'], ['win', 'lose'], ['first', 'last'], ['early', 'late'], ['old', 'young'], ['clean', 'dirty']];
const SYNONYMS = [['big', 'large'], ['small', 'tiny'], ['happy', 'glad'], ['fast', 'quick'], ['start', 'begin'], ['shut', 'close'], ['yell', 'shout'], ['smart', 'clever'], ['jump', 'leap'], ['talk', 'speak'], ['scared', 'afraid'], ['angry', 'mad'], ['gift', 'present'], ['pretty', 'beautiful'], ['end', 'finish'], ['easy', 'simple'], ['look', 'see'], ['sad', 'unhappy'], ['stone', 'rock'], ['grin', 'smile']];
function pairQ(bank, kind) { const pr = R.pick(bank); const flip = R.chance(0.5); const a = flip ? pr[1] : pr[0], b = flip ? pr[0] : pr[1]; const wrongs = R.sample(bank.filter(x => x !== pr).flat(), 6).filter(x => x !== a && x !== b); if (kind === 'opp') wrongs.unshift(SYNONYMS.find(s => s.includes(a))?.find(x => x !== a) || R.pick(wrongs)); return MC(kind === 'opp' ? `What is the OPPOSITE of <span class="hl">${a}</span>?` : `Which word means the SAME as <span class="hl">${a}</span>?`, b, wrongs, { say: kind === 'opp' ? `What is the opposite of ${a}?` : `Which word means the same as ${a}?`, explain: kind === 'opp' ? `${a} and ${b} are opposites.` : `${a} and ${b} mean almost the same thing.` }); }

const SYLL = [['🐱 cat', 1], ['🐶 dog', 1], ['🌳 tree', 1], ['☀️ sun', 1], ['🍎 apple', 2], ['🐰 rabbit', 2], ['🐯 tiger', 2], ['✏️ pencil', 2], ['🌸 flower', 2], ['🍕 pizza', 2], ['🤖 robot', 2], ['🍌 banana', 3], ['🦋 butterfly', 3], ['🐘 elephant', 3], ['🦘 kangaroo', 3], ['🐙 octopus', 3], ['🦖 dinosaur', 3], ['☂️ umbrella', 3], ['💻 computer', 3], ['🍉 watermelon', 4], ['🐊 alligator', 4], ['🐛 caterpillar', 4], ['🚁 helicopter', 4]];
function syllQ() { const [item, n] = R.pick(SYLL); const [e, w] = item.split(' '); return MC(`How many syllables (claps) in <span class="hl">${w}</span>?`, n, [1, 2, 3, 4].filter(x => x !== n), { visual: `<div class="bigemoji">${e}</div>`, style: 'num', say: `Clap it out: ${w}. How many syllables?` , explain: `Clap it: ${w} has ${n} beat${n > 1 ? 's' : ''}. Each beat is a syllable.` }); }
const CONTRACT = [['do not', "don't"], ['can not', "can't"], ['I am', "I'm"], ['it is', "it's"], ['we are', "we're"], ['they are', "they're"], ['you are', "you're"], ['is not', "isn't"], ['she is', "she's"], ['he will', "he'll"], ['I will', "I'll"], ['we have', "we've"], ['did not', "didn't"], ['was not', "wasn't"], ['let us', "let's"], ['I have', "I've"]];
function contractQ() { const [a, b] = R.pick(CONTRACT); const wrongs = R.sample(CONTRACT.filter(x => x[1] !== b), 3).map(x => x[1]); return MC(`<b>${a}</b> = ?`, b, wrongs, { say: `What is the short way to say: ${a}?`, explain: `${a} squeezes into ${b}. The apostrophe takes the place of missing letters.` }); }
const PAST = [['jump', 'jumped', ['jumpt', 'jumping']], ['play', 'played', ['plaid', 'playing']], ['hop', 'hopped', ['hoped', 'hopping']], ['run', 'ran', ['runned', 'running']], ['sit', 'sat', ['sitted', 'sitting']], ['eat', 'ate', ['eated', 'eating']], ['go', 'went', ['goed', 'going']], ['see', 'saw', ['seed', 'seeing']], ['swim', 'swam', ['swimmed', 'swimming']], ['sing', 'sang', ['singed', 'singing']], ['bake', 'baked', ['bakked', 'baking']], ['cry', 'cried', ['cryed', 'crying']], ['make', 'made', ['maked', 'making']], ['fly', 'flew', ['flied', 'flying']], ['write', 'wrote', ['writed', 'writing']]];
function pastQ() { const [a, b, w] = R.pick(PAST); return MC(`Today I <b>${a}</b>. Yesterday I <span class="blank">____</span>.`, b, w.concat([a + 's']), { say: `Today I ${a}. Yesterday I what?`, explain: b === a + 'ed' || b === a + 'd' ? `For things that already happened, add -ed: ${a} → ${b}.` : `${a} changes in a special way when it already happened: ${b}.` }); }
const AFFIX = [['unhappy', 'not happy'], ['unlock', 'open the lock'], ['unkind', 'not kind'], ['unsafe', 'not safe'], ['redo', 'do again'], ['reread', 'read again'], ['refill', 'fill again'], ['rebuild', 'build again'], ['helpful', 'full of help'], ['careless', 'without care'], ['fearless', 'without fear'], ['joyful', 'full of joy'], ['thankful', 'full of thanks'], ['colorful', 'full of color'], ['useless', 'without use'], ['preheat', 'heat before'], ['sleepless', 'without sleep'], ['untie', 'take the knot out']];
function affixQ() { const [w, m] = R.pick(AFFIX); const wrongs = R.sample(AFFIX.filter(x => x[0] !== w), 3).map(x => x[1]); return MC(`What does <span class="hl">${w}</span> mean?`, m, wrongs, { say: `What does the word ${w} mean?`, explain: 'un = not, re = again, ful = full of, less = without, pre = before.' }); }
const POS = { 'a NOUN (person, place, or thing)': ['dog', 'school', 'teacher', 'apple', 'park', 'pencil', 'mom', 'castle', 'river', 'shoe'], 'a VERB (action word)': ['run', 'jump', 'swim', 'eat', 'sing', 'climb', 'write', 'laugh', 'throw', 'dance'], 'an ADJECTIVE (describing word)': ['fluffy', 'tall', 'green', 'happy', 'loud', 'shiny', 'tiny', 'soft', 'brave', 'cold'] };
function posQ() { return classifyQ(POS, g => `Which word is ${g}?`, { style: 'word', label: esc, why: (it, g) => `"${it}" is ${g}.` }); }
const PUNCT = [['Where is my hat', '?'], ['I like to read books', '.'], ['Watch out for that bee', '!'], ['Can we go to the park', '?'], ['The sky is blue', '.'], ['Wow, what a big cake', '!'], ['What time is it', '?'], ['My cat sleeps on the bed', '.'], ['Hooray, we won', '!'], ['Do you like apples', '?'], ['We went to the store', '.'], ['Help, the bath is overflowing', '!'], ['Who wants to play tag', '?'], ['Dad made pancakes', '.']];
function punctQ() { const [s, p] = R.pick(PUNCT); return MC(`${s}<span class="blank">__</span>`, p, ['.', '?', '!'].filter(x => x !== p), { n: 3, style: 'num', say: `${s}. Which mark goes at the end? Period, question mark, or exclamation point?`, explain: '. tells something. ? asks something. ! shows strong feeling.' }); }
const HOMO = [['I have ___ cats.', 'two', ['to', 'too']], ['We walked ___ the store.', 'to', ['two', 'too']], ['I want to come ___.', 'too', ['to', 'two']], ['Put the box over ___.', 'there', ['their', "they're"]], ['___ dog is very fluffy.', 'Their', ['There', "They're"]], ['Can you ___ the bell ring?', 'hear', ['here']], ['Come over ___ and sit.', 'here', ['hear']], ['The wind ___ my hat away.', 'blew', ['blue']], ['The sky is ___.', 'blue', ['blew']], ['I ___ the answer!', 'know', ['no']], ['___ is my other sock?', 'Where', ['Wear']], ['I will ___ my red coat.', 'wear', ['where']], ['I have ___ crayons.', 'four', ['for']], ['This gift is ___ you.', 'for', ['four']], ['I ___ my name on the paper.', 'write', ['right']], ['Turn ___ at the big tree.', 'right', ['write']], ['Our team ___ the game!', 'won', ['one']], ['We bake bread with ___.', 'flour', ['flower']]];
function homoQ() { const [s, a, w] = R.pick(HOMO); return MC(s.replace('___', '<span class="blank">____</span>'), a, w, { n: w.length + 1, say: s.replace('___', 'blank') + ' Which word is spelled right here?', explain: HOMO_MEANING[a.toLowerCase()] || '' }); }
function abcQ(sameFirst) {
  const pool = SIGHT.flat().filter(w => w.length > 2 && w !== 'I');
  let words;
  if (sameFirst) { const L = R.pick('bcfstw'.split('')); words = R.sample(pool.filter(w => w[0] === L), 4); if (words.length < 3) return null; }
  else { const seen = new Set(); words = R.shuffle(pool).filter(w => !seen.has(w[0]) && seen.add(w[0])).slice(0, 4); }
  const first = words.slice().sort()[0];
  return MC('Which word comes FIRST in ABC order?', first, words.filter(w => w !== first), { explain: `Look at the ${sameFirst ? 'second' : 'first'} letter. ${first} comes first.` });
}

// ---- Story generator ----
const PETS = [['cat', '🐱'], ['dog', '🐶'], ['bunny', '🐰'], ['duck', '🦆'], ['frog', '🐸'], ['turtle', '🐢'], ['hamster', '🐹'], ['parrot', '🦜'], ['pony', '🐴'], ['goat', '🐐']];
const COLORS = ['red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink', 'brown', 'black', 'white', 'gray'];
const PLACES = ['park', 'pond', 'garden', 'yard', 'beach', 'barn', 'woods'];
const AT = { park: 'at the park', pond: 'by the pond', garden: 'in the garden', yard: 'in the yard', beach: 'at the beach', barn: 'in the barn', woods: 'in the woods' };
const ACTS = ['play', 'nap', 'run', 'dig', 'hop', 'sing', 'splash'];
const FINDS = ['ball', 'shoe', 'hat', 'sock', 'shell', 'key', 'kite', 'mitten'];
const SPOTS = ['bush', 'log', 'rock', 'bench', 'tree', 'blanket'];
const FEEL = [['found a lost', 'happy'], ['could not find its', 'sad']];
function storyQ(level) {
  const n = R.pick(NAMES), [pet, pe] = R.pick(PETS), col = R.pick(COLORS), pl = R.pick(PLACES), act = R.pick(ACTS), fd = R.pick(FINDS), sp = R.pick(SPOTS);
  const he = R.pick(['She', 'He']);
  if (level <= 5) {
    const text = `${n} has a ${col} ${pet}. The ${pet} likes to ${act}.`;
    const qs = [
      () => MC(`What color is the ${pet}?`, col, R.others(COLORS, col, 3)),
      () => MC(`Who has a ${pet}?`, n, R.others(NAMES, n, 3)),
      () => MC(`What does the ${pet} like to do?`, act, R.others(ACTS, act, 3)),
    ];
    const q = R.pick(qs)(); q.visual = `<div class="story">${pe} ${text}</div>`; q.say = text + ' ' + q.say; if (!q.explain) q.explain = evidence(text, q.answer); return q;
  }
  if (level <= 8) {
    const happy = R.chance(0.5);
    const text = `${n} has a ${col} ${pet}. It likes to ${act} ${AT[pl]}. One day, the ${pet} ${happy ? `found a ${fd} under a ${sp}` : `got stuck under a ${sp}`}. ${n} ${happy ? 'clapped and smiled' : `had to help it get out`}.`;
    const qs = [
      () => MC(`Where does the ${pet} like to ${act}?`, AT[pl], R.others(PLACES, pl, 3).map(p => AT[p])),
      () => happy ? MC(`What did the ${pet} find?`, `a ${fd}`, R.others(FINDS, fd, 3).map(x => `a ${x}`)) : MC(`Where did the ${pet} get stuck?`, `under a ${sp}`, R.others(SPOTS, sp, 3).map(x => `under a ${x}`)),
      () => MC(`What color is the ${pet}?`, col, R.others(COLORS, col, 3)),
      () => happy ? MC(`How did ${n} feel?`, 'happy', ['sad', 'angry', 'sleepy'], { explain: 'Clapping and smiling show happy feelings.' }) : MC(`What did ${n} do?`, 'helped the ' + pet, ['ate lunch', 'went to sleep', 'read a book']),
      () => MC('What happened FIRST in the story?', `We learn ${n} has a ${pet}.`, [happy ? `The ${pet} found a ${fd}.` : `The ${pet} got stuck.`, happy ? `${n} clapped.` : `${n} helped.`], { n: 3 }),
    ];
    const q = R.pick(qs)(); q.visual = `<div class="story">${pe} ${text}</div>`; q.say = text + ' ' + q.say; if (!q.explain) q.explain = evidence(text, q.answer); return q;
  }
  // longer passages for 9-10 use passage bank below
  return passageQ();
}
const PASSAGES = [
  { t: 'Bees are busy insects. They fly from flower to flower. They drink sweet nectar. Back at the hive, they make honey. Bees also help flowers grow by carrying pollen.', main: 'how bees live and work', w: ['how to bake bread', 'why dogs bark', 'a trip to the beach'], q: [['What do bees make?', 'honey', ['milk', 'bread', 'wool']], ['What do bees carry to help flowers?', 'pollen', ['water', 'rocks', 'leaves']]], title: 'Busy Bees', tw: ['My Best Day', 'Snow Fun', 'The Lost Hat'] },
  { t: 'Owls hunt at night. They have big eyes to see in the dark. Their soft feathers let them fly without a sound. In the day, owls rest in trees.', main: 'how owls live', w: ['how to plant seeds', 'a day at school', 'why the sea is salty'], q: [['When do owls hunt?', 'at night', ['in the morning', 'at lunch', 'never']], ['Why can owls fly quietly?', 'soft feathers', ['big eyes', 'long legs', 'sharp beaks']]], title: 'Night Hunters', tw: ['Fun at the Pool', 'My New Bike', 'Cooking Soup'] },
  { t: 'A seed needs water, sun, and soil to grow. First, roots grow down into the dirt. Then a little stem pushes up. Soon, leaves open to catch the sunlight.', main: 'how a seed grows', w: ['how birds build nests', 'a rainy day game', 'how to tie shoes'], q: [['What grows first?', 'roots', ['leaves', 'flowers', 'fruit']], ['What do leaves catch?', 'sunlight', ['rain', 'bugs', 'snow']]], title: 'From Seed to Plant', tw: ['The Big Race', 'Grandma\'s Cookies', 'Space Trip'] },
  { t: 'Penguins are birds, but they cannot fly. They use their wings like flippers to swim. Penguins can swim very fast to catch fish. Many penguins live where it is icy and cold.', main: 'facts about penguins', w: ['how planes fly', 'why ice melts', 'a trip to the zoo store'], q: [['What do penguins use their wings for?', 'swimming', ['flying', 'digging', 'climbing']], ['What do penguins eat?', 'fish', ['grass', 'nuts', 'honey']]], title: 'Swimming Birds', tw: ['My Pet Cat', 'A Windy Day', 'Building Blocks'] },
  { t: 'Rain comes from clouds. Clouds are made of tiny drops of water. When the drops get big and heavy, they fall as rain. Rain fills rivers and helps plants drink.', main: 'where rain comes from', w: ['how to paint a cloud', 'why cats nap', 'a birthday party'], q: [['What are clouds made of?', 'tiny drops of water', ['cotton', 'smoke', 'sand']], ['Why do the drops fall?', 'they get big and heavy', ['the sun pulls them', 'birds push them', 'they are tired']]], title: 'Where Rain Comes From', tw: ['The Silly Clown', 'A Pet Fish', 'My Lunch Box'] },
  { t: 'Maya wanted to help at the animal shelter. She filled water bowls and brushed the puppies. She even read a story to a shy kitten. At the end of the day, Maya was tired but proud.', main: 'Maya helping at a shelter', w: ['Maya going swimming', 'how kittens grow', 'a trip to the moon'], q: [['What did Maya read to?', 'a shy kitten', ['a puppy', 'a bird', 'her brother']], ['How did Maya feel at the end?', 'tired but proud', ['angry', 'bored', 'scared']]], title: 'Maya Helps Out', tw: ['The Snow Fort', 'Lost in the Woods', 'Too Many Apples'] },
  { t: 'Leo built a tall tower out of blocks. It wobbled when his sister walked by. Leo moved the tower to a safe corner. Then he added one more block to the top.', main: 'Leo building a block tower', w: ['Leo baking cookies', 'his sister\'s new shoes', 'a day at the park'], q: [['Why did Leo move the tower?', 'it wobbled', ['it was red', 'it was lunchtime', 'it fell asleep']], ['What did Leo do last?', 'added one more block', ['knocked it down', 'went outside', 'took a nap']]], title: 'The Tall Tower', tw: ['The Rainy Picnic', 'Ocean Friends', 'Bedtime'] },
];
function passageQ() {
  const p = R.pick(PASSAGES); const kind = R.int(0, 2);
  let q;
  if (kind === 0) q = MC('What is this mostly about?', p.main, p.w, { explain: 'The main idea is what most sentences talk about.' });
  else if (kind === 1) q = MC('What is the best title?', p.title, p.tw);
  else { const [a, b, c] = R.pick(p.q); q = MC(a, b, c); }
  if (!q.explain) q.explain = kind === 1 ? 'The best title tells what the whole story is about.' : evidence(p.t, q.answer);
  q.visual = `<div class="story">${p.t}</div>`; q.say = p.t + ' ' + stripTags(q.prompt); return q;
}
const INFER = [['Ben put on his coat, hat, and mittens before going out.', 'What is the weather like?', 'cold', ['hot', 'sunny and warm', 'rainy and hot']], ['Lily\'s kite got stuck in a tree. Her lip shook and tears filled her eyes.', 'How did Lily feel?', 'sad', ['happy', 'silly', 'sleepy']], ['Max yawned and rubbed his eyes. The moon was out.', 'What will Max do next?', 'go to bed', ['eat breakfast', 'go to school', 'play soccer']], ['Ava heard thunder. She hid under her blanket and held her bear tight.', 'How did Ava feel?', 'scared', ['bored', 'proud', 'hungry']], ['The ground was wet and there were puddles everywhere.', 'What happened before?', 'it rained', ['it snowed hot', 'a fire', 'it was windy']], ['Sam\'s tummy growled. He looked at the clock. It was noon.', 'What does Sam want?', 'lunch', ['a nap', 'a bath', 'a book']], ['Zoe jumped up and down and shouted, "We won!"', 'How did Zoe feel?', 'excited', ['sad', 'tired', 'scared']], ['There were balloons, a cake with candles, and wrapped gifts.', 'What kind of event is this?', 'a birthday party', ['a doctor visit', 'a math test', 'a bedtime']], ['Owen saw muddy paw prints on the floor and a wet dog by the door.', 'What made the paw prints?', 'the wet dog', ['Owen', 'a bird', 'the rain']], ['Nora packed a towel, sunscreen, and a shovel and pail.', 'Where is Nora going?', 'the beach', ['the library', 'the dentist', 'the snowy hill']]];
function inferQ() { const [t, q, a, w] = R.pick(INFER); return MC(q, a, w, { visual: `<div class="story">${t}</div>`, say: t + ' ' + q, explain: INFER_WHY[a] || `Use the clues in the story: ${t}` }); }
const CONTEXT = [['The giant was enormous, as big as a mountain.', 'enormous', 'very big', ['very small', 'very fast', 'very sad']], ['The kitten was timid and hid behind the couch.', 'timid', 'shy', ['loud', 'brave', 'hungry']], ['After the long race, Finn was exhausted and fell asleep.', 'exhausted', 'very tired', ['very happy', 'very cold', 'very fast']], ['The soup was scalding, so we waited for it to cool.', 'scalding', 'very hot', ['very cold', 'very salty', 'very green']], ['June was famished, so she ate two sandwiches.', 'famished', 'very hungry', ['very sleepy', 'very full', 'very silly']], ['The room was so dim that we needed a lamp.', 'dim', 'not bright', ['very loud', 'very big', 'very clean']], ['Theo was furious when his tower was knocked over.', 'furious', 'very angry', ['very calm', 'very glad', 'very tiny']], ['The puppy was frisky and would not stop jumping.', 'frisky', 'playful', ['sleepy', 'sick', 'quiet']], ['The old bridge was fragile, so we walked slowly.', 'fragile', 'easy to break', ['very strong', 'brand new', 'very long']], ['We were astonished to see a rainbow at night!', 'astonished', 'very surprised', ['bored', 'sleepy', 'angry']]];
function contextQ() { const [s, w, a, x] = R.pick(CONTEXT); return MC(`What does <span class="hl">${w}</span> mean?`, a, x, { visual: `<div class="story">${s}</div>`, say: s + ` What does ${w} mean?`, explain: 'Look at the clue words in the sentence!' }); }
const MULTI = [['The bat flew out of the cave.', 'bat', 'an animal', ['a stick for baseball', 'a tool for cooking']], ['She swung the bat and hit the ball.', 'bat', 'a stick for hitting', ['a flying animal', 'a kind of hat']], ['The dog\'s bark was loud.', 'bark', 'a dog sound', ['the skin of a tree', 'a kind of boat']], ['The tree\'s bark was rough.', 'bark', 'the outside of a tree', ['a dog sound', 'a loud song']], ['Please wave goodbye.', 'wave', 'move your hand', ['water in the ocean', 'a kind of hair']], ['A big wave hit the sand.', 'wave', 'moving ocean water', ['a hand movement', 'a kind of fish']], ['I can ring the bell.', 'ring', 'make a sound', ['jewelry for a finger', 'a circle shape']], ['Mom wears a gold ring.', 'ring', 'jewelry for a finger', ['a bell sound', 'a phone call']], ['Turn on the light.', 'light', 'a lamp\'s glow', ['not heavy', 'a pale color']], ['The feather is light.', 'light', 'not heavy', ['a lamp', 'very bright']], ['We go to the park.', 'park', 'a place to play', ['to stop a car', 'a kind of tree']], ['Dad will park the car.', 'park', 'stop and leave a car', ['a playground', 'a kind of game']]];
function multiQ() { const [s, w, a, x] = R.pick(MULTI); return MC(`In this sentence, what does <span class="hl">${w}</span> mean?`, a, x, { n: 3, visual: `<div class="story">${s}</div>`, say: s + ` What does ${w} mean in this sentence?` , explain: `Look at the other words in the sentence. Here, ${w} means ${a}.` }); }

const READING = [
  { title: 'Letter Sounds', desc: 'Beginning sounds and letters', gens: () => [W(beginSoundQ, 3), W(letterForPicQ, 3), W(caseQ, 2), W(() => sightQ(0), 1)] },
  { title: 'Short Vowel Words', desc: 'CVC words, rhymes, first sight words', gens: () => [W(() => picWordQ(CVC, w => vowelSwaps(w).slice(0, 2).concat(consSwaps(w))), 3), W(missingVowelQ, 2), W(rhymeQ, 2), W(() => sightQ(0), 2), W(() => buildWordQ(CVC), 2)] },
  { title: 'Blends & Digraphs', desc: 'sh, ch, th, wh, st, tr and more', gens: () => [W(digraphQ, 3), W(rhymeQ, 2), W(missingVowelQ, 1), W(() => sightQ(1), 3), W(() => picWordQ(CVC, w => vowelSwaps(w).slice(0, 3)), 1)] },
  { title: 'Magic E & Vowel Teams', desc: 'Long vowel sounds', gens: () => [W(silentEQ, 2), W(() => picWordQ(LONG_PICS, longSwaps), 2), W(() => spellPicQ(TEAM_PICS), 2), W(() => sightQ(2), 2), W(fillQ, 1), W(() => buildWordQ(TEAM_PICS), 2)] },
  { title: 'Sentence Builders', desc: 'Fill-ins, compound words, plurals, tiny stories', gens: () => [W(fillQ, 3), W(compoundQ, 2), W(() => pluralQ(PLURALS), 2), W(() => storyQ(5), 2), W(() => sightQ(2), 1), W(() => sentenceQ(5), 2)] },
  { title: 'Story Time', desc: 'Read short stories and answer questions', gens: () => [W(() => storyQ(6), 5), W(() => pairQ(ANTONYMS, 'opp'), 2), W(() => sightQ(3), 2), W(() => spellPicQ(TEAM_PICS), 1), W(() => sentenceQ(6), 2)] },
  { title: 'Word Builders', desc: 'Syllables, ar/or/ir, contractions, past tense', gens: () => [W(syllQ, 2), W(() => spellPicQ(RCTRL_PICS), 2), W(contractQ, 2), W(pastQ, 2), W(() => storyQ(7), 2)] },
  { title: 'Word Detectives', desc: 'Prefixes, suffixes, synonyms, nouns & verbs', gens: () => [W(affixQ, 2), W(() => pairQ(SYNONYMS, 'same'), 2), W(posQ, 2), W(() => pluralQ(IRREG), 2), W(() => abcQ(false), 1), W(() => storyQ(8), 1)] },
  { title: 'Deep Readers', desc: 'Main idea, clues, punctuation, homophones', gens: () => [W(passageQ, 3), W(inferQ, 3), W(punctQ, 1), W(homoQ, 2), W(() => sightQ(4), 1)] },
  { title: 'Master Reader', desc: 'Context clues, tricky words, big ideas', gens: () => [W(contextQ, 3), W(multiQ, 2), W(passageQ, 2), W(inferQ, 1), W(() => abcQ(true), 1), W(homoQ, 1)] },
];

// Choices are not read aloud where hearing them gives the answer away (sight words, matching letters,
// word-to-picture decoding) or where they sound alike (spelling choices, plurals, past tense, homophones).
sightQ = noRead(sightQ); caseQ = noRead(caseQ); picWordQ = noRead(picWordQ); spellPicQ = noRead(spellPicQ);
silentEQ = noRead(silentEQ); pluralQ = noRead(pluralQ); pastQ = noRead(pastQ); homoQ = noRead(homoQ);

// Explanation helpers
function pluralRule(s, p) {
  if (p === s + 's') return `For most words, just add -s: ${s} → ${p}.`;
  if (p === s + 'es') return `Words ending in s, x, sh or ch add -es: ${s} → ${p}.`;
  if (/ies$/.test(p)) return `Words ending in a consonant and y change y to i and add -es: ${s} → ${p}.`;
  if (/ves$/.test(p)) return `Some words ending in f change to -ves: ${s} → ${p}.`;
  if (p === s) return `${s} stays the same: one ${s}, two ${p}.`;
  return `${s} is a special word: one ${s}, two ${p}.`;
}
// Finds the sentence in a story that holds the answer, so she can see where it came from.
function evidence(text, ans) {
  const stop = new Set(['the', 'a', 'an', 'at', 'in', 'by', 'to', 'of', 'and', 'was', 'is', 'it', 'its', 'very', 'they', 'but']);
  const words = String(ans).toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stop.has(w));
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const hit = sentences.find(s => words.some(w => s.toLowerCase().includes(w)));
  return hit ? `The story says: "${hit.trim()}"` : 'Look back at the story to find the answer.';
}
const HOMO_MEANING = { two: '"two" is the number 2. "to" means toward. "too" means also.', to: '"to" means toward a place. "two" is the number 2. "too" means also.', too: '"too" means also. "to" means toward. "two" is the number 2.',
  there: '"there" means a place. "their" means it belongs to them.', their: '"their" means it belongs to them. "there" means a place.', hear: 'You hear with your ear, and "hear" has "ear" in it! "here" means this place.',
  here: '"here" means this place. You hear with your ear.', blew: '"blew" is what the wind did. "blue" is a color.', blue: '"blue" is a color. "blew" is what the wind did.',
  know: '"know" means it\'s in your head. "no" is the opposite of yes.', where: '"where" asks about a place. "wear" means to put on clothes.', wear: '"wear" means to put on clothes. "where" asks about a place.',
  four: '"four" is the number 4. "for" means it\'s meant for someone.', for: '"for" means it\'s meant for someone. "four" is the number 4.', write: 'You "write" with a pencil. "right" is a direction.',
  right: '"right" is a direction (or correct). You "write" with a pencil.', won: '"won" means you got the win. "one" is the number 1.', flour: '"flour" is the powder for baking. A "flower" grows in a garden.' };
const INFER_WHY = { cold: 'Coats, hats and mittens are what we wear when it is cold.', sad: 'A shaking lip and tears are clues that Lily feels sad.', 'go to bed': 'Yawning and the moon are clues that it is bedtime.',
  scared: 'Hiding and holding her bear tight are clues that Ava is scared.', 'it rained': 'Wet ground and puddles are clues that it rained.', lunch: 'A growling tummy at noon means it is time for lunch.',
  excited: 'Jumping and shouting "We won!" are clues that Zoe is excited.', 'a birthday party': 'Balloons, candles on a cake and gifts are clues for a birthday party.', 'the wet dog': 'Muddy paw prints and a wet dog by the door are clues that the dog made them.',
  'the beach': 'A towel, sunscreen and a shovel and pail are things for the beach.' };

// ---- Tap-to-build ----
// Spell a picture word from letter tiles. Saying the word is fine: this practices spelling, not recognizing.
function buildWordQ(bank) {
  const item = R.pick(bank), [e, w] = (Array.isArray(item) ? item[0] : item).split(' ');
  return ORDER('Build the word for the picture.', w.split(''), { sep: '', style: 'letters', visual: `<div class="bigemoji">${e}</div>`, say: `Build the word ${w}.`, explain: `${w} is spelled ${w.split('').join(', ')}.` });
}
// Put the words in order. Each sentence has one sensible order: a capital starts it and a period ends it.
const SENTENCES = ['The cat is on the bed.', 'I can see a big dog.', 'We like to play.', 'My hat is red.', 'The sun is hot.', 'Pip can fly up high.', 'She has a pet fish.', 'He ran to the park.', 'I like to read books.', 'The frog can hop.', 'Mom made a cake.', 'We went to the store.', 'The bird sang a song.', 'I have two blue socks.', 'The bus is big and yellow.', 'Look at the little duck.'];
function sentenceQ(maxWords = 6) {
  const s = R.pick(SENTENCES.filter(x => x.split(' ').length <= maxWords));
  return ORDER('Put the words in order to make a sentence.', s.split(' '), { say: 'Put the words in order to make a sentence.', explain: `${s} A sentence starts with a capital letter and ends with a period.` });
}
