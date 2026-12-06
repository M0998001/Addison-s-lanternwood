"""Capture representative saves from the v1 (pre-Phase-1) build.

Usage: python3 tests/fixtures/make_legacy_fixtures.py path/to/legacy/index.html
Writes tests/fixtures/legacy_*.json (raw localStorage strings + backup code).
The saves are produced by running the real v1 code paths in a browser."""
import asyncio, json, sys, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).parent
SRC = pathlib.Path(sys.argv[1]).resolve()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'], **({'executable_path': '/usr/bin/google-chrome'} if pathlib.Path('/usr/bin/google-chrome').exists() else {}))
        async def page():
            ctx = await b.new_context(viewport={'width': 1024, 'height': 768})
            pg = await ctx.new_page(); await pg.goto(SRC.as_uri()); await pg.wait_for_timeout(300); return pg
        out = {}
        # 1. fresh: first launch only
        pg = await page(); await pg.evaluate("save()")
        out['fresh'] = await pg.evaluate("localStorage.getItem('lanternwood_save_v1')")
        # 2. early: two real lessons via the UI (one pass, one fail), a purchase, a pet snack, PIN set
        pg = await page()
        async def play(subj, lvl, n_right):
            await pg.evaluate(f"startLesson('{subj}',{lvl})")
            for i in range(10):
                q = await pg.evaluate('({t:L.qs[L.i].type,a:L.qs[L.i].answer,c:(L.qs[L.i].choices||[]).map(c=>c.value)})')
                right = i < n_right
                if q['t'] == 'mc':
                    k = q['c'].index(q['a']) if right else [j for j, v in enumerate(q['c']) if v != q['a']][0]
                    await pg.click(f'[data-ch="{k}"]')
                else:
                    for d in (q['a'] if right else str(int(q['a']) + 1)): await pg.click(f'[data-d="{d}"]')
                    await pg.click('[data-d=ok]')
                await pg.wait_for_timeout(1250 if right else 150)
                if not right: await pg.click('[data-act=next]')
            await pg.wait_for_timeout(300)
        await play('reading', 1, 9); await play('math', 1, 5)
        await pg.evaluate("S.coins += 100; S.inv.food.berry = 2; S.owned.acc.push('bow'); S.pet.wear.head='bow'; S.settings.pin='2468'; S.settings.limit=30; save()")
        out['early'] = await pg.evaluate("localStorage.getItem('lanternwood_save_v1')")
        # 3. rich: >300 lessons through the real finishLesson path, everything owned, gallery art
        pg = await page()
        await pg.evaluate("""(() => {
          const subs = SUBJECTS.map(s => s.key);
          for (let k = 0; k < 320; k++) { const subj = subs[k % 6]; const lvl = Math.min(S.prog[subj].unlocked, 10);
            L = { subj, lvl, qs: Array(10).fill({}), i: 10, marks: Array.from({length:10}, (_, j) => j < (k % 4 === 0 ? 6 : k % 7 === 0 ? 10 : 8)), answered: false, typed: '' };
            finishLesson(); }
          S.owned.games = GAMES.map(g => g.id); S.owned.acc = PET_ACC.map(a => a.id); S.owned.colors = PET_COLORS.map(c => c.id); S.owned.sky = ['rainbow','stars','dragon'];
          S.pet = Object.assign(S.pet, { name: 'Biscuit', color: 'lav', wear: { head: 'crown', face: 'shades', neck: 'scarf', friend: 'bfly' }, hearts: 4, fedCount: 22 });
          S.inv.food = { berry: 3, cupcake: 1 }; S.inv.village = { oak: 2, castle: 1 };
          S.village.plots = ['cottage', 'oak', null, 'fountain', 'duck', null, 'carousel', 'pine', 'lamp', null, 'sheep', 'hut'];
          STICKERS.slice(0, 25).forEach((s, i) => S.stickers[s[0]] = 1 + (i % 3));
          S.bestGame = { words: 18, sums: 22, sort: 31, picnic: 14, then: 12 };
          S.settings = Object.assign(S.settings, { pin: '1357', limit: 45, rate: 0.75, track: 'musicbox', lessonMusic: 'off', autoRead: true });
          S.tickets = 7; checkTrophies(); save(); })()""")
        await pg.evaluate("go('play',{id:'paint'})"); await pg.wait_for_timeout(400)
        await pg.mouse.move(300, 400); await pg.mouse.down(); await pg.mouse.move(500, 450, steps=8); await pg.mouse.up()
        await pg.click('[data-tool=save]'); await pg.click('[data-tool=save]'); await pg.wait_for_timeout(200)
        out['rich'] = await pg.evaluate("localStorage.getItem('lanternwood_save_v1')")
        # 4. legacy backup code exported by the v1 Grown-ups screen
        await pg.evaluate("go('parent')"); await pg.wait_for_timeout(200)
        await pg.click('[data-p=backup]'); await pg.wait_for_timeout(200)
        out['rich_code'] = await pg.input_value('#bk')
        await b.close()
    for k, v in out.items():
        (OUT / f'legacy_{k}.json').write_text(json.dumps({'source': 'v1 build (main@e4d631f)', 'kind': 'backup_code' if k.endswith('code') else 'localStorage', 'raw': v}, ensure_ascii=False, indent=1))
        print(k, len(v))
asyncio.run(main())
