# Notes for AI agents and developers

Lanternwood is a single-page, offline-first learning game for one child. Keep it simple: plain JavaScript in `src/`, concatenated by `build.py` into one `index.html`. No framework, server, accounts, analytics, ads or third-party requests without the owner's approval.

## Ground rules

1. **Never reset or lose real progress.** Saves live on the child's device. Every change to persistence, rewards or schema needs a migration, fixtures and tests.
2. **Edit `src/`, then run `python3 build.py`.** `index.html` and `sw.js` are generated. CI fails if they don't match (`python3 build.py --check`).
3. **Work on a feature branch with small commits** and open a pull request. The owner reviews before merging; merging to `main` deploys.
4. **Run the tests and report honestly.** Don't claim device testing (real iPad/iPhone) unless it was actually done.
5. Preserve existing behavior unless a requirement explicitly changes it. Keep subject IDs (`reading`, `math`, `science`, `art`, `health`, `history`), catalog item IDs and save key names stable.

## Commands

| Task | Command |
|---|---|
| Build | `python3 build.py` |
| Check build is current | `python3 build.py --check` |
| Unit tests | `node --test tests/unit/*.test.js` (set `LESSONS_PER_LEVEL=50` for a quick run) |
| Browser tests | `python3 -m pytest tests/e2e -q` (needs `pytest` and `playwright`; set `CHROME_PATH` to use an installed Chrome) |
| Re-capture legacy fixtures | `python3 tests/fixtures/make_legacy_fixtures.py <old index.html>` |

## Source map (build order)

| File | Role | DOM? |
|---|---|---|
| `util.js` | RNG (seedable via `R.seed`), `MC`/`NUM` question builders, `validQuestion`, `buildLesson` | no |
| `math.js` … `history.js` | Subject question generators, 10 levels each | no |
| `explain.js` | Explanations (`FACT_WHY`, `GROUP_WHY`), Pip's level tips, the storybook text | no |
| `catalog.js` | Subjects list, shop catalogs, stickers, trophies, ID lists | no |
| `pet.js` | Mochi rules (pure): care, XP, forms, boutique, wardrobe, furniture, abilities, scrapbook, garden, photos, companions, adventures | no |
| `rooms.js` | Decorating rules (pure): spots per room, moving furniture (`placeItem`, one place at a time), walls/floors/themes, saved rooms, save validation (`normalizeRooms`), what furniture and built-ins do | no |
| `outfitsets.js` | Saved outfits, favorites, take-all-off/undo and themed sets (pure), save validation (`normalizeOutfits`) | no |
| `quests.js` | Multi-stage adventure rules (pure): trails, stages, fork paths, clue stickers, the chest (`QUESTS`, `makeQuest`, stage moves) | no |
| `core.js` | Schema, migrations, `normalize` (validation), `createStore` (persistence), rewards, backups | no |
| `skills.js` | Skill catalog, mastery, spaced review, recommendations, daily log, report CSV | no |
| `app.js` | Saving glue, sound/speech, art, router, `Timers`, lessons, time limit, boot, update banner | yes |
| `teach.js` | Pip's teaching intros (data + screen), `artImg` | yes |
| `music.js`, `shop.js`, `settings.js`, `games.js` | Music, shop/stickers/village/grown-ups, kid settings, mini-games | yes |
| `minigames.js` | Playroom game rules (pure): Forest Dash courses and physics, Bubble Magic boards, shots and matching, Café days and steps, Treasure Hunt layouts, Music Party patterns, Crystal Quest boards, game records | no |
| `playroom.js` | Playroom game picker and the game screens: Forest Dash and Bubble Magic (canvas), Mochi's Café, Treasure Hunt, Music Party and Crystal Quest (DOM; Music Party sounds are Web Audio synthesis) | yes |
| `toys.js` | Quick-play rules for each toy (pure): pinecone catch, ball bounce paths, bubble splits, tea party, puzzle box, kite, drum beats, train tracks, carousel | no |
| `toyplay.js` | Toy quick-play screens: moving toys play on top of the room (`#toyfx`), board toys in the side panel | yes |
| `cooking.js` | Kitchen cooking rules (pure): each recipe's steps (`KITCHEN_FLOWS`), Free cooking and Recipe challenge dishes, hints, mix names; uses the Café step engine from `minigames.js` | no |
| `kitchen.js` | Kitchen cooking screens (`cookPanel`, `kitchenHandle`, `data-kact`) | yes |
| `personality.js` | Mochi's personality: idle moves, reaction sounds, skipping, the after-lesson cheer (lines and moves in `MOCHI_REACT`, `pet.js`) | yes |
| `decor.js` | Decorating screens (`decoPanel`, `decoHandle`), furniture and built-in taps (`furnitureHandle`), room look layers | yes |
| `outfits.js` | Wardrobe tabs (incl. My outfits, Sets, Favorites) and Boutique try-on screens, item thumbnails (`itemThumb`) | yes |
| `questplay.js` | Multi-stage adventure screens: trail map, stage scenes and controls, raft clock (`questView`, `questHandle`; tests use `tests/e2e/questhelp.py`) | yes |
| `mochi.js` | Mochi's seven rooms, care activities, wardrobe, boutique, decorating, garden, treasures (abilities, scrapbook, photos), evolution celebration, Mochi in lessons | yes |
| `template.html`, `styles.css`, `sw.template.js` | Page shell (with CSP), styles, service-worker template | — |

