# Plays the current kitchen dish to the done screen through its visible controls (COOK-01).
def cook_through(a, upto=None):
    for _ in range(60):
        if a.js("M.act.stage") != 'steps': return
        k = a.js("cafeStep(M.act.d).k")
        if upto == k: return
        if a.js("M.act.ready"): a.page.click('[data-kact=next]'); continue
        if k == 'gather':
            for id, n in a.js("Object.entries(cafeOrder(M.act.d).items).map(([id, n]) => [id, n - (M.act.d.got[id] || 0)])"):
                for _ in range(n): a.page.click(f'[data-kid="{id}"]')
        elif k == 'pour':
            while a.js("M.act.pour < cafeStep(M.act.d).fill - 1e-9"): a.page.click('[data-kact=drop]')
            a.page.click('[data-kact=check]')
        elif k in ('warm', 'bake'):
            a.page.click('[data-kact=heat]')
            for _ in range(60):
                if a.js("M.act.ready"): break
                a.page.wait_for_timeout(50)
        elif k == 'decorate':
            a.page.click('.cspot:not(.on)')
        else: a.page.click('.cwork [data-kact=tap]')
    raise AssertionError('cooking never finished')
