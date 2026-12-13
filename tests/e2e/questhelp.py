# Plays a multi-stage adventure (ADV-01) to the end through its visible controls, like a child would.
def play_quest(a, side='left', upto=None):
    for _ in range(80):
        if a.js("M.adv.stage") != 'quest': return
        if a.js("M.adv.q.cleared"): a.page.click('[data-qact="next"]'); continue
        k = a.js("questStage(M.adv.q).kind")
        if upto == k: return
        if k == 'fork': a.page.click(f'[data-qpath="{side}"]')
        elif k == 'find':
            for i in a.js("M.adv.q.s.items.map((it, i) => it.target && !it.done ? i : -1).filter(i => i >= 0)"):
                while a.js(f"!M.adv.q.cleared && !M.adv.q.s.items[{i}].done"): a.page.dispatch_event(f'[data-qtap="{i}"]', 'click')
        elif k == 'raft':
            for _ in range(600):
                if a.js("M.adv.q.cleared"): break
                if a.js("Math.abs(raftX(M.adv.q.s, M.adv.q.s.t || 0) - RAFT_SPOT) < 5"): a.page.click('[data-qact="jump"]')
                a.page.wait_for_timeout(20)
        elif k == 'trail':
            if not a.js("M.adv.q.s.brushed"): a.page.click('[data-qact="brush"]')
            a.page.click(f'[data-qway="{a.js("M.adv.q.s.ways[M.adv.q.s.at]")}"]')
        elif k == 'helper':
            for i in a.js("M.adv.q.s.bushes.map((b, i) => b.apple && !b.shaken ? i : -1).filter(i => i >= 0)"): a.page.click(f'[data-qbush="{i}"]')
        elif k == 'cave':
            for g in a.js("M.adv.q.s.gems.filter(g => !g.done)"):
                b = a.js("(() => { const r = document.getElementById('qdark').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
                a.page.mouse.click(b[0] + b[2] * g['x'] / 100, b[1] + b[3] * g['y'] / 100)
        elif k == 'chest':
            for c in a.js("M.adv.q.clues"): a.page.click(f'[data-qsym="{c}"]')
    raise AssertionError('adventure never finished')