Unit tests load the no-DOM files into a VM (`tests/unit/load.js`); keep logic that needs testing in those files.

## Saves and migrations

- Primary key `lanternwood_save_v1` (the name is kept for rollback compatibility). The schema version is in `state.v` (currently **2**, `SCHEMA_VERSION` in `core.js`).
- Other keys: `lanternwood_save_lastgood` (previous write), `lanternwood_save_premigration_v1` (untouched v1 copy), `lanternwood_lesson_v1` (unfinished lesson), `lanternwood_save_preimport` (undo for import/reset), `lanternwood_corrupt_<time>` (unreadable saves; never delete automatically).
- **Additive, optional fields don't bump the version.** Give them defaults in `freshState` and validate them in `normalize`; older builds drop them, so a rollback loses only the new data. Phase 2's `skills`, `daily`, `assignment`, `seenTeach`, `trackingSince`, extra `stats` counters and new `settings` work this way.
- For a breaking change: bump `SCHEMA_VERSION`, add `MIGRATIONS[n]` (n → n+1), extend `normalize`, and add tests that migrate **every** fixture in `tests/fixtures/` with zero issues. Old builds must still open the new save (rollback). If that's impossible, say so in the PR and CHANGELOG.
- `normalize(..., {strict:true})` is used for imports: any issue rejects the import. Loading the device's own save is lenient.
- All saving goes through `save()` → `Store.save()` (validate → keep last good → write → read back). Don't write `localStorage` directly.

## Rewards

- **Mochi (pet.js):** nothing may decay with time away, and friendship XP never decreases. Care changes go through `careAction`, XP through `addPetXp` (lesson XP inside `applyLessonResult`, mastery XP via the `masteryXp` ledger). The one-time legacy welcome XP is guarded by `pet.mochiV`; `lanternwood_save_premochi` keeps the untouched pre-update save.

- `applyLessonResult` in `core.js` is the only place lesson rewards are granted. It is idempotent per lesson ID (`state.rewarded`). Keep any new bonuses inside it and grant each qualifying event once.
- Spend with `spendCoins` / `spendTicket`; balances must never go negative.
- Economy changes need owner approval (see GAME_DESIGN.md).

## Async and navigation

- Use `Timers.later` / `Timers.every` for anything tied to a screen. `go()` resets them, cancels speech, closes modals and stops games.
- Game clocks must pause while `isHidden()`.
- Grown-up screens (`pin`, `parent`) are never interrupted by the time limit.

## Mochi navigation (2.0)

- Places are `M.view`: `home` (dashboard, default), a room id, `decorate`, `adventures`, `adv`, `boutique`. Move between them only with `mochiGo(view)` (buttons use `data-mview`); it resets `Timers`, speech and modals, bumps `M.sid` and scrolls to the top. Async work (photos) must check its session before touching the screen.
- Open Mochi at a place with `go('pet', {view, from})`; `from: 'shop'` makes Back return to the Prize Shop.
- Every activity panel starts with `actHead(title)` (title + exit). Keep primary controls in `.mctl` and the scene in `.mscene` inside `.mlayout`; long lists go in `.mscroll`.
- Browser tests must move with visible controls (Main Menu, Back, tiles); `go()` only for setup. `tests/e2e/test_release20.py` checks the first viewport at five sizes; set `LW_SHOTS=<dir>` to keep screenshots.
- Playroom games: rules in `minigames.js` (no DOM, unit-tested with seeded automatic play-throughs), screens in `playroom.js`. A game is the `game` view (`M.game = {id, mode, layout}`); the loop uses fixed 1/120 s steps, pauses while hidden or paused, and stops when `M.sid` changes. Don't call `render()` while a game runs. New games need a card, How to play, pause, results, replay and records, and a drawn fallback for every picture.
- Toy quick play (PLAY-05): `M.act = {kind:'play', toy, s}` with `s` from `makeToy`. Input goes through `toyHandle` (data-ttap/-tact/-tguest/-ttreat/-ttile/-tdrum/-ttrack); moving toys run `toyFrame` (stops when `M.act` changes). Finishing calls `toyFinish` once, then `finishCare('play')`. A new toy needs its rules in `toys.js`, a `TOY_PLAY` entry and a test that plays it to the end.
- Kitchen cooking (COOK-01): `M.act = {kind:'cook', stage}`; stages menu → pick/choose → steps → done. A dish is a one-order Café day from `makeKitchenDish`; tests can finish one with `tests/e2e/cookhelp.py`. Recording a recipe happens once, on reaching the done screen; serving is one free `feed`.
- The page's CSP forbids eval, so Playwright's string `wait_for_function` fails; poll with `a.js(...)` instead (see `tests/e2e/test_music.py`).
- Day keys: use `today()` and `normDay()`; one form, `YYYY-M-D`, local time.

