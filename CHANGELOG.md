# Changelog

## 1.2.0 — Phase 2 pilot: teach before testing, mastery and review, parent tools, accessibility

A pilot of handoff Phase 2 on one skill (adding, math levels 2–3), as the handoff recommends. Prices and rewards are unchanged; the 8/10 unlock rule is unchanged.

### Added
- **P2-01 Teach before testing (pilot):** the first time she opens math level 2 or 3, Pip shows worked examples. Lanterns light up and are counted aloud (counting on for level 3). Then come two guided practice questions she can't fail (wrong answers trigger "let's count together"). Skippable, replayable with "📖 Learn with Pip", and can be set to first time / every time / off.
- **Hints and "Try one like it":** adding and taking-away questions in math levels 2–3 have a 💡 Hint button (a lantern picture plus "Count with me"). After a wrong answer, "🔁 Try one like it" gives a practice question that doesn't count. Hinted answers are recorded as assisted; practice never changes the score or mastery.
- **P2-02 Skill mastery and spaced review:** first-try, no-hint answers are tracked per skill (fine-grained skills for the pilot, per level elsewhere). Mastered = 8 of the last 10. Reviews come 1, 3 and 7 days later, then about every 3 weeks (intervals adjustable). Skills with low recent accuracy are flagged for practice. Levels never re-lock.
- **Pip suggests** card on the home screen: the grown-up's "Today's focus", else a skill that needs practice, else a review that's due.
- **P2-05 Grown-ups:** this-week view (learning vs games vs other minutes, lessons, right-first-try, hints, per-day bars), skills table with status and "Mark reviewed", lanterns lit out of 60, Today's focus, a separate daily game limit (tickets are kept), relaxed untimed games (no best-score bonus), a printable report and a CSV download.
- **P2-04 Accessibility:** pinch zoom allowed; Calm mode plus respect for the device's reduce-motion setting; focus moves to each new question; keyboard play (1–4 pick, Enter check/next, H hint, Esc close); tapping a speaker while it talks stops it; toasts are announced to screen readers.
- **Illustrations** (made in ChatGPT, original): painted Pip on the home screen, results and teaching intros (waving, counting lanterns, cheering), and a painting for each subject region on the home cards and level banners: Reading Grove, Crystal Caverns, Science Hollow, Rainbow Gardens, Wellness Meadow, Time Tower. About 0.8 MB, cached for offline play; the drawn Pip is the fallback.

### Save format
- Additive, optional fields (`skills`, `daily`, `assignment`, `seenTeach`, `trackingSince`, extra `stats` counters, new settings); schema version stays 2. Older builds ignore them, so a rollback keeps all 1.1 data and loses only the new tracking. Time and first-try tracking start from the day 1.2 is installed; the dashboard says so.

### Not in this pilot (next, after feedback)
- Teaching modes for other skills and subjects; new activity types (storybooks, drag-and-drop spelling, movable clock hands, coloring, timelines); explanations for every wrong answer across all banks; curriculum review by a knowledgeable adult; reward settings and multiple child profiles.


## 1.1.0 — Phase 1: reliability, saves, privacy and tests

Implements handoff items P0-01 to P0-03 and P1-04 to P1-10, plus two owner-requested lesson changes. Prices and rewards are unchanged.

### Owner-requested lesson changes
- **Pick, then check:** tapping an answer only selects it (she can change her mind); **✔ Check** grades it. After any answer, right or wrong, **Next ➜** moves on; nothing advances on its own. The number pad keeps its ✔ and also gets Next.
- **🔊 Read the answers:** reads each choice in turn and lights it up while it's spoken. It's turned off ("Read these yourself") on questions where hearing the choices would give the answer away or they sound alike: find-the-word-you-hear sight words, matching letters, word-to-picture decoding, spelling choices, plurals, past tense, homophones, and "tap the ___ color/shape".

### Fixed
- **P0-01** A grown-up can always reach the PIN screen and dashboard when the daily limit is used up. Typing the PIN slowly is no longer interrupted. The rest screen lifts after midnight or when the limit is changed. PIN entry resets when you leave the screen. Five wrong PINs pause entry for 30 seconds.
- **P0-02** Progress saves immediately after every action and when the app is hidden or closed. Each write is validated and read back, the previous good save is kept, and failures show a visible notice instead of being ignored. A lesson closed halfway resumes at the exact question with the same answers. Each lesson's reward is granted only once.
- **P0-03** Saves are versioned (schema v2) with explicit migrations and strict validation of every field. Imports show a preview, keep an undo copy and reject damaged, oversized or hostile backups without changing anything. New backups never contain the PIN. Changing the PIN keeps the old one until the new one is confirmed.
- **P1-04** Timers, speech, modals and games are cleaned up on every screen change, so late timers can't skip questions or double rewards. Game clocks pause in the background.
- **P1-05** Every lesson has exactly 10 distinct, valid questions (one correct answer, distinct choices), or the app shows a friendly message and nothing is spent.
- **P1-06** Lifetime totals (lessons, accuracy, per subject) are stored permanently instead of being computed from the 300-lesson history. Trophies use them.
- **P1-07** The service-worker cache version is generated from the build. Only old Lanternwood caches are removed, only successful responses are cached, and updates wait for a tap between lessons.
- Science content: penguins are now in a "polar (icy)" habitat (not "arctic"), and confusing amphibian and "bendy" items were replaced.

### Changed
- **P1-08** Removed the Claude account sync and voice hooks, and Google Fonts. The game makes no third-party requests (enforced by a Content-Security-Policy) and uses the device's rounded system font.
- Grown-ups: backup file download/import, "Undo last import/reset", a coverage note for totals rebuilt from v1 history, and the version number.

### Added
- **P1-09** 30 unit tests (including 60,000 seeded lessons across all 60 levels), 19 browser tests and a GitHub Actions workflow (build check, unit and browser tests, optional test-gated Pages deploy).
- **P1-10** AGENTS.md, GAME_DESIGN.md, this changelog and an updated README.

### Migration
- Automatic on first launch. Version 1.0 saves (key `lanternwood_save_v1`) are migrated in place to schema v2. Lifetime totals are rebuilt from the saved history; if that history had reached 300 entries, the dashboard notes that earlier lessons weren't recorded. An untouched copy of the 1.0 save is kept under `lanternwood_save_premigration_v1`.
- Tested against saves captured from the 1.0 build: a fresh save, an early save, and one with 320 lessons played, everything owned and painted art. Coins, tickets, prizes, pet, village, stickers, trophies, art and history all carry over.

### Rollback
- Revert the release on `main`. Version 1.0 opens 1.1 saves with all progress intact (tested). Lessons played while rolled back are not added to lifetime totals after re-upgrading (they remain in history).

### Known limitations
- Not yet tested on a physical iPad or iPhone (Safari or home-screen app). The automated browser tests use Chromium at desktop and phone sizes.
- Fonts were changed to system fonts because the original web fonts couldn't be self-hosted from this environment.
- The time limit still covers learning and games together. Separate limits are planned for Phase 2.

## 1.0.0
- First release: six subjects × 10 levels, prize shop, six mini-games, pet, sticker book, village, music, settings, grown-up area, offline home-screen install.
