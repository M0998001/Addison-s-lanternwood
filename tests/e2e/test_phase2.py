"""Phase 2 pilot: teaching intro, hints, practice, suggestions, dashboard, game limit, relaxed games, calm mode, accessibility."""
import json, re
from test_app import wait_for

def lesson_with(a, gen):
    a.js("S.prog.math.unlocked = 3; S.seenTeach = ['add10','add20']; save()")
    a.js("startLesson('math',3,{skipTeach:true})"); a.page.wait_for_timeout(100)
    a.js(f"L.qs[0] = {gen}; render()")

def test_teach_intro_first_time_then_skippable_and_replayable(make_app):
    a = make_app().open()
    a.js("S.prog.math.unlocked = 3; save(); go('levels',{subj:'math'})")
    a.page.click('[data-lvl="2"]')
    assert a.screen() == 'teach' and a.js('T.id') == 'add10'
    a.page.click('[data-act=tnext]'); a.page.click('[data-act=count]'); a.page.wait_for_timeout(7000)
    assert a.js("document.querySelectorAll('.lframe .ml.counted').length") == 5 and a.page.inner_text('#tans') == '5'
    a.page.click('[data-act=tskip]')
    assert a.screen() == 'lesson' and a.js('S.seenTeach') == ['add10']
    a.js("go('levels',{subj:'math'})"); a.page.click('[data-lvl="2"]')
    assert a.screen() == 'lesson', 'second time goes straight to the lesson'
    a.js("go('levels',{subj:'math'})"); a.page.click('[data-act=teachpick]'); a.page.click('.modal [data-m="2"]')
    assert a.screen() == 'teach' and a.js('T.id') == 'add10', '"Learn with Pip" replays it'
    a.page.click('[data-act=tback]'); assert a.screen() == 'levels'
    a.js("go('levels',{subj:'math'})"); a.page.click('[data-teach="3"]'); assert a.js('T.id') == 'add20', 'the newest level has its own button'
    a.page.click('[data-act=tback]')
    a.js("S.settings.teach='off'; S.seenTeach=[]; save()"); a.page.click('[data-lvl="3"]')
    assert a.screen() == 'lesson'
    assert a.errors == []

def test_guided_practice_must_be_solved_but_cannot_fail(make_app):
    a = make_app().open()
    a.js("S.prog.math.unlocked = 2; save(); openTeach('math', 2); T.step = 3; render()")
    assert a.page.is_disabled('[data-act=tnext]')
    q = a.js('T.tryQ'); right = q['choices'].index(str(q['ans'])); wrong = [i for i, c in enumerate(q['choices']) if c != str(q['ans'])][0]
    a.page.click(f'[data-tch="{wrong}"]'); a.page.click('[data-act=tcheck]')
    assert 'count together' in a.page.inner_text('#tfb') and a.page.is_disabled('[data-act=tnext]')
    a.page.click(f'[data-tch="{right}"]'); a.page.click('[data-act=tcheck]')
    assert a.js('T.solved') and not a.page.is_disabled('[data-act=tnext]')
    assert a.js('S.coins') == 0 and a.js('S.stats.lessons') == 0, 'teaching never changes rewards'

def test_hint_and_try_one_like_it_are_assisted_and_never_change_the_score(make_app):
    a = make_app().open()
    lesson_with(a, 'addQ(20,{minA:5})')
    skill = a.js('L.qs[0].skill')  # add10 or add20 depending on the random sum
    a.page.click('[data-act=hint]')
    assert a.page.is_visible('#hintbox .lframe') and a.js('L.hinted[0]') is True
    q = a.q(); wrong = [i for i, v in enumerate(q['c']) if v != q['a']][0]
    a.page.click(f'[data-ch="{wrong}"]'); a.page.click('[data-act=check]')
    a.page.click('[data-act=trylike]')
    p = a.js('({a:L.practiceQ.answer,c:L.practiceQ.choices.map(c=>c.value),pr:L.practiceQ.prompt})')
    assert p['pr'] != q['p']
    a.page.click(f'[data-pch="{p["c"].index(p["a"])}"]'); a.page.click('[data-act=pcheck]')
    assert "got it" in a.page.inner_text('#pfb')
    assert a.js('L.marks') == [False], 'practice does not change the real answer'
    a.page.click('[data-act=next]'); assert a.js('L.i') == 1
    for i in range(9): a.answer(True)
    a.page.wait_for_timeout(300)
    assert a.screen() == 'results' and a.js('S.history[0].score') == 9
    assert a.js("S.daily[today()].hinted") == 1 and a.js("S.daily[today()].first") == 9
    assert a.js(f"S.skills['{skill}'].hinted") >= 1
    assert a.errors == []

