# Changelog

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
