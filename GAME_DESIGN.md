# Lanternwood game design

A cozy, personal learning game for Addison (1st grade, ages 6–8). Lessons come first; play is the reward. The design should feel warm, never pressuring.

## Art direction

- An original world: a lantern-lit forest at dusk with watercolor skies (deep indigo → lavender → rose → peach), cream "paper" cards, moss green, lantern amber and soft rose.
- **Pip** is a small green owl who carries a lantern and acts as the guide. **Mochi** is a round, leaf-sprouted forest friend (the pet; the child can rename it).
- All artwork is inline SVG or emoji. It must stay original: no characters, settings or signature elements from existing films or brands.
- Fonts are the device's rounded system font (SF Pro Rounded on Apple devices). Buttons are large and touch-friendly.

## Core loop

1. Pick a **subject** (6), then a **level** (lantern 1–10).
2. Play a **lesson**: 10 questions, one attempt each. Tap an answer to select it (changeable), then **✔ Check**; after feedback, **Next ➜**. Wrong answers show the correct answer, plus an explanation where one exists. 🔊 reads the question; **🔊 Read the answers** reads each choice in turn, except where hearing them would give the answer away (sight-word recognition, letter matching, decoding, spelling, homophones, "tap the color/shape").
3. **Results**: coins, 1 game ticket, and the next lantern unlocks at 8/10.
4. Spend coins in the **Prize Shop**; spend tickets to play **mini-games**.

Lessons are generated fresh each time. Reading and math are fully generated; science, art, health and history draw from shuffled banks and generators. Each level falls back to questions from easier levels of the same subject only if it can't make 10 of its own.

## Teaching, hints and practice

- **Pip's intro** before the first lesson of every level: hello and a short lesson (tips in `LEVEL_TIPS`, `src/explain.js`) → a worked example from that level's own questions → two guided tries (wrong picks are crossed out until she finds it) → "Let's light your lantern!". Math levels 2–3 use the lantern-counting intros instead. Reading 6 adds the storybook "Pip and the Lost Light"; Health 5 adds "Breathe with Pip". Skip/replay anytime. Teaching never gives or takes coins.
- **💡 Hint:** math adding/taking-away shows the problem as lanterns with "Count with me"; any other question with 3+ answers takes one wrong answer away. Using a hint marks that answer as *assisted*. Grown-ups can turn hints off.
- **Explanations:** every wrong answer shows and says why the right answer is right.
- **🔁 Try one like it** after a wrong answer: a practice question from the same question maker that doesn't count.
- **Activity types:** multiple choice, number pad, tap-to-build tiles (words, sentences, life cycles, routines, timelines, number order), set-the-clock, number-line hops.
- **Mastery:** 8 of the last 10 first-try answers right without a hint. Reviews 1, 3, 7 days later, then about every 3 weeks. Low recent accuracy → "needs practice". The level unlock rule (8/10) is unchanged and levels never re-lock.

## Progression

| Rule | Value |
|---|---|
| Questions per lesson | 10 |
| Pass mark (unlocks next level) | 8/10 (first checked answer counts) |
| Levels per subject | 10; levels never relock |
| Best score per level | Kept (never lowered) |
| Parent override | Grown-ups can set "Unlocked up to" per subject |

## Economy (version 1.1, unchanged from 1.0)

| Event | Reward |
|---|---|
| Finished lesson, passed (≥8) | 10 + 2 × level coins (12–30) |
| Finished lesson, not passed | 3 coins |
| Perfect 10/10 | +15 coins |
| Any finished lesson | +1 game ticket |
| New best mini-game score | +5 coins |

Each lesson is rewarded **once** (by lesson ID), even if it finishes twice.

| Prize | Price (coins) |
|---|---|
| Mini-games (6) | 200–300 each; each play costs 1 ticket |
| Pet snacks | 10–25 (consumable; optional treats, a free leafy snack is always available) |
| Pet accessories (14) | 90–300 |
| Fur colors (5) | 150–400 |
| Mystery sticker (40 to collect) | 50 (75% chance of a new one while any are missing) |
| Village pieces (18) | 40–700 (placeable, can be picked up and moved) |
| Sky decorations (6) | 80–550 |

Trophies are earned automatically from lifetime totals (first lesson, perfect 10, 10/50 lessons, all subjects tried, level 5 and mastery per subject, 1,000 coins earned, pet pal, village builder).

