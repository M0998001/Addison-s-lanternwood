# Plays a multi-stage adventure (ADV-01) to the end through its visible controls, like a child would.
def play_quest(a, side='left', upto=None, steps=400):
    for _ in range(steps):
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
        elif k == 'pattern':
            a.page.click(f'[data-qpick="{a.js("M.adv.q.s.rows[M.adv.q.s.at].answer")}"]')
        elif k == 'beam':
            key = a.js("Object.entries(BEAM_ROOMS[M.adv.q.s.room].fix).find(([k, v]) => M.adv.q.s.m[k] !== v)[0]")
            a.page.click(f'[data-qmirror="{key}"]')
        elif k == 'echo':
            while a.js("M.adv.q.echoing"): a.page.wait_for_timeout(100)
            for i in a.js("M.adv.q.s.seq.slice(0, M.adv.q.s.len)"): a.page.click(f'[data-qecho="{i}"]')
            a.page.wait_for_timeout(50)
        elif k == 'sort':
            a.page.click(f'[data-qsort="{a.js("M.adv.q.s.sizes.indexOf(M.adv.q.s.next)")}"]')
        elif k == 'door':
            a.page.click(f'[data-qdoor="{a.js("(r => r.counts.indexOf(r.want))(M.adv.q.s.rounds[M.adv.q.s.at])")}"]')
        elif k == 'stones':
            a.page.click(f'[data-qstone="{a.js("M.adv.q.s.rows[M.adv.q.s.at].indexOf(RAINBOW_COLS[M.adv.q.s.at][0])")}"]')
        elif k == 'bridge':
            a.page.click(f'[data-qplank="{a.js("M.adv.q.s.planks.findIndex(p => !p.used && p.n === M.adv.q.s.gaps[M.adv.q.s.at])")}"]')
        elif k == 'mix':
            for c in a.js("PAINT_MIX[M.adv.q.s.wants[M.adv.q.s.at]]"): a.page.click(f'[data-qpaint="{c}"]')
        elif k == 'colorhunt':
            a.page.dispatch_event(f'[data-qhunt="{a.js("M.adv.q.s.things.findIndex(t => t.c === M.adv.q.s.asks[M.adv.q.s.at])")}"]', 'click')
        elif k == 'mist':
            if a.js("M.adv.q.s.cleared < 2"): a.page.click('[data-qfog]')
            else: a.page.click(f'[data-qguess="{a.js("M.adv.q.s.opts.indexOf(M.adv.q.s.pic)")}"]')
        elif k == 'flutter':
            for _ in range(400):
                if a.js("M.adv.q.cleared"): break
                i = a.js("M.adv.q.s.bf.findIndex(b => !b.done && flutterPos(b, M.adv.q.s.t || 0).resting)")
                if i >= 0: a.page.dispatch_event(f'[data-qbf="{i}"]', 'click')
                a.page.wait_for_timeout(40)
        elif k == 'match':
            pair = a.js("(() => { const c = M.adv.q.s.cards; for (let i = 0; i < c.length; i++) if (!c[i].done) for (let j = i + 1; j < c.length; j++) if (!c[j].done && c[j].e === c[i].e) return [i, j]; })()")
            a.page.click(f'[data-qcard="{pair[0]}"]'); a.page.click(f'[data-qcard="{pair[1]}"]')
        elif k == 'flowerbed':
            for f in a.js("M.adv.q.s.want[M.adv.q.s.round]"): a.page.click(f'[data-qflower="{f}"]')
        elif k == 'shadow':
            kk = a.js("M.adv.q.s.kinds.find(k => !M.adv.q.s.done.includes(k))"); a.page.click(f'[data-qshb="{kk}"]'); a.page.click(f'[data-qshs="{kk}"]')
        elif k == 'album':
            i = a.js("M.adv.q.s.loose.findIndex(b => !b.done)"); a.page.click(f'[data-qloose="{i}"]'); a.page.click(f'[data-qpage="{a.js(f"M.adv.q.s.loose[{i}].k")}"]')
        elif k == 'fishing':
            if not a.js("M.adv.q.s.cast"): a.page.click(f'[data-qdepth="{a.js("M.adv.q.s.got % 3")}"]')
            for _ in range(800):
                if a.js("fishNibble(M.adv.q.s, M.adv.q.s.t || 0)"): a.page.click('[data-qact="reel"]'); break
                a.page.wait_for_timeout(20)
        elif k == 'lily':
            a.page.click(f'[data-qlily="{a.js("M.adv.q.s.pads.findIndex(p => p.n === M.adv.q.s.at + 1)")}"]')
        elif k == 'reflect':
            a.page.click(f'[data-qrefl="{a.js("(r => r.opts.findIndex(o => o.join() === r.right.join()))(M.adv.q.s.rounds[M.adv.q.s.at])")}"]')
        elif k == 'boat':
            for _ in range(2000):
                if a.js("M.adv.q.cleared"): break
                lane = a.js("(s => { const n = s.rocks.filter(r => !r.done).sort((x, y) => x.at - y.at)[0]; return n && n.lane === s.lane ? (s.lane + 1) % 3 : -1; })(M.adv.q.s)")
                if lane >= 0: a.page.click(f'[data-qlane="{lane}"]')
                a.page.wait_for_timeout(40)
        elif k == 'discover':
            a.page.click(f'[data-qfind="{a.js("M.adv.q.s.things.findIndex(t => !t.seen)")}"]')
        elif k == 'chest':
            for c in a.js("M.adv.q.clues"): a.page.click(f'[data-qsym="{c}"]')
    if steps < 400: return
    raise AssertionError('adventure never finished: ' + str(a.js("JSON.stringify({k: questStage(M.adv.q).kind, i: M.adv.q.i, c: M.adv.q.cleared, s: M.adv.q.s, msg: M.adv.q.msg})"))[:600])
