// ---------- ART ----------
const PALETTE = { red: '#e3463c', orange: '#f28b2c', yellow: '#f6d03f', green: '#4caf5a', blue: '#3d7fd9', purple: '#8b55c9', pink: '#f28cc0', brown: '#8a5a36', black: '#222222', white: '#ffffff', gray: '#9a9a9a' };
function swatch(c, size = 70) { return `<svg width="${size}" height="${size}" viewBox="0 0 70 70"><path d="M35 4 C55 4 66 16 66 34 C66 54 52 66 34 66 C15 66 4 52 5 34 C6 16 17 4 35 4Z" fill="${PALETTE[c] || c}" stroke="#4a3d5c" stroke-width="2.5"/></svg>`; }
function shapePath(name, col, s = 80) {
  const st = `fill="${col}" stroke="#4a3d5c" stroke-width="3"`;
  const P = {
    circle: `<circle cx="50" cy="50" r="38" ${st}/>`, square: `<rect x="14" y="14" width="72" height="72" ${st}/>`, rectangle: `<rect x="6" y="26" width="88" height="48" ${st}/>`,
    triangle: `<polygon points="50,10 90,86 10,86" ${st}/>`, oval: `<ellipse cx="50" cy="50" rx="42" ry="28" ${st}/>`,
    star: `<polygon points="50,6 61,38 95,38 68,58 78,92 50,72 22,92 32,58 5,38 39,38" ${st}/>`,
    heart: `<path d="M50 88 C10 60 6 34 22 22 C34 13 46 20 50 30 C54 20 66 13 78 22 C94 34 90 60 50 88Z" ${st}/>`,
    diamond: `<polygon points="50,6 88,50 50,94 12,50" ${st}/>`,
    hexagon: `<polygon points="28,12 72,12 94,50 72,88 28,88 6,50" ${st}/>`,
    pentagon: `<polygon points="50,6 94,40 77,92 23,92 6,40" ${st}/>`,
    octagon: `<polygon points="32,6 68,6 94,32 94,68 68,94 32,94 6,68 6,32" ${st}/>`,
  };
  return `<svg width="${s}" height="${s}" viewBox="0 0 100 100">${P[name]}</svg>`;
}
const SHAPES1 = ['circle', 'square', 'triangle', 'rectangle'];
const SHAPES2 = ['oval', 'star', 'heart', 'diamond', 'hexagon', 'pentagon', 'octagon'];
const COLNAMES = Object.keys(PALETTE);
function colorNameQ() { const c = R.pick(COLNAMES.filter(x => x !== 'white')); return MC('What color is this?', c, R.others(COLNAMES, c, 3), { visual: swatch(c, 110), style: 'word' }); }
function findColorQ() { const c = R.pick(COLNAMES.filter(x => x !== 'white')); return MC(`Tap the <span class="hl">${c.toUpperCase()}</span> paint`, c, R.others(COLNAMES.filter(x => x !== 'white'), c, 3), { style: 'swatch', label: v => swatch(v, 64), say: `Tap the ${c} paint.` }); }
function shapeNameQ(set) { const s = R.pick(set); const col = PALETTE[R.pick(['red', 'blue', 'green', 'orange', 'purple', 'pink', 'yellow'])]; return MC('What shape is this?', s, R.others(SHAPES1.concat(SHAPES2), s, 3), { visual: shapePath(s, col, 120) }); }
function findShapeQ(set) { const s = R.pick(set); const col = PALETTE[R.pick(['red', 'blue', 'green', 'orange', 'purple'])]; return MC(`Tap the <span class="hl">${s.toUpperCase()}</span>`, s, R.others(set.length > 4 ? set : SHAPES1.concat(SHAPES2), s, 3), { style: 'swatch', label: v => shapePath(v, col, 70), say: `Tap the ${s}.` }); }
function sidesQ() { const D = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6, octagon: 8, diamond: 4 }; const s = R.pick(Object.keys(D)); return MC(`How many sides does a ${s} have?`, D[s], [3, 4, 5, 6, 8].filter(x => x !== D[s]), { visual: shapePath(s, PALETTE.blue, 110), style: 'num' }); }
const OBJ_COLOR = [['🍌', 'banana', 'yellow'], ['🍓', 'strawberry', 'red'], ['🥦', 'broccoli', 'green'], ['🍆', 'eggplant', 'purple'], ['🥕', 'carrot', 'orange'], ['🐸', 'frog', 'green'], ['🌊', 'ocean', 'blue'], ['🐷', 'pig', 'pink'], ['🍫', 'chocolate', 'brown'], ['🍋', 'lemon', 'yellow'], ['🍇', 'grapes', 'purple'], ['🍅', 'tomato', 'red'], ['☁️', 'cloud', 'white'], ['🐘', 'elephant', 'gray']];
function objColorQ() { const [e, n, c] = R.pick(OBJ_COLOR); return MC(`What color is a ${n} usually?`, c, R.others(COLNAMES, c, 3), { visual: `<div class="bigemoji">${e}</div>`, style: 'swatch', label: v => swatch(v, 56) + `<span class="cw">${v}</span>` }); }
const MIX = [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple'], ['red', 'white', 'pink'], ['black', 'white', 'gray']];
function mixQ(set) { const [a, b, c] = R.pick(set); return MC('Mix these paints. What color do you get?', c, R.others(COLNAMES, [c, a, b], 3), { visual: `<div class="mix">${swatch(a, 80)}<b>+</b>${swatch(b, 80)}<b>=</b><span class="qbox">?</span></div>`, style: 'swatch', label: v => swatch(v, 56) + `<span class="cw">${v}</span>`, say: `If you mix ${a} and ${b}, what color do you get?` }); }
function primaryQ() { const kind = R.chance(0.5); if (kind) { const c = R.pick(['red', 'yellow', 'blue']); return MC('Which one is a PRIMARY color?', c, R.sample(['green', 'orange', 'purple', 'pink', 'brown'], 3), { style: 'swatch', label: v => swatch(v, 56) + `<span class="cw">${v}</span>`, explain: 'The primary colors are red, yellow, and blue. You can\'t mix them from other colors!' }); } const c = R.pick(['green', 'orange', 'purple']); return MC('Which one is a SECONDARY color (made by mixing)?', c, R.sample(['red', 'yellow', 'blue'], 3), { style: 'swatch', label: v => swatch(v, 56) + `<span class="cw">${v}</span>`, explain: 'Secondary colors are orange, green, and purple.' }); }
function patternQ(kind) {
  const items = R.sample(R.chance(0.5) ? ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'].map(s => { const n = R.pick(['red', 'blue', 'green', 'orange', 'purple', 'pink']); return { s, c: PALETTE[n], n }; }) : ['red', 'blue', 'yellow', 'green', 'purple', 'orange'].map(n => ({ s: 'circle', c: PALETTE[n], n })), 4);
  const pats = { AB: [0, 1], AABB: [0, 0, 1, 1], ABC: [0, 1, 2], ABB: [0, 1, 1], AAB: [0, 0, 1] };
  const p = pats[kind]; const len = p.length * 2 + R.int(0, p.length - 1);
  const seq = []; for (let i = 0; i < len; i++) seq.push(p[i % p.length]);
  const next = p[len % p.length];
  const draw = it => shapePath(it.s, it.c, 48);
  const opts = [0, 1, 2, 3].slice(0, Math.max(3, Math.max(...p) + 2));
  const q = MC('What comes next in the pattern?', next, opts.filter(x => x !== next), { visual: `<div class="pattern">${seq.map(i => draw(items[i])).join('')}<span class="qbox">?</span></div>`, style: 'swatch', label: v => draw(items[+v]), sayChoice: v => `${items[+v].n} ${items[+v].s}`, n: Math.min(4, opts.length) });
  return q;
}
const WARMCOOL = { 'warm': ['red', 'orange', 'yellow'], 'cool': ['blue', 'green', 'purple'] };
function warmCoolQ() { const g = R.pick(['warm', 'cool']); const c = R.pick(WARMCOOL[g]); const others = WARMCOOL[g === 'warm' ? 'cool' : 'warm']; return MC(`Which one is a <span class="hl">${g.toUpperCase()}</span> color?`, c, others, { style: 'swatch', label: v => swatch(v, 56) + `<span class="cw">${v}</span>`, explain: 'Warm colors feel like sun and fire. Cool colors feel like water and grass.' }); }
function lineSVG(kind) {
  const L = { straight: 'M10 30 L190 30', zigzag: 'M10 45 L35 15 L60 45 L85 15 L110 45 L135 15 L160 45 L190 15', wavy: 'M10 30 Q35 5 60 30 T110 30 T160 30 T210 30', curly: 'M10 35 c10 -30 30 -30 25 0 c-5 25 15 25 25 0 c10 -30 30 -30 25 0 c-5 25 15 25 25 0 c10 -30 30 -30 25 0 c-5 25 15 25 25 0', dotted: 'M10 30 L190 30', dashed: 'M10 30 L190 30' };
  const dash = kind === 'dotted' ? 'stroke-dasharray="1 12" stroke-linecap="round" stroke-width="8"' : kind === 'dashed' ? 'stroke-dasharray="18 12" stroke-width="6"' : 'stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg width="200" height="60" viewBox="0 0 200 60"><path d="${L[kind]}" fill="none" stroke="#5a4870" ${dash}/></svg>`;
}
function lineQ() { const ks = ['straight', 'zigzag', 'wavy', 'curly', 'dotted', 'dashed']; const k = R.pick(ks); return MC('What kind of line is this?', k, R.others(ks, k, 3), { visual: lineSVG(k) }); }
const TINT = [['red', 'white', 'pink', 'lighter'], ['blue', 'white', 'light blue', 'lighter'], ['blue', 'black', 'dark blue', 'darker'], ['green', 'black', 'dark green', 'darker'], ['purple', 'white', 'lavender (light purple)', 'lighter']];
function tintQ() { const [a, b, c, d] = R.pick(TINT); return R.chance(0.5) ? MC(`Adding ${b} paint makes a color…`, d, [d === 'lighter' ? 'darker' : 'lighter', 'disappear', 'sparkly'], { visual: `<div class="mix">${swatch(a, 70)}<b>+</b>${swatch(b, 70)}</div>` }) : MC(`${a} + ${b} = ?`, c, R.others(TINT.map(x => x[2]).concat(['orange', 'brown']), c, 3), { visual: `<div class="mix">${swatch(a, 70)}<b>+</b>${swatch(b, 70)}</div>` }); }
const SYM = [['🦋 butterfly', ['🐌 snail', '🦒 giraffe', '👟 shoe']], ['❤️ heart', ['🐌 snail', '🎺 trumpet', '🦶 foot']], ['⭐ star', ['🐊 crocodile', '👢 boot', '🎸 guitar']], ['😀 smiley face', ['🦕 dinosaur', '🔑 key', '🐿️ squirrel']], ['🍁 maple leaf', ['🐌 snail', '🔧 wrench', '🦩 flamingo']]];
function symQ() { const [a, w] = R.pick(SYM); return MC('Which one is SYMMETRICAL (same on both sides)?', a, w, { style: 'emoji', label: labelItem, explain: 'If you fold it down the middle, both halves match!' }); }
const ARTFACTS = [['What do you use to paint?', '🖌️ paintbrush', ['🥄 spoon', '🔨 hammer', '🧦 sock']], ['A picture of a person\'s face is a…', 'portrait', ['landscape', 'sculpture', 'map']], ['A picture of mountains, trees, and sky is a…', 'landscape', ['portrait', 'recipe', 'sculpture']], ['Art you can walk around, made of clay or stone, is a…', 'sculpture', ['drawing', 'painting', 'poem']], ['A painting of fruit in a bowl is called a…', 'still life', ['portrait', 'cartoon', 'movie']], ['What holds a painting while an artist works?', 'easel', ['stove', 'pillow', 'bucket']], ['What do you use to cut paper for a collage?', '✂️ scissors', ['🖍️ crayon', '🥄 spoon', '🪥 toothbrush']], ['Art made by gluing paper scraps together is a…', 'collage', ['sculpture', 'song', 'portrait']], ['Art made from tiny tiles or pieces is a…', 'mosaic', ['landscape', 'sketch', 'puppet']], ['Folding paper into shapes like cranes is called…', 'origami', ['painting', 'weaving', 'pottery']], ['Shaping clay into bowls and pots is called…', 'pottery', ['origami', 'drawing', 'singing']]];
const COMPL = [['red', 'green'], ['blue', 'orange'], ['yellow', 'purple']];
function complQ() { const [a, b] = R.pick(COMPL); const [x, y] = R.chance(0.5) ? [a, b] : [b, a]; return MC(`What is the OPPOSITE (complementary) color of <span class="hl">${x}</span> on the color wheel?`, y, R.others(['red', 'green', 'blue', 'orange', 'yellow', 'purple'], [x, y], 3), { visual: swatch(x, 90), style: 'swatch', label: v => swatch(v, 56) + `<span class="cw">${v}</span>`, explain: 'Opposites: red–green, blue–orange, yellow–purple.' }); }
const SOLIDS = [['⚽', 'ball', 'sphere'], ['🌍', 'globe', 'sphere'], ['🎲', 'die', 'cube'], ['🧊', 'ice cube', 'cube'], ['🍦', 'ice cream cone', 'cone'], ['🥫', 'soup can', 'cylinder'], ['🕯️', 'candle', 'cylinder'], ['🎁', 'gift box', 'cube'], ['🔮', 'crystal ball', 'sphere'], ['🥳', 'party hat', 'cone']];
function solidQ() { const [e, n, s] = R.pick(SOLIDS); return MC(`A ${n} is shaped like a…`, s, R.others(['sphere', 'cube', 'cone', 'cylinder', 'pyramid'], s, 3), { visual: `<div class="bigemoji">${e}</div>` }); }
const TEXTURE = [['🧸', 'teddy bear', 'soft'], ['🌵', 'cactus', 'prickly'], ['🪨', 'rock', 'rough'], ['🪞', 'mirror', 'smooth'], ['🪶', 'feather', 'soft'], ['🦔', 'hedgehog', 'prickly'], ['🫧', 'bubble', 'smooth'], ['🌲', 'tree bark', 'rough'], ['🧽', 'sponge', 'squishy'], ['🍯', 'honey', 'sticky']];
function textureQ() { const [e, n, t] = R.pick(TEXTURE); return MC(`How would a ${n} feel? (texture)`, t, R.others(['soft', 'prickly', 'rough', 'smooth', 'squishy', 'sticky'], t, 3), { visual: `<div class="bigemoji">${e}</div>` }); }
const RAINBOW = ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'];
function rainbowQ() { const i = R.int(0, 5); const shown = RAINBOW.slice(0, i + 1); return MC(`Rainbow order: ${shown.join(', ')}, ___`, RAINBOW[i + 1], R.others(RAINBOW, RAINBOW[i + 1], 3), { explain: 'Remember ROY G BIV: red, orange, yellow, green, blue, indigo, violet.' }); }
const ELEMENTS = [['Which art word means the path a pencil makes?', 'line', ['color', 'texture', 'space']], ['How something feels (bumpy, smooth) is called…', 'texture', ['shape', 'line', 'color']], ['A flat shape like a circle is 2D. A ball you can hold is…', '3D (form)', ['2D', 'a line', 'a color']], ['In a picture, things far away look…', 'smaller', ['bigger', 'brighter', 'upside down']], ['The empty area around things in art is called…', 'space', ['texture', 'line', 'paint']], ['The part of a picture closest to you is the…', 'foreground', ['background', 'ceiling', 'frame']], ['The part of a picture that looks far away is the…', 'background', ['foreground', 'middle line', 'easel']], ['A quick, simple drawing is a…', 'sketch', ['sculpture', 'mosaic', 'statue']]];

const ART = [
  { title: 'Colors & Shapes', desc: 'Name colors and basic shapes', gens: () => [W(colorNameQ, 3), W(findColorQ, 2), W(() => shapeNameQ(SHAPES1), 3), W(() => findShapeQ(SHAPES1), 2)] },
  { title: 'More Shapes', desc: 'Stars, hearts, ovals, hexagons', gens: () => [W(() => shapeNameQ(SHAPES2), 3), W(() => findShapeQ(SHAPES1.concat(SHAPES2)), 2), W(objColorQ, 3), W(sidesQ, 2)] },
  { title: 'Color Mixing', desc: 'Primary colors and mixing', gens: () => [W(() => mixQ(MIX.slice(0, 3)), 5), W(primaryQ, 3), W(objColorQ, 2)] },
  { title: 'Patterns', desc: 'What comes next?', gens: () => [W(() => patternQ('AB'), 4), W(() => patternQ('AABB'), 3), W(() => patternQ('ABC'), 2), W(() => mixQ(MIX.slice(0, 3)), 1)] },
  { title: 'Warm, Cool & Lines', desc: 'Color feelings and kinds of lines', gens: () => [W(warmCoolQ, 4), W(lineQ, 4), W(primaryQ, 1), W(() => patternQ('ABB'), 1)] },
  { title: 'Light, Dark & Mirror', desc: 'Tints, shades and symmetry', gens: () => [W(tintQ, 4), W(symQ, 3), W(() => mixQ(MIX), 2), W(lineQ, 1)] },
  { title: 'The Art Studio', desc: 'Tools and kinds of art', gens: () => [W(() => factQ(ARTFACTS), 7), W(sidesQ, 1), W(warmCoolQ, 1), W(() => patternQ('ABC'), 1)] },
  { title: 'Opposites & 3D', desc: 'Complementary colors, 3D forms, textures', gens: () => [W(complQ, 3), W(solidQ, 4), W(textureQ, 3)] },
  { title: 'Rainbow Master', desc: 'Rainbow order and tricky patterns', gens: () => [W(rainbowQ, 3), W(() => patternQ(R.pick(['AAB', 'ABB', 'ABC', 'AABB'])), 4), W(() => mixQ(MIX), 2), W(complQ, 1)] },
  { title: 'Gallery Artist', desc: 'Elements of art and a bit of everything', gens: () => [W(() => factQ(ELEMENTS), 5), W(() => factQ(ARTFACTS), 2), W(solidQ, 1), W(textureQ, 1), W(complQ, 1)] },
];

// Hearing the choices would give the answer away for "tap the ___" questions
findColorQ = noRead(findColorQ); findShapeQ = noRead(findShapeQ);

// Explanations
const mixWhy = { 'red+yellow': 'Red and yellow make orange.', 'blue+yellow': 'Blue and yellow make green.', 'red+blue': 'Red and blue make purple.', 'red+white': 'Adding white makes red lighter: pink.', 'black+white': 'Black and white make gray.' };
colorNameQ = withWhy(colorNameQ, q => `This color is ${q.answer}.`);
findColorQ = withWhy(findColorQ, q => `The ${q.answer} paint is the one that looks ${q.answer}.`);
shapeNameQ = withWhy(shapeNameQ, q => ({ circle: 'A circle is perfectly round.', square: 'A square has 4 equal sides.', triangle: 'A triangle has 3 sides.', rectangle: 'A rectangle has 4 sides: 2 long and 2 short.', oval: 'An oval is like a stretched circle, like an egg.', star: 'A star has 5 points.', heart: 'A heart has two bumps on top and a point at the bottom.', diamond: 'A diamond looks like a square standing on its corner.', hexagon: 'A hexagon has 6 sides.', pentagon: 'A pentagon has 5 sides.', octagon: 'An octagon has 8 sides, like a stop sign.' }[q.answer] || `This shape is a ${q.answer}.`));
findShapeQ = withWhy(findShapeQ, q => `Look for the ${q.answer}.`);
sidesQ = withWhy(sidesQ, (q, p) => `Count the straight sides: ${p.replace(/^How many sides does an? /, '').replace(/ have\?$/, '')} has ${q.answer}.`);
objColorQ = withWhy(objColorQ, (q, p) => `A ${p.replace(/^What color is an? /, '').replace(/ usually\?$/, '')} is usually ${q.answer}.`);
mixQ = withWhy(mixQ, q => { const k = Object.keys(mixWhy).find(k => mixWhy[k].includes(q.answer)); return k ? mixWhy[k] : `Those colors mix to make ${q.answer}.`; });
patternQ = withWhy(patternQ, () => 'Look at the part that repeats, then say the pattern out loud to find what comes next.');
lineQ = withWhy(lineQ, q => ({ straight: 'A straight line doesn\'t bend.', zigzag: 'A zigzag line goes up and down in sharp points.', wavy: 'A wavy line goes up and down smoothly, like water.', curly: 'A curly line loops around and around.', dotted: 'A dotted line is made of dots.', dashed: 'A dashed line is made of short lines with gaps.' }[q.answer]));
tintQ = withWhy(tintQ, q => /lighter|darker/.test(q.answer) ? 'White makes colors lighter. Black makes colors darker.' : `Mixing those makes ${q.answer}. White makes colors lighter; black makes them darker.`);
symQ = withWhy(symQ, () => 'If you fold it down the middle, both halves match!');
solidQ = withWhy(solidQ, q => ({ sphere: 'A sphere is round like a ball.', cube: 'A cube is a box with 6 square sides.', cone: 'A cone is round on one end and pointy on the other.', cylinder: 'A cylinder is like a can: round on the top and bottom.' }[q.answer]));
textureQ = withWhy(textureQ, (q, p) => `A ${p.replace(/^How would an? /, '').replace(/ feel\? \(texture\)$/, '')} feels ${q.answer}.`);
complQ = withWhy(complQ, () => 'Opposites on the color wheel: red–green, blue–orange, yellow–purple.');
