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
const PET_FOOD = [{ id: 'berry', e: '🍓', name: 'Berry', price: 10 }, { id: 'carrot', e: '🥕', name: 'Carrot', price: 10 }, { id: 'rice', e: '🍙', name: 'Rice Ball', price: 15 }, { id: 'cookie', e: '🍪', name: 'Cookie', price: 15 }, { id: 'cupcake', e: '🧁', name: 'Cupcake', price: 25 },
  // Mochi boutique additions (handoff Part 5 prices)
  { id: 'blueberry', e: '🫐', name: 'Blueberries', price: 10, boutique: true }, { id: 'apple', e: '🍎', name: 'Apple', price: 10, boutique: true }, { id: 'melon', e: '🍉', name: 'Watermelon', price: 15, boutique: true },
  { id: 'pancake', e: '🥞', name: 'Pancakes', price: 20, boutique: true }, { id: 'icecream', e: '🍦', name: 'Ice Cream', price: 25, boutique: true }, { id: 'magiccake', e: '🧁', name: 'Magic Cupcake', price: 30, boutique: true, glow: true }];
// Mochi boutique clothes: drawn as vectors on Mochi (MOCHI_WEAR_SVG in pet.js). New slots body, wings and aura
// sit beside the original head/face/neck/friend slots.
PET_ACC.push(
  { id: 'rbow', slot: 'head', e: '🌈', name: 'Rainbow Bow', price: 50, boutique: true }, { id: 'fcrown', slot: 'head', e: '💐', name: 'Flower Crown', price: 100, boutique: true },
  { id: 'mhat', slot: 'head', e: '🔮', name: 'Magic Hat', price: 120, boutique: true }, { id: 'rcrown', slot: 'head', e: '💎', name: 'Royal Crown', price: 200, boutique: true },
  { id: 'rglasses', slot: 'face', e: '🤓', name: 'Round Glasses', price: 75, boutique: true }, { id: 'sscarf', slot: 'neck', e: '🧶', name: 'Striped Scarf', price: 60, boutique: true },
  { id: 'fwings', slot: 'wings', e: '🧚', name: 'Fairy Wings', price: 250, boutique: true }, { id: 'wizard', slot: 'body', e: '🧙', name: 'Wizard Outfit', price: 300, boutique: true },
  // Magic effects (cosmetic auras)
  { id: 'sparkletrail', slot: 'aura', e: '✨', name: 'Sparkle Trail', price: 150, boutique: true }, { id: 'flowertrail', slot: 'aura', e: '🌸', name: 'Flower Trail', price: 150, boutique: true },
  { id: 'stardust', slot: 'aura', e: '⭐', name: 'Star Dust', price: 175, boutique: true }, { id: 'firefly', slot: 'aura', e: '🟡', name: 'Firefly Aura', price: 180, boutique: true },
  { id: 'moonglow', slot: 'aura', e: '🌙', name: 'Moon Glow', price: 200, boutique: true }, { id: 'snowsparkle', slot: 'aura', e: '❄️', name: 'Snow Sparkle', price: 200, boutique: true },
  { id: 'rainbowaura', slot: 'aura', e: '🌈', name: 'Rainbow Aura', price: 250, boutique: true }, { id: 'crystalaura', slot: 'aura', e: '💎', name: 'Crystal Aura', price: 400, boutique: true },
  // Winter 2026 outfits: drawn in ChatGPT as art/wear_<id>.webp (see docs/ART_REQUESTS.md); emoji until the art arrives
  { id: 'sunhat', slot: 'head', e: '🌻', name: 'Sunflower Hat', price: 110, boutique: true, art: true }, { id: 'beanie', slot: 'head', e: '🍓', name: 'Strawberry Beanie', price: 90, boutique: true, art: true },
  { id: 'pirate', slot: 'head', e: '🏴‍☠️', name: 'Pirate Hat', price: 150, boutique: true, art: true }, { id: 'bunnyears', slot: 'head', e: '🐰', name: 'Bunny Ears', price: 80, boutique: true, art: true },
  { id: 'astro', slot: 'head', e: '🪐', name: 'Space Helmet', price: 260, boutique: true, art: true }, { id: 'tiara', slot: 'head', e: '💠', name: 'Sparkle Tiara', price: 180, boutique: true, art: true },
  { id: 'heartshades', slot: 'face', e: '😍', name: 'Heart Sunglasses', price: 120, boutique: true, art: true }, { id: 'freckles', slot: 'face', e: '✨', name: 'Star Freckles', price: 70, boutique: true, art: true },
  { id: 'monocle', slot: 'face', e: '🧐', name: 'Fancy Monocle', price: 140, boutique: true, art: true },
  { id: 'pearls', slot: 'neck', e: '📿', name: 'Pearl Necklace', price: 130, boutique: true, art: true }, { id: 'bowtie', slot: 'neck', e: '🎀', name: 'Polka-dot Bow Tie', price: 70, boutique: true, art: true },
  { id: 'daisychain', slot: 'neck', e: '🌼', name: 'Daisy Chain', price: 90, boutique: true, art: true },
  { id: 'raincoat', slot: 'body', e: '🧥', name: 'Yellow Raincoat', price: 160, boutique: true, art: true }, { id: 'tutu', slot: 'body', e: '🩰', name: 'Twirly Tutu', price: 180, boutique: true, art: true },
  { id: 'cape', slot: 'body', e: '🦸', name: 'Hero Cape', price: 220, boutique: true, art: true }, { id: 'sweater', slot: 'body', e: '🧶', name: 'Cozy Sweater', price: 140, boutique: true, art: true },
  { id: 'bflywings', slot: 'wings', e: '🦋', name: 'Butterfly Wings', price: 230, boutique: true, art: true }, { id: 'dflywings', slot: 'wings', e: '🪽', name: 'Dragonfly Wings', price: 200, boutique: true, art: true },
  { id: 'snail', slot: 'friend', e: '🐌', name: 'Snail Buddy', price: 110, boutique: true, art: true }, { id: 'bunnybud', slot: 'friend', e: '🐇', name: 'Bunny Buddy', price: 170, boutique: true, art: true },
  { id: 'bubbleaura', slot: 'aura', e: '🫧', name: 'Bubble Aura', price: 160, boutique: true }, { id: 'heartaura', slot: 'aura', e: '💗', name: 'Heart Aura', price: 170, boutique: true },
  { id: 'leafaura', slot: 'aura', e: '🍁', name: 'Autumn Leaves', price: 160, boutique: true },
  // Adventure rewards: found on Mochi's adventures, never sold
  { id: 'petalaura', slot: 'aura', e: '🌼', name: 'Meadow Petals', price: 0, reward: true }, { id: 'lilycap', slot: 'head', e: '🪷', name: 'Lily Pad Hat', price: 0, reward: true },
  { id: 'starcrown', slot: 'head', e: '🌟', name: 'Starlight Crown', price: 0, reward: true },
);
PET_COLORS.push({ id: 'aqua', name: 'Waterfall Aqua', c: '#bff0ee', d: '#7fd0cb', price: 0, reward: true });
// Toys (reusable; used when playing) and furniture (placed in Mochi's room). The pinecone is free.
const MOCHI_TOYS = [{ id: 'pinecone', e: '🌰', name: 'Pinecone', price: 0 }, { id: 'ball', e: '⚽', name: 'Bouncy Ball', price: 40, img: 'props/ball' }, { id: 'wand', e: '🫧', name: 'Bubble Wand', price: 45 }, { id: 'teddy', e: '🧸', name: 'Teddy', price: 60 },
  { id: 'puzzle', e: '🧩', name: 'Puzzle Box', price: 80 }, { id: 'kite', e: '🪁', name: 'Kite', price: 90 }, { id: 'drum', e: '🥁', name: 'Drum', price: 100 }, { id: 'train', e: '🚂', name: 'Toy Train', price: 150 }, { id: 'carousel', e: '🎠', name: 'Carousel', price: 350 }];
