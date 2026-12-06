// ---------- CATALOG: subjects, prizes, trophies (no DOM; shared by app and tests) ----------
const SUBJECTS = [
  { key: 'reading', region: 'Reading Grove', name: 'Reading', emoji: '📖', tint: '#e9839b33', color: '#e9839b', levels: READING },
  { key: 'math', region: 'Crystal Caverns', name: 'Math', emoji: '🔢', tint: '#4f9fa033', color: '#4f9fa0', levels: MATH },
  { key: 'science', region: 'Science Hollow', name: 'Science', emoji: '🔬', tint: '#5f8f5a33', color: '#5f8f5a', levels: SCIENCE },
  { key: 'art', region: 'Rainbow Gardens', name: 'Art', emoji: '🎨', tint: '#8b55c933', color: '#8b55c9', levels: ART },
  { key: 'health', region: 'Wellness Meadow', name: 'Health', emoji: '🍎', tint: '#f4b94244', color: '#e6a02e', levels: HEALTH },
  { key: 'history', region: 'Time Tower', name: 'History', emoji: '🏛️', tint: '#c0743a33', color: '#c0743a', levels: HISTORY },
];
const SUBJ = Object.fromEntries(SUBJECTS.map(s => [s.key, s]));
const PASS = 8, QCOUNT = 10;

