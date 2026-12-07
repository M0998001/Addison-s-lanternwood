# 🏮 Addison's Lanternwood

A cozy, magical learning game for a 1st grader, made for iPad and iPhone. It runs in the browser and can be installed to the home screen like an app. No accounts, ads, analytics or tracking.

**▶ Play:** https://m0998001.github.io/Addison-s-lanternwood/

## What's inside

- **6 subjects**: Reading, Math, Science, Art, Health and History, each with **10 levels** (start of 1st grade → end of 3rd grade).
- **10 new questions every lesson.** Reading and math questions are generated fresh each time; the other subjects mix and shuffle from question banks.
- **Score 8/10 to unlock the next level.**
- **Coins** for every finished lesson (more for passing and higher levels, +15 for a perfect score), plus **1 game ticket**.
- **Prize Shop**: 6 mini-games (one per subject, each play uses a ticket), a pet to feed and dress up, a sticker book with trophies, and a village to build.
- **Pip teaches** every level (tips, a worked example, guided tries), plus a storybook and a breathing exercise. Every question has a 💡 hint, an explanation and "Try one like it" practice; Pip suggests practice and review.
- **Activities:** multiple choice, number pad, tap-to-build tiles, set-the-clock, number-line hops, and a Paint Studio with coloring pages.
- **Read-aloud** 🔊 on every question and its answers, background music, Calm mode and kid-friendly Settings.
- **Grown-ups area** (press and hold ⚙️ on the home screen, then PIN): this week's learning vs game time, skills and mastery, Today's focus, level unlocks, time and game limits, printable report/CSV, coins and tickets, backups.

See [GAME_DESIGN.md](GAME_DESIGN.md) for mechanics and economy, [CURRICULUM.md](CURRICULUM.md) for the level-by-level curriculum, and [CHANGELOG.md](CHANGELOG.md) for release notes.

## Install on iPad / iPhone

1. Open the Play link in **Safari**.
2. Tap **Share** → **Add to Home Screen**.
3. Open it from the new 🦉 icon. After the first visit it works offline.

When a new version is published, a **"A new version of Lanternwood is ready"** button appears on the home screen (never during a lesson or game). Tapping it saves progress and reloads.

## Privacy

- Everything stays on the device. The game makes **no requests to any other website** (a Content-Security-Policy enforces this), and it uses the device's built-in fonts.
- Nothing is uploaded: no accounts, cloud sync, analytics or tracking.
- Progress is stored in the browser's local storage on that device. **Safari and the home-screen app keep separate saves**, so pick one (the home-screen app is best). Deleting website data in Safari settings deletes progress, so keep a backup.
- The grown-up PIN is a simple gate on that device, not strong security. It is never included in backups.

## Saving, backups and recovery

- Progress saves after every answer, purchase and change, and whenever the app is closed or hidden. A lesson closed halfway resumes at the same question with the same score.
- If saving fails (for example, the device is out of space), a red notice appears at the bottom of the screen.
- **Backups:** Grown-ups → *Backup & move progress* → **Download backup file** (or **Copy backup code**). To restore on any device: **Choose backup file** (or paste a code and tap **Restore**). You'll see a side-by-side preview before anything changes. The device keeps its own PIN, and **Undo last import** is available afterwards. Older `LW1:` codes from version 1.0 still work.
- **Automatic safety copies on the device:** the previous good save, an untouched copy of any version 1.0 save made before its first upgrade, and a copy of any save that could not be read (it is never deleted automatically; the Grown-ups screen offers it as a download).

## Development

The source is in `src/`. `index.html` and `sw.js` are **generated**; never edit them directly.

```bash
python3 build.py            # rebuild index.html and sw.js after changing src/
python3 build.py --check    # verify the generated files match src/ (CI runs this)
node --test tests/unit/*.test.js                       # unit tests (Node 20+)
pip install pytest playwright && python3 -m playwright install chromium
python3 -m pytest tests/e2e -q                         # browser tests
```

The service-worker cache version is a hash of every shipped file, so it changes automatically on each build. Read [AGENTS.md](AGENTS.md) before making changes, especially to saves or rewards.

## Deployment

GitHub Actions (`.github/workflows/ci.yml`) runs the build check, unit tests and browser tests on every push and pull request.

- **Current setup:** Pages deploys from the `main` branch. Merge only pull requests whose checks are green.
- **Recommended:** in *Settings → Pages*, set *Source* to **GitHub Actions**, and in *Settings → Secrets and variables → Actions → Variables*, add `PAGES_VIA_ACTIONS` = `true`. Pages will then deploy only after the tests pass.

## Rolling back a release

1. Revert the release on `main` (for a merged pull request: `git revert -m 1 <merge-commit>`), push, and let Pages redeploy.
2. Saves keep working: the save key is unchanged, and version 1.0 opens a version 1.1 save with all progress, prizes and art (tested). If an upgrade ever went wrong on a device, the untouched pre-upgrade copy is in local storage under `lanternwood_save_premigration_v1`, and any backup file can be imported.
3. Known effect: lessons played while rolled back still appear in recent history after re-upgrading, but are not added to the lifetime totals.