const MOCHI_FURNITURE = [{ id: 'plant', e: '🪴', name: 'Plant', price: 40 }, { id: 'mirror', e: '🪞', name: 'Mirror', price: 60 }, { id: 'lamp', e: '🏮', name: 'Lantern Lamp', price: 75 }, { id: 'bed', e: '🛏️', name: 'Cozy Bed', price: 100 },
  { id: 'bookshelf', e: '📚', name: 'Bookshelf', price: 100 }, { id: 'sofa', e: '🛋️', name: 'Sofa', price: 150 }, { id: 'fountain', e: '⛲', name: 'Fountain', price: 250 }, { id: 'playhouse', e: '🏠', name: 'Playhouse', price: 500 },
  { id: 'mushlamp', e: '🍄', name: 'Mushroom Lamp', price: 0, reward: true }];
// Spots in the room where furniture can go (percent of the 800×480 scene).
const ROOM_SLOTS = [{ id: 'floorL', name: 'Left corner', x: 12, y: 74, size: 15 }, { id: 'floorR', name: 'Right corner', x: 88, y: 74, size: 15 }, { id: 'wallL', name: 'Left wall', x: 22, y: 30, size: 11 }, { id: 'wallR', name: 'Right wall', x: 78, y: 30, size: 11 }];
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
const PET_SLOTS = ['head', 'face', 'neck', 'friend', 'body', 'wings', 'aura'];