// ---------- Shop catalog ----------
const GAMES = [
  { id: 'words', subj: 'reading', name: 'Lantern Words', e: '🏮', price: 200, desc: 'Tap the floating lanterns with the right words.' },
  { id: 'sums', subj: 'math', name: 'Firefly Sums', e: '✨', price: 200, desc: 'Catch the fireflies that make the magic number.' },
  { id: 'sort', subj: 'science', name: 'Critter Sort', e: '🦔', price: 250, desc: 'Send each critter to its home, fast!' },
  { id: 'paint', subj: 'art', name: 'Paint Studio', e: '🖌️', price: 300, desc: 'Paint, stamp and save your own pictures.' },
  { id: 'picnic', subj: 'health', name: 'Picnic Catch', e: '🧺', price: 250, desc: 'Grab the everyday foods for a healthy picnic.' },
  { id: 'then', subj: 'history', name: 'Time Lanterns', e: '🕰️', price: 250, desc: 'Is it from long ago or today? Catch the right ones!' },
];
const PET_COLORS = [{ id: 'mint', name: 'Mint', c: '#bfe7cf', d: '#8cc9a6', price: 0 }, { id: 'peach', name: 'Peach', c: '#ffd3b8', d: '#f0a988', price: 150 }, { id: 'lav', name: 'Lavender', c: '#d9cdf5', d: '#ae9ce0', price: 150 }, { id: 'sky', name: 'Sky', c: '#c8e3f7', d: '#91c0e3', price: 150 }, { id: 'rose', name: 'Rose', c: '#f9c9d8', d: '#e898b2', price: 200 }, { id: 'gold', name: 'Starlight Gold', c: '#ffe9a3', d: '#f0c552', price: 400 }];
const PET_ACC = [
  { id: 'bow', slot: 'head', e: '🎀', name: 'Ribbon Bow', price: 90 }, { id: 'cap', slot: 'head', e: '🧢', name: 'Ball Cap', price: 100 }, { id: 'flower', slot: 'head', e: '🌸', name: 'Blossom', price: 120 },
  { id: 'tophat', slot: 'head', e: '🎩', name: 'Top Hat', price: 160 }, { id: 'grad', slot: 'head', e: '🎓', name: 'Smart Cap', price: 220 }, { id: 'crown', slot: 'head', e: '👑', name: 'Crown', price: 300 },
  { id: 'glasses', slot: 'face', e: '👓', name: 'Glasses', price: 100 }, { id: 'shades', slot: 'face', e: '🕶️', name: 'Sunglasses', price: 140 },
  { id: 'scarf', slot: 'neck', e: '🧣', name: 'Cozy Scarf', price: 110 }, { id: 'medal', slot: 'neck', e: '🏅', name: 'Gold Medal', price: 200 },
  { id: 'bfly', slot: 'friend', e: '🦋', name: 'Butterfly Buddy', price: 150 }, { id: 'bug', slot: 'friend', e: '🐞', name: 'Ladybug Buddy', price: 120 }, { id: 'chick', slot: 'friend', e: '🐤', name: 'Chick Buddy', price: 180 }, { id: 'moth', slot: 'friend', e: '🌟', name: 'Wish Star', price: 260 },
];
const PET_FOOD = [{ id: 'berry', e: '🍓', name: 'Berry', price: 10 }, { id: 'carrot', e: '🥕', name: 'Carrot', price: 10 }, { id: 'rice', e: '🍙', name: 'Rice Ball', price: 15 }, { id: 'cookie', e: '🍪', name: 'Cookie', price: 15 }, { id: 'cupcake', e: '🧁', name: 'Cupcake', price: 25 }];
const VILLAGE = [
  { id: 'flowers', e: '🌷', name: 'Tulips', price: 40 }, { id: 'sunf', e: '🌻', name: 'Sunflowers', price: 50 }, { id: 'mush', e: '🍄', name: 'Mushroom', price: 50 }, { id: 'oak', e: '🌳', name: 'Oak Tree', price: 70 }, { id: 'pine', e: '🌲', name: 'Pine Tree', price: 70 },
  { id: 'duck', e: '🦆', name: 'Duck', price: 90 }, { id: 'bunny', e: '🐇', name: 'Bunny', price: 90 }, { id: 'tent', e: '⛺', name: 'Tent', price: 100 }, { id: 'lamp', e: '🏮', name: 'Lantern Post', price: 110 }, { id: 'sheep', e: '🐑', name: 'Sheep', price: 120 },
  { id: 'hut', e: '🛖', name: 'Cozy Hut', price: 140 }, { id: 'cottage', e: '🏠', name: 'Cottage', price: 180 }, { id: 'deer', e: '🦌', name: 'Deer', price: 180 }, { id: 'ghouse', e: '🏡', name: 'Garden House', price: 250 },
  { id: 'fountain', e: '⛲', name: 'Fountain', price: 320 }, { id: 'circus', e: '🎪', name: 'Big Top', price: 380 }, { id: 'carousel', e: '🎠', name: 'Carousel', price: 480 }, { id: 'castle', e: '🏰', name: 'Castle', price: 700 },
];
const SKY = [{ id: 'stars', e: '✨', name: 'Twinkle Stars', price: 80, pos: 'left:12%;top:8%' }, { id: 'kite', e: '🪁', name: 'Kite', price: 100, pos: 'left:70%;top:20%' }, { id: 'balloon', e: '🎈', name: 'Balloon', price: 120, pos: 'left:40%;top:14%' }, { id: 'rainbow', e: '🌈', name: 'Rainbow', price: 260, pos: 'left:52%;top:30%;font-size:clamp(50px,9vw,96px)' }, { id: 'comet', e: '☄️', name: 'Comet', price: 200, pos: 'left:24%;top:30%' }, { id: 'dragon', e: '🐉', name: 'Sky Dragon', price: 550, pos: 'left:80%;top:4%' }];
const STICKERS = [
  ['🦊', 'Fox'], ['🦉', 'Owl'], ['🐢', 'Turtle'], ['🦄', 'Unicorn'], ['🐙', 'Octopus'], ['🦋', 'Butterfly'], ['🐝', 'Bee'], ['🐳', 'Whale'], ['🦔', 'Hedgehog'], ['🐸', 'Frog'],
  ['🌙', 'Moon'], ['⭐', 'Star'], ['🌈', 'Rainbow'], ['☁️', 'Cloud'], ['🌻', 'Sunflower'], ['🍄', 'Mushroom'], ['🌸', 'Blossom'], ['🍀', 'Clover'], ['🌊', 'Wave'], ['🔥', 'Spark'],
  ['🍓', 'Berry'], ['🍩', 'Donut'], ['🧁', 'Cupcake'], ['🍉', 'Melon'], ['🍭', 'Lolly'], ['🍪', 'Cookie'], ['🎈', 'Balloon'], ['🪁', 'Kite'], ['🎀', 'Bow'], ['👑', 'Crown'],
  ['🚂', 'Train'], ['🚀', 'Rocket'], ['⛵', 'Sailboat'], ['🎠', 'Carousel'], ['🏮', 'Lantern'], ['🔮', 'Crystal'], ['🪄', 'Wand'], ['🗝️', 'Old Key'], ['💎', 'Gem'], ['🐉', 'Dragon'],
];
const STICKER_PACK = 50;
const TROPHIES = [
  { id: 'first', e: '🥉', name: 'First Lesson', test: s => s.stats.lessons >= 1 },
  { id: 'perfect', e: '💯', name: 'Perfect 10', test: s => s.stats.perfect >= 1 },
  { id: 'ten', e: '🥈', name: '10 Lessons', test: s => s.stats.lessons >= 10 },
  { id: 'fifty', e: '🥇', name: '50 Lessons', test: s => s.stats.lessons >= 50 },
  { id: 'allsubj', e: '🌈', name: 'Tried Them All', test: s => SUBJECTS.every(x => (s.stats.bySubj[x.key] || {}).lessons >= 1) },
  ...SUBJECTS.map(x => ({ id: x.key + '5', e: x.emoji, name: `${x.name} Lv 5`, test: s => s.prog[x.key].unlocked >= 6 })),
  ...SUBJECTS.map(x => ({ id: x.key + '10', e: '🏆', name: `${x.name} Master`, test: s => (s.prog[x.key].best[10] || 0) >= PASS })),
  { id: 'rich', e: '💰', name: '1,000 Coins Earned', test: s => s.totalCoins >= 1000 },
  { id: 'petpal', e: '💞', name: 'Pet Pal (fed 15×)', test: s => s.pet.fedCount >= 15 },
  { id: 'builder', e: '🏘️', name: 'Village Builder', test: s => s.village.plots.filter(Boolean).length >= 8 },
];

const SUBJECT_KEYS = SUBJECTS.map(s => s.key);
const TRACK_IDS = ['lullaby', 'waltz', 'musicbox'];
const LIMIT_CHOICES = [0, 15, 20, 30, 45, 60, 90];
const PET_SLOTS = ['head', 'face', 'neck', 'friend'];