The handoff's proposed economy (bonuses for first mastery, improvement and review) is **not adopted yet**. It needs simulation and owner approval first. The rules: no gambling, paid items, loss aversion or daily-streak pressure.

## Mini-games (one per subject)

| Game | Subject | Play |
|---|---|---|
| Lantern Words | Reading | Tap floating lanterns: rhymes, starting letters, sight words (difficulty follows reading level) |
| Firefly Sums | Math | Tap expressions equal to the target (multiplication from math level 8) |
| Critter Sort | Science | Sort into habitats, living/nonliving, states of matter, animal groups (unlocks with level) |
| Paint Studio | Art | Brush, fill, stamps, eraser, coloring pages, undo/redo; save up to 12 pictures and download them (3-minute session) |
| Picnic Catch | Health | Catch everyday foods or one food group |
| Time Lanterns | History | Long ago vs today, community helpers, American symbols |

Timed games run 45–60 seconds. Clocks pause while the app is in the background.

## Pet and village

- **Mochi never loses anything while Addison is away** (Mochi handoff P0). No hearts, decay, sadness, illness or deadlines; Mochi always welcomes her.
- **Care is free:** cuddle, play, bubble bath, brush, nap (wake any time) and a free leafy snack. Four optional meters (tummy, play, sparkle, energy) range 40–100 and change only while playing with Mochi; nothing is ever locked by a low meter. A bought treat at a full tummy asks first.
- **Friendship XP only goes up:** lesson finished +15, passed +10, perfect +10 (once per lesson), first mastery of a skill +25, care 2–5 (first time each day; 30 a day at most; cuddles always work). Friend level = 1 + XP/100 (up to 50). Forms unlock at 400, 1,400, 2,900 and 4,900 XP (art in Mochi P1). Old saves got a one-time welcome gift: 15 per past lesson (up to 1,400) + 5 per past feeding (up to 100). XP is not a currency and coins/tickets are unchanged.
- **Mochi's home (1.5):** room with hands-on care, wardrobe (forms, colors, seven slots), boutique and decorating. Boutique prices follow the Mochi handoff: food 10–30, clothes 50–300, toys 40–350, furniture 40–500, magic effects 150–400; the pinecone toy and leafy snack are free.
- **Mochi Phase 2 (1.6):** seven rooms; garden that grows by watering only; abilities at each subject's first level-5 pass; scrapbook of milestones (once each, dated); up to 12 local photos; a quiet Mochi in lessons (can be turned off).
- **Mochi Phase 3 (1.7):** eight adventures unlocked by lanterns lit (1, 3, 5, 8, 12, 18, 24, 36); untimed non-lesson puzzles; fixed first-clear find + 30 XP once, then free play. Six companions at each subject's level-10 pass; optional visitors with no care.
- **Mochi 2.0 navigation:** Mochi's Home dashboard first; a sticky header with Main Menu everywhere; one local Back per place (Back to Bedroom / Map / Prize Shop); a labeled Rooms picker; every activity opens with a title and its exit. Controls are above the room picture (portrait) or beside it (landscape), so the main buttons are visible without scrolling.
- **Playroom games (2.1):** Mochi's Forest Dash and Bubble Magic. Free, untimed beginner play; modes Sprout → Explorer → Guardian unlock by finishing the previous mode in that game. Local records only. Finishing a game counts as one `play` care action (existing daily XP rule); no coins, tickets or new rewards.
- **Toy quick play (2.1.5, PLAY-05):** each owned toy has its own short activity (pinecone catch, ball bounces, bubble splits, tea party, puzzle box, kite, drum beats, train tracks, carousel rings). No fail state, no extra rewards: finishing is one `play` care action. Toys are never charged again.
- **Kitchen cooking (2.2.0, COOK-01):** Free cooking and Recipe challenge, each recipe with its own steps (wash, cut, measure, pour fractions, stir, blend, warm, bake, decorate). Free, no fail state, served once as a free feed; recipes are discovered as before.
- **Care that responds to play (2.2.1, CARE-01):** finishing an adventure: fullness −10, playfulness +15, cleanliness −10, energy −15 (owner-approved). Feed, bath and nap restore as before. Meters stay 40–100, never change with time away, never gate anything; changes are shown as chips after each activity.
- **Mochi's personality (2.2.2, CARE-02):** blinks, idle moves and short reactions (chew, shake, wiggle, hop, yawn, jump, cheer) from the existing art; skippable by tapping Mochi, never blocking; calm mode stops the movement; "Mochi talks out loud" setting.
- **Rooms (2.2.3, HOME-01):** furniture can go in every room, one place at a time (moved, never copied); walls, floors and themes are free; up to 3 saved layouts per room; every piece and each room's built-in does something when tapped. No prices changed.
- **Wardrobe and Boutique (2.2.4–2.2.5, SHOP-01/02):** real pictures on cards; on-screen try-on before Buy; up to 6 saved outfits; favorites; take-all-off with undo; seven themed sets built only from existing pieces, each still bought separately at its own price (no bundles).
- **Adventures (2.3, ADV-01):** upgraded destinations are trails of stages with their own mechanics, a real fork and a clue-sticker chest at the end. Lantern requirements and first-clear rewards unchanged (claimAdventure, once). Mushroom Forest first.
- **Mochi's Café (2.1.1):** order → gather → recipe steps (slice, pour, stir, bake, decorate) → serve. Counting and simple fractions grow with the mode; no timers, no penalties beyond the star rating.
- **Treasure Hunt (2.1.2):** random placements with a minimum spacing in each scene's zone; partial cover ≤ half; decoys from Explorer up; silhouettes in Guardian.
- **Music Party (2.1.3):** call-and-response patterns that build on the previous part; Web Audio synthesis only; visual cues carry the game when sound is off.
- **Crystal Quest (2.1.4):** match-three with line/burst specials, ice and rocks; the hint is the best immediate move; an automatic player following the hint wins every Sprout board and nearly all Explorer/Guardian boards within the move limit.
- **Time reporting:** Mochi time is logged as care (rooms, kitchen, bath, wardrobe…) or play (playroom, adventures) and never counts toward the game limit. A Mochi play limit is not in the game; it would need the owner's approval and be off by default.
- The village has 12 ground plots plus sky decorations.