def test_hint_survives_reload(make_app):
    a = make_app().open(); lesson_with(a, 'addQ(10)')
    a.page.click('[data-act=hint]'); a.page.reload(); a.page.wait_for_timeout(500)
    assert a.screen() == 'lesson' and a.js('L.hinted[0]') is True and a.page.is_visible('#hintbox .lframe')

def test_pip_suggestion_and_todays_focus(make_app):
    a = make_app().open()
    a.js("S.prog.math.unlocked=3; S.seenTeach=['add10','add20']; for (let i=0;i<2;i++) recordSkillOutcomes(S,'math',3,Array(6).fill({skill:'math.add20',ok:false,hinted:false})); save(); go('home')")
    assert 'Adding within 20' in a.page.inner_text('.suggest')
    a.page.click('.suggest [data-start]')
    assert a.screen() == 'lesson' and a.js('L.lvl') == 3 and a.js('L.kind') == 'practice'
    a.js("S.settings.pin='1111'; parentAuth=true; save(); go('parent')")
    a.page.select_option('#asgsubj', 'history'); a.page.select_option('#asglvl', '1'); a.page.click('[data-p=asgset]')
    a.js("go('home')"); assert 'History level 1' in a.page.inner_text('.suggest')
    a.lesson('history', 1, right=5)
    a.js("go('home')"); assert 'History level 1' not in (a.page.inner_text('.suggest') if a.page.is_visible('.suggest') else '')

def test_dashboard_week_skills_report_and_csv(make_app, tmp_path):
    a = make_app().open()
    a.lesson('reading', 1, right=9)
    a.js("S.settings.pin='1111'; parentAuth=true; save(); go('parent')")
    txt = a.page.inner_text('#app')
    for s in ['This week', 'Lessons: 1', 'Right first try: 90%', 'Lanterns lit: 1 / 60', 'Skills & practice', 'Reading 1: Letter Sounds', "Today's focus", 'Daily game limit', "Pip's teaching intros"]:
        assert s in txt, s
    with a.page.expect_download() as dl: a.page.click('[data-p=csv]')
    f = tmp_path / 'r.csv'; dl.value.save_as(f); csv = f.read_text()
    assert 'Learning minutes' in csv and 'reading' in csv
    a.page.click('[data-p=report]'); assert a.screen() == 'report' and 'learning report' in a.page.inner_text('#app')
    # the report is behind the PIN
    a.js("go('home'); go('report')"); assert a.screen() == 'pin'
    assert a.errors == []

def test_separate_game_limit_keeps_tickets_and_lessons_open(make_app):
    a = make_app().open()
    a.js("S.owned.games=['sums']; S.tickets=3; S.settings.gameLimit=10; dayEntry(S).play = 600; save(); go('games')")
    a.page.click('[data-game="sums"]')
    assert a.screen() == 'games' and 'resting until tomorrow' in a.page.inner_text('.modal') and a.js('S.tickets') == 3
    a.page.click('[data-m=ok]'); a.js("go('home')"); assert a.screen() == 'home'
    a.js("startLesson('art',1,{skipTeach:true})"); assert a.screen() == 'lesson'

def test_relaxed_games_have_no_timer_and_no_best_score_bonus(make_app):
    a = make_app().open()
    a.js("S.owned.games=['picnic','sort','paint']; S.tickets=5; S.settings.relaxedGames=true; save(); go('games')")
    for g in ['picnic', 'sort']:
        a.page.click(f'[data-game="{g}"]'); a.page.wait_for_timeout(2500)
        assert a.page.inner_text('#gt') == '∞'
        coins = a.js('S.coins'); a.page.click('[data-act=gdone]')
        assert a.js("document.querySelectorAll('.modal').length") == 1 and a.js('S.coins') == coins and a.js(f"S.bestGame['{g}']") is None
        a.page.click('[data-m=games]')
    a.page.click('[data-game="paint"]'); assert a.page.inner_text('#pt') == '∞'
    assert a.errors == []

def test_calm_mode_and_reduced_motion(make_app):
    a = make_app().open()
    a.js("go('settings')"); a.page.click('[data-s=calm]')
    assert a.js("document.body.classList.contains('calm')")
    assert a.js("getComputedStyle(document.querySelector('.hero .mascot')||document.body).animationName") in ('none', '')
    a.lesson('math', 1, right=10)
    assert a.js("document.querySelectorAll('.confetti').length") == 0
    b = make_app(); b.ctx.close()

