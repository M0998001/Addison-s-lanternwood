import json, re, subprocess, sys, time

def wait_for(a, expr, timeout=10):
    # The page's CSP forbids eval, so poll with evaluate instead of wait_for_function
    end = time.time() + timeout
    while time.time() < end:
        if a.js(expr): return
        a.page.wait_for_timeout(100)
    raise AssertionError('timed out waiting for ' + expr)
import pytest
from conftest import ROOT, legacy

SCREENS = ['home', 'shop', 'games', 'pet', 'stickers', 'village', 'settings', 'pin']

def test_build_is_reproducible():
    r = subprocess.run([sys.executable, str(ROOT / 'build.py'), '--check'], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr

@pytest.mark.parametrize('viewport', [{'width': 1280, 'height': 800}, {'width': 390, 'height': 844}], ids=['desktop', 'phone'])
def test_smoke_every_screen_no_errors_no_third_party(make_app, viewport):
    a = make_app(viewport=viewport).open()
    for s in SCREENS: a.js(f"go('{s}')"); a.page.wait_for_timeout(120)
    a.js("go('levels',{subj:'history'})")
    a.lesson('reading', 1, right=9)
    assert a.screen() == 'results'
    assert a.errors == [] and a.third_party() == []

def test_lesson_rewards_once_and_survive_reload(make_app):
    a = make_app().open()
    a.lesson('math', 1, right=10)
    st = a.js('({c:S.coins,t:S.tickets,u:S.prog.math.unlocked,n:S.stats.lessons})')
    assert st == {'c': 27, 't': 1, 'u': 2, 'n': 1}
    a.page.reload(); a.page.wait_for_timeout(500)
    assert a.js('({c:S.coins,t:S.tickets,u:S.prog.math.unlocked,n:S.stats.lessons})') == st
    assert a.screen() == 'home' and a.errors == []

def test_resume_exact_question_and_score_after_closing(make_app):
    a = make_app().open()
    a.js("startLesson('reading',1,{skipTeach:true})"); a.page.wait_for_timeout(150)
    for right in [True, False, True, True]: a.answer(right)
    before = a.js('({id:L.id,i:L.i,m:L.marks,p:L.qs.map(q=>q.prompt+q.answer)})')
    assert before['i'] == 4
    a.page.reload(); a.page.wait_for_timeout(600)
    after = a.js('({id:L.id,i:L.i,m:L.marks,p:L.qs.map(q=>q.prompt+q.answer)})')
    assert a.screen() == 'lesson' and after == before
    # closing right after answering (before the auto-advance) resumes at the next question, answer kept
    a.answer(True, wait=False); a.page.reload(); a.page.wait_for_timeout(600)
    assert a.js('L.i') == 5 and a.js('L.marks.length') == 5
    for i in range(5): a.answer(True)
    a.page.wait_for_timeout(300)
    assert a.screen() == 'results' and a.js('S.stats.lessons') == 1 and a.js('S.history[0].score') == 9  # 3 of the first 4, then 6 more
    assert a.js("localStorage.getItem(KEYS.lesson)") is None and a.errors == []

def test_rapid_taps_and_navigation_never_skip_or_double_reward(make_app):
    a = make_app().open()
    a.js("startLesson('math',1,{skipTeach:true})"); a.page.wait_for_timeout(150)
    q = a.q()
    if q['t'] == 'mc':
        k = q['c'].index(q['a']); a.page.dblclick(f'[data-ch="{k}"]'); a.page.click('[data-act=check]')
    elif q['t'] == 'num':
        for d in q['a']: a.page.click(f'[data-d="{d}"]')
        a.page.click('[data-d=ok]'); a.page.click('[data-d=ok]')
    else:
        a.answer(True, wait=False); a.js("document.querySelector('[data-act=check]') && document.querySelector('[data-act=check]').click()")
    for _ in range(4): a.js("document.querySelector('[data-act=next]') && document.querySelector('[data-act=next]').click()")
    assert a.js('L.i') == 1, 'one answer = one step, however many taps'
    # answer then leave before tapping Next: nothing late acts on the next screen
    a.answer(True, wait=False); a.js("go('home')"); a.page.wait_for_timeout(1500)
    assert a.screen() == 'home'
    a.js("startLesson('math',1,{skipTeach:true})"); a.page.wait_for_timeout(100)
    for i in range(10): a.answer(i > 0)
    a.page.wait_for_timeout(300)
    coins = a.js('S.coins')
    a.js("L = {id: S.rewarded[S.rewarded.length-1], subj:'math', lvl:1, qs:[], i:10, marks:Array(10).fill(true)}; finishLesson()")
    assert a.js('S.coins') == coins and a.js('S.stats.lessons') == 1
    # quit modal: stale modal can't act after navigation
    a.js("startLesson('art',1,{skipTeach:true})"); a.page.click('[data-act=quit]'); a.js("go('home')")
    assert a.js("document.querySelectorAll('.modal').length") == 0
    assert a.errors == []

def mc_lesson(a, subj='science', lvl=1):
    """Start a lesson whose current question is multiple choice with readable answers."""
    for _ in range(20):
        a.js(f"startLesson('{subj}',{lvl},{{skipTeach:true}})"); a.page.wait_for_timeout(80)
        if a.js("L.qs[0].type === 'mc' && L.qs[0].readChoices !== false"): return
    raise AssertionError('no multiple-choice question found')

def test_tapping_an_answer_only_selects_it_until_check(make_app):
    a = make_app().open(); mc_lesson(a)
    q = a.q(); right = q['c'].index(q['a']); wrong = [j for j, v in enumerate(q['c']) if v != q['a']][0]
    assert a.page.is_disabled('[data-act=check]'), 'Check waits for a choice'
    a.page.click(f'[data-ch="{wrong}"]')
    assert a.js('L.answered') is False and a.js('L.marks.length') == 0
    assert a.js(f"document.querySelector('[data-ch=\"{wrong}\"]').classList.contains('sel')")
    a.page.click(f'[data-ch="{right}"]')   # change of mind
    assert a.js('L.sel') == right and a.js("document.querySelectorAll('.choice.sel').length") == 1
    a.page.click('[data-act=check]')
    assert a.js('L.marks[0]') is True
    a.page.wait_for_timeout(2500)
    assert a.js('L.i') == 0, 'a right answer no longer moves on by itself'
    assert a.js("document.querySelectorAll('[data-act=check]').length") == 0
    assert a.page.is_disabled(f'[data-ch="{wrong}"]') and a.js('L.marks[0]') is True, 'no changing after Check'
    a.page.click('[data-act=next]'); assert a.js('L.i') == 1
    assert a.errors == []

def test_read_the_answers_button_reads_each_choice_in_turn(make_app):
    a = make_app().open(); mc_lesson(a)
    a.js("window.__said = []; const orig = window.speechSynthesis.speak.bind(window.speechSynthesis); window.speechSynthesis.speak = u => { window.__said.push(u.text); return orig(u); }; 0")
    n = a.js('L.qs[0].choices.length')
    seen = []
    a.page.click('[data-act=readans]')
    for _ in range(80):
        k = a.js("[...document.querySelectorAll('.choice')].findIndex(b => b.classList.contains('reading'))")
        if k >= 0 and (not seen or seen[-1] != k): seen.append(k)
        if len(seen) == n and k == -1: break
        a.page.wait_for_timeout(150)
    assert seen == list(range(n)), seen
    said = a.js('window.__said')
    assert len(said) == n and all(s.strip('? ').strip() for s in said), said
    assert said == a.js("L.qs[0].choices.map((c, k, all) => (k === all.length - 1 && k > 0 ? 'or, ' : '') + choiceSpeech(c) + '?')")
    assert a.js('L.answered') is False, 'reading the answers does not pick one'
    # leaving mid-read stops it
    a.page.click('[data-act=readans]'); a.page.wait_for_timeout(200); a.js("go('home')"); a.page.wait_for_timeout(2500)
    assert a.js("document.querySelectorAll('.reading').length") == 0 and a.errors == []

def test_read_answers_is_off_where_it_would_give_the_answer_away(make_app):
    a = make_app().open()
    a.js("startLesson('reading',1,{skipTeach:true}); L.qs[0] = sightQ(0); render()")
    assert not a.page.is_disabled('.readans'), 'every answer can be read by default'
    a.js("S.settings.readAnswers = 'smart'; render()")
    assert a.page.is_disabled('.readans') and 'yourself' in a.page.inner_text('.readans')
    a.js("L.qs[0] = spellPicQ(TEAM_PICS); render()"); assert a.page.is_disabled('.readans')
    a.js("L.qs[0] = rhymeQ(); render()"); assert not a.page.is_disabled('.readans')

def expire_limit(a, minutes=15):
    a.js(f"S.settings.limit={minutes}; S.time={{day:today(),sec:{minutes}*60+5}}; save(); go('home')")

def enter_pin(a, pin, gap=0):
    for d in pin:
        a.page.click(f'[data-pd="{d}"]')
        if gap: a.page.wait_for_timeout(gap)

def test_parent_can_always_get_in_when_time_is_up(make_app):
    a = make_app().open()
    a.js("S.settings.pin='2468'; save()"); expire_limit(a)
    assert a.screen() == 'rest'
    a.js("go('pin')")
    enter_pin(a, '24', gap=1500); a.page.wait_for_timeout(2500)   # slow typing across several timer ticks
    assert a.screen() == 'pin' and a.js('pinBuf') == '24'
    enter_pin(a, '68', gap=800)
    assert a.screen() == 'parent'
    a.page.wait_for_timeout(2200)
    assert a.screen() == 'parent', 'dashboard is not interrupted'
    a.page.select_option('#limit', '0'); a.page.click('[data-p=savesettings]')
    a.page.click('[data-go=home]')
    assert a.screen() == 'home'
    # leaving the dashboard with time still up goes back to rest, and the PIN is needed again
    expire_limit(a); assert a.screen() == 'rest'
    a.js("go('parent')"); assert a.screen() == 'pin'
    assert a.errors == []

def test_wrong_pin_cancel_and_lockout(make_app):
    a = make_app().open()
    a.js("S.settings.pin='1111'; save()"); expire_limit(a)
    a.js("go('pin')"); enter_pin(a, '9999')
    assert a.screen() == 'pin'
    enter_pin(a, '12'); a.page.click('[data-go=home]')
    assert a.screen() == 'rest' and a.js('pinBuf') == ''
    a.js("go('pin')")
    for _ in range(4): enter_pin(a, '0000')
    assert a.js('Date.now() < pinLockUntil')
    assert a.page.is_disabled('[data-pd="1"]'), 'keypad locked for 30s'
    a.js("HANDLERS.pin({dataset:{pd:'1'}})"); assert a.js('pinBuf') == '', 'locked keypad ignores input'
    a.js('pinLockUntil = 0; render()'); enter_pin(a, '1111')
    assert a.screen() == 'parent' and a.errors == []

def test_time_limit_lifts_after_midnight(make_app):
    a = make_app().open()
    expire_limit(a); assert a.screen() == 'rest'
    a.js("S.time.day='2000-1-1'"); a.page.wait_for_timeout(1300)
    assert a.screen() == 'home' and a.js('S.time.sec') < 5
    # reopening the app on a new day also starts fresh
    a.js("S.settings.limit=15; S.time={day:'2000-1-1',sec:99999}; save()"); a.page.reload(); a.page.wait_for_timeout(500)
    assert a.screen() == 'home'

def test_lesson_in_progress_may_finish_after_limit(make_app):
    a = make_app().open()
    a.js("startLesson('health',1,{skipTeach:true})"); a.page.wait_for_timeout(100)
    a.js("S.settings.limit=15; S.time={day:today(),sec:900}"); a.page.wait_for_timeout(1300)
    assert a.screen() == 'lesson'
    for i in range(10): a.answer(True)
    a.page.wait_for_timeout(300)
    assert a.screen() == 'results'
    a.page.click('[data-start]'); assert a.screen() == 'rest', 'no new lesson once time is up'

def test_cancelled_pin_change_keeps_old_pin(make_app):
    a = make_app().open()
    a.js("S.settings.pin='1357'; parentAuth=true; save(); go('parent')")
    a.page.click('[data-p=pin]'); enter_pin(a, '2468'); a.page.click('[data-go=parent]')
    assert a.js('S.settings.pin') == '1357'
    a.page.click('[data-p=pin]'); enter_pin(a, '2468'); enter_pin(a, '2469')
    assert a.js('S.settings.pin') == '1357', 'mismatch keeps old'
    enter_pin(a, '2468'); enter_pin(a, '2468')
    assert a.js('S.settings.pin') == '2468' and a.screen() == 'parent'
    assert json.loads(a.js("localStorage.getItem(KEYS.save)"))['settings']['pin'] == '2468'

def test_backup_file_roundtrip_preview_and_undo(make_app, tmp_path):
    a = make_app(init_storage={'lanternwood_save_v1': legacy('rich')}).open()
    a.js("S.settings.pin='1357'; parentAuth=true; save(); go('parent')")
    with a.page.expect_download() as dl: a.page.click('[data-p=download]')
    f = tmp_path / 'backup.json'; dl.value.save_as(f)
    data = json.loads(f.read_text())
    assert data['format'] == 'lanternwood-backup' and data['state']['settings']['pin'] is None
    rich = a.js('({c:S.coins,g:S.gallery.length,v:S.village.plots,n:S.stats.lessons})')
    # a different device with its own PIN imports it
    b = make_app().open()
    b.js("S.settings.pin='9999'; S.coins=5; parentAuth=true; save(); go('parent')")
    b.page.set_input_files('#bkfile', str(f)); b.page.wait_for_timeout(300)
    assert 'Replace progress' in b.page.inner_text('.modal')
    b.page.click('[data-m=yes]'); b.page.wait_for_timeout(200)
    assert b.js('({c:S.coins,g:S.gallery.length,v:S.village.plots,n:S.stats.lessons})') == rich
    assert b.js('S.settings.pin') == '9999'
    b.page.click('[data-p=undoimport]'); b.page.click('[data-m=yes]'); b.page.wait_for_timeout(200)
    assert b.js('S.coins') == 5 and b.js('S.settings.pin') == '9999'
    assert a.errors == [] and b.errors == []

def test_bad_backup_rejected_without_changes(make_app, tmp_path):
    a = make_app().open()
    a.js("S.coins=77; parentAuth=true; save(); go('parent')")
    before = a.js('localStorage.getItem(KEYS.save)')
    for text in ['{"format":"lanternwood-backup","version":2,"state":{"prog":{"math":{"unlocked":99}}}}', 'LW2:abc', '{"v":1,"coins":']:
        a.page.fill('#bk', text); a.page.click('[data-p=restore]')
        assert "can't be used" in a.page.inner_text('.modal'); a.page.click('[data-m=ok]')
    f = tmp_path / 'x.json'; f.write_text('not a backup'); a.page.set_input_files('#bkfile', str(f)); a.page.wait_for_timeout(200)
    assert a.js("document.querySelectorAll('.modal').length") == 1
    assert a.js('localStorage.getItem(KEYS.save)') == before and a.js('S.coins') == 77

def test_legacy_rich_save_migrates_in_the_browser(make_app):
    raw = legacy('rich')
    a = make_app(init_storage={'lanternwood_save_v1': raw}).open()
    v1 = json.loads(raw)
    assert a.js('BOOT.status') == 'migrated'
    assert a.js('localStorage.getItem(KEYS.preMigration)') == raw
    st = a.js('({v:S.v,c:S.coins,t:S.tickets,games:S.owned.games,plots:S.village.plots,g:S.gallery.length,pet:S.pet.name,n:S.stats.lessons})')
    assert st == {'v': 2, 'c': v1['coins'], 't': v1['tickets'], 'games': v1['owned']['games'], 'plots': v1['village']['plots'], 'g': 2, 'pet': 'Biscuit', 'n': 300}
    a.js("parentAuth=true; go('parent')")
    txt = a.page.inner_text('#app')
    assert 'All-time lessons: 300' in txt and 'at least this high' in txt
    for s in ['pet', 'village', 'stickers', 'games']: a.js(f"go('{s}')")
    assert a.errors == []

def test_corrupt_save_is_kept_and_parent_told(make_app):
    a = make_app(init_storage={'lanternwood_save_v1': '{"v":2,"coins":12,"prog":'}).open()
    assert a.js('BOOT.status') == 'corrupt'
    assert 'A note for grown-ups' in a.page.inner_text('.modal')
    keys = a.js("Object.keys(localStorage).filter(k => k.startsWith(KEYS.corruptPrefix))")
    assert len(keys) == 1 and a.js(f"localStorage.getItem('{keys[0]}')") == '{"v":2,"coins":12,"prog":'

def test_storage_failure_is_visible_and_nothing_crashes(make_app):
    blocker = "(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__blockSaves && k === 'lanternwood_save_v1') { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } return orig.call(this, k, v); }; })()"
    a = make_app(init_script=blocker).open()
    a.js('window.__blockSaves = true')
    a.lesson('art', 1, right=8)
    assert a.screen() == 'results'
    assert a.page.is_visible('#savewarn') and 'out of space' in a.page.inner_text('#savewarn')
    a.js('window.__blockSaves = false; save()')
    assert not a.page.is_visible('#savewarn')
    assert [e for e in a.errors if 'quota' not in e.lower()] == []

def test_visibility_change_saves_and_pauses_game(make_app):
    a = make_app().open()
    a.js("S.owned.games=['sort']; S.tickets=2; S.coins=3; save(); go('games')")
    a.page.click('[data-game=sort]'); a.page.wait_for_timeout(1100)
    a.js("Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'}); S.coins=4; document.dispatchEvent(new Event('visibilitychange'))")
    assert json.loads(a.js('localStorage.getItem(KEYS.save)'))['coins'] == 4
    t0 = int(a.page.inner_text('#gt')); a.page.wait_for_timeout(2300)
    assert int(a.page.inner_text('#gt')) == t0, 'game clock paused while hidden'
    a.js("Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'})"); a.page.wait_for_timeout(2300)
    assert int(a.page.inner_text('#gt')) < t0

def test_all_six_games_cost_a_ticket_run_to_the_end_and_exit_cleanly(make_app):
    a = make_app(clock=True).open()
    a.js("S.owned.games=GAMES.map(g=>g.id); S.tickets=20; save(); go('games')")
    for gid in ['words', 'sums', 'sort', 'picnic', 'then', 'paint']:
        t = a.js('S.tickets'); a.page.click(f'[data-game="{gid}"]'); a.page.clock.run_for(800)
        assert a.js('S.tickets') == t - 1 and a.screen() == 'play'
        if gid == 'sort':
            for _ in range(3): a.js("(() => { const it = document.querySelector('#si'); const b=[...document.querySelectorAll('[data-bin]')]; b[0].click(); })()")
        a.page.clock.run_for(200_000)
        assert a.js("document.querySelectorAll('.modal').length") == 1, gid
        a.page.click('[data-m=games]' if gid != 'paint' else '[data-m=games]')
        assert a.screen() == 'games'
    # leaving mid-game: no stray timers
    a.page.click('[data-game="words"]'); a.page.clock.run_for(2000); a.page.click('[data-go=games]'); a.page.clock.run_for(60_000)
    assert a.js("document.querySelectorAll('.modal').length") == 0 and a.screen() == 'games'
    # no tickets: nothing starts
    a.js("S.tickets=0; render()"); a.page.click('[data-game="sums"]')
    assert a.screen() == 'games' and a.js('S.tickets') == 0
    assert a.errors == []

def test_offline_install_and_safe_update(make_app, site):
    a = make_app().open(wait=300)
    wait_for(a, 'navigator.serviceWorker.controller !== null')
    a.js("S.coins=321; save()")
    a.js("caches.open('other-app-cache').then(c => c.put('/x', new Response('keep me')))")
    # offline: reload and walk every screen and game
    a.ctx.set_offline(True); a.page.reload(); a.page.wait_for_timeout(600)
    assert a.screen() == 'home' and a.js('S.coins') == 321
    a.js("S.owned.games=GAMES.map(g=>g.id); S.tickets=10; save()")
    for s in SCREENS + ['parent']: a.js(f"go('{s}')")
    for g in ['words', 'sums', 'sort', 'picnic', 'then', 'paint']: a.js(f"go('play',{{id:'{g}'}})"); a.page.wait_for_timeout(150)
    a.js("go('home')"); a.ctx.set_offline(False)
    # publish a new version (changed build id) while she is mid-lesson
    old_id = a.js('BUILD_ID')
    for name in ['index.html', 'sw.js']:
        p = site['dir'] / name; p.write_text(p.read_text().replace(old_id, 'testupdate1'))
    a.js("startLesson('math',1,{skipTeach:true})"); a.page.wait_for_timeout(100)
    a.js("navigator.serviceWorker.getRegistration().then(r => r.update())")
    wait_for(a, 'swWaiting !== null')
    assert not a.page.is_visible('#updbar'), 'no update prompt during a lesson'
    a.answer(True); assert a.screen() == 'lesson', 'lesson not interrupted'
    a.js("Store.clearLesson(); go('home')")
    assert a.page.is_visible('#updbar')
    with a.page.expect_navigation(): a.page.click('#updbar')
    a.page.wait_for_timeout(600)
    assert a.js('BUILD_ID') == 'testupdate1' and a.js('S.coins') == 321
    caches = a.js('caches.keys()')
    assert 'other-app-cache' in caches and [c for c in caches if c.startswith('lanternwood-')] == ['lanternwood-testupdate1']