## Questions

- Answers are select → Check → Next; nothing auto-advances. Mark question types whose choices must not be read aloud with `noRead(...)` (see the end of `reading.js` and `art.js`); `choiceSpeech` (or a choice's `say`, set via `MC(..., {sayChoice})`) is what the read-aloud button says. A unit test checks that readable answers never sound identical.
- Every question must pass `validQuestion` (2–4 distinct choices, exactly one correct, no broken text). `buildLesson` always returns exactly 10 or throws `LESSON_INCOMPLETE`. The seeded test builds 1,000 lessons per level.
- Factual accuracy is not checked by tests. Have a knowledgeable adult review content changes.

## Service worker

`src/sw.template.js` → `sw.js`. The cache name is `lanternwood-<BUILD_ID>`; activation deletes only older `lanternwood-*` caches. Updates wait until the page sends `SKIP_WAITING`, which happens only when the user taps the update button outside a lesson. Add any new shipped file to `STATIC` in `build.py`.

## Privacy

`template.html` sets a Content-Security-Policy that allows only same-origin resources. Don't add external scripts, fonts, images or network calls. Fonts are system fonts; to self-host a font, add the licensed file plus its license to the repo and to `STATIC`.

## Teaching and skills (Phase 2)

- Tag questions with `skill` and `hint` through `MC`/`NUM` options; add the skill to `SKILL_INFO` in `skills.js` with its level. Untagged questions count toward `<subj>.L<level>`.
- Math hints use `{kind:'add'|'sub'|'missing'}`, drawn by `lanternFrame` in `math.js`, with `similarQ` for practice. Every other multiple-choice question gets the generic hint (`hintRemoves`) and practice from `likeQ` (same generator, found via `q.gi`/`q.pool` set by `buildLesson`).
- Every question needs an `explain`. Fact banks get theirs from `FACT_WHY` (keyed by the exact prompt) and sorting questions from `GROUP_WHY`, both in `explain.js`; generators set `explain` directly or via `withWhy`. A unit test fails if any generated question lacks one, so add the why when you add a question.
- Question types: `mc` (`MC`), `num` (`NUM`), `order` (`ORDER`, tap-to-build tiles) and `clock` (`CLOCK`, set the hands). Practice and hints are multiple-choice only.
- Only first, unassisted answers in real lessons count toward mastery. Teaching and practice never change scores, coins or mastery.
- Every level has an intro: custom ones in `TEACH`/`TEACH_FOR` (`teach.js`), otherwise built by `autoTeach` from `LEVEL_TIPS` (`explain.js`). Steps can be text, `example`, `tryGen` (optionally with `makeQ`), `storyPage`, `breathe` or the math `demo`/`tryMax` steps.

## Art

- Illustrations live in `art/` as `.webp` (keep each under ~150 KB). `build.py` picks them up, ships them with the offline cache and exposes their names as `ART_FILES`. Code must always have a fallback when a file is missing (`artImg`).
- Mochi's art pack lives in `art/mochi/` (see its README and manifest). `build.py` embeds `characters/*.svg` as `MOCHI_ART` (recolored by `mochiSvg`) and ships `rooms`, `props` and `companions` as cached files (`MOCHI_FILES`). Every shipped SVG must pass `safe_svg` in `build.py` (plain shapes only); the painted reference stays in `docs/mochi/` and isn't shipped.
- Names in use: `pip_hello`, `pip_count`, `pip_cheer` (teaching), `region_<subject>` (home cards and level banners), `story_1`…`story_4` (Reading 6 storybook), `coloring_pip`, `coloring_garden`, `coloring_cottage` (Paint Studio line art; `prepare_art.py` makes them pure black and white), `dish_<recipe id>` and `cook_bowl` (kitchen cooking), `game_<id>` (Playroom game cards), `dash_bg`, `dash_log`, `dash_stump`, `dash_mushroom`, `dash_star`, `dash_flag` (Forest Dash), `bub_<critter>` (Bubble Magic babies, also the Café customers), `cafe_bg` (Café screen), `hunt_<scene>`, `hunt_<item>`, `hunt_leaves`, `hunt_grass` (Treasure Hunt), `music_bg` (Music Party), `crystal_bg` (Crystal Quest), `wear_<item id>` (Mochi clothing for items with `art: true`, placed by `WEAR_BOX` in `pet.js`; prompts in `docs/ART_REQUESTS.md`).
- Art must be original: no existing characters, films or brands. The current set was made in ChatGPT (the owner prefers ChatGPT for new art); convert downloads with `python3 tools/prepare_art.py <file> <name> …`.