def test_accessibility_basics(make_app):
    a = make_app().open()
    meta = a.js("document.querySelector('meta[name=viewport]').content")
    assert 'user-scalable' not in meta and 'maximum-scale' not in meta, 'pinch zoom allowed'
    a.js("startLesson('science',1,{skipTeach:true})"); a.page.wait_for_timeout(200)
    assert a.js("document.activeElement.classList.contains('qtext')"), 'focus moves to the question'
    unlabeled = a.js("[...document.querySelectorAll('button')].filter(b => !(b.innerText.trim() || b.getAttribute('aria-label'))).length")
    assert unlabeled == 0
    # keyboard: 1-4 select, Enter checks, Enter goes on
    q = a.q()
    if q['t'] == 'mc':
        a.page.keyboard.press(str(q['c'].index(q['a']) + 1)); assert a.js('L.sel') == q['c'].index(q['a'])
        a.page.keyboard.press('Enter'); assert a.js('L.marks[0]') is True
        a.page.keyboard.press('Enter'); assert a.js('L.i') == 1
    # speaker toggles: second tap stops
    a.js('speechSynthesis.speak = () => {}; 0')  # a voice that keeps talking until stopped
    a.page.click('.speak'); assert a.js("document.querySelector('.speak').classList.contains('on')")
    a.page.click('.speak', force=True)  # the button pulses while talking
    assert not a.js("document.querySelector('.speak').classList.contains('on')")
    assert a.errors == []


def test_every_level_has_a_pip_intro_with_example_and_tries(make_app):
    a = make_app().open()
    a.js("S.prog.science.unlocked = 4; save(); go('levels',{subj:'science'})")
    a.page.click('[data-lvl="4"]')
    assert a.screen() == 'teach' and a.js('T.id') == 'auto:science:4'
    steps = a.js('teachLesson(T.id).steps.length')
    for _ in range(steps):
        st = a.js('({ex: !!teachLesson(T.id).steps[T.step].example, tr: !!teachLesson(T.id).steps[T.step].tryGen})')
        if st['ex']:
            assert a.page.locator('.choice.right').count() == 1 and a.page.locator('.feedback.good').count() == 1
        if st['tr']:
            assert a.page.is_disabled('[data-act=tnext]'), 'a try must be solved first'
            wrong = a.js('T.genQ.choices.findIndex(c => c.value !== T.genQ.answer)')
            a.page.click(f'[data-tgch="{wrong}"]'); a.page.click('[data-act=tgcheck]')
            assert a.page.locator('.choice.gone').count() == 1 and a.page.is_disabled('[data-act=tnext]')
            right = a.js('T.genQ.choices.findIndex(c => c.value === T.genQ.answer)')
            a.page.click(f'[data-tgch="{right}"]'); a.page.click('[data-act=tgcheck]')
        if a.page.locator('[data-act=tdone]').count(): break
        a.page.click('[data-act=tnext]')
    a.page.click('[data-act=tdone]')
    assert a.screen() == 'lesson' and 'auto:science:4' in a.js('S.seenTeach')
    assert a.js('S.stats.lessons') == 0 and a.js('S.coins') == a.js('freshState().coins')
    assert a.errors == []

def test_generic_hint_and_try_one_like_it_for_non_math(make_app):
    a = make_app().open()
    a.js("startLesson('history',1,{skipTeach:true}); L.qs[0] = Object.assign(fromFact(['Right now is called the…', 'present', ['past', 'future', 'long ago']]), {gi: 0, pool: 0}); render()")
    a.page.click('[data-act=hint]')
    assert a.page.locator('.choice.gone').count() == 1 and a.js('L.hinted[0]') is True
    a.page.reload(); a.page.wait_for_timeout(400)
    if a.screen() != 'lesson': a.js("resumeLesson && resumeLesson()")
    wrong = a.js("L.qs[0].choices.findIndex((c, k) => c.value !== L.qs[0].answer && k !== L.removed[0])")
    a.page.click(f'[data-ch="{wrong}"]'); a.page.click('[data-act=check]')
    assert 'present is now' in a.page.inner_text('#fb').lower()
    a.page.click('[data-act=trylike]')
    assert a.page.locator('#practice [data-pch]').count() >= 2
    assert a.js('L.marks[0]') is False
    a.js("S.settings.hints = false; save(); L.i = 1; L.answered = false; render()")
    assert a.page.locator('[data-act=hint]').count() == 0