## Curriculum map (grades 1–3)

| Lv | Reading | Math | Science | Art | Health | History |
|---|---|---|---|---|---|---|
| 1 | Letter sounds | Counting & comparing to 20 | Living/nonliving, senses | Colors & shapes | Everyday foods, handwashing | Long ago & today |
| 2 | Short-vowel words, rhymes | Add/subtract within 10 | Plants, animal homes, babies | More shapes | Food groups | Days & months |
| 3 | Blends & digraphs | Within 20, missing addends | Weather, seasons, sky | Color mixing | Body parts | Helpers, rules, needs/wants |
| 4 | Magic e, vowel teams | Place value to 120, skip counting | Light, sound, materials | Patterns | Safety | Maps & directions |
| 5 | Sentences, compounds, plurals | Add within 100, half-hour clocks | States of matter | Warm/cool, lines | Feelings | American symbols |
| 6 | Short stories | Regrouping, coins, even/odd | Animal groups, habitats | Tints, shades, symmetry | Exercise & sleep | Continents & oceans |
| 7 | Syllables, r-controlled, contractions | To 1000, 5-minute clocks | Life cycles, food chains | Tools & kinds of art | Teeth & germs | Inventors |
| 8 | Prefixes/suffixes, parts of speech | Arrays, ×2/5/10, fractions | Earth & water | Complementary, 3D forms, texture | Fire, sun & water safety | Famous Americans |
| 9 | Main idea, inference, homophones | Times tables, division, rounding | Forces & magnets | Rainbow order, patterns | Kindness | Native peoples & early America |
| 10 | Context clues, multiple meanings | Area, perimeter, two-step problems | Fossils, traits, climate | Elements of art | Healthy choices, body systems | World history & timelines |

The level-by-level map with standards codes is in [CURRICULUM.md](CURRICULUM.md). It is an approximation; have a knowledgeable adult review it before claiming alignment with any standard (handoff item P2-03).

## Settings

- **Child Settings (no PIN):** music on/off, song, volume, music in lessons, game music, sound effects, auto read-aloud, voice, speed.
- **Child Settings** also has **Calm mode** (no bouncing, sparkles or confetti).
- **Grown-ups (PIN):** name, daily time limit (everything), separate daily game limit, read-the-answers (all / smart), hints on/off, teaching intros, practice/review suggestions and intervals, timed or relaxed mini-games, Today's focus, levels, coins and tickets, week view, skills, report/CSV, history, backups, PIN, reset.
