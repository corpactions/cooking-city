"""Secret chest titles, tap-to-close, and the morning card clear of the top bar and the shelf."""
from base5 import *
bad = []
R = "s => { const k = document.getElementById('stage').getBoundingClientRect(), z = k.width / 768; return [...document.querySelectorAll(s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => { const r = e.getBoundingClientRect(); return [(r.top - k.top) / z, (r.bottom - k.top) / z]; }); }"
with sync_playwright() as p:
    g = Game(p); page = g.page
    for tag, w, h in (('phone', 430, 932), ('pad', 768, 1024)):
        page.set_viewport_size({'width': w, 'height': h})
        g.load(None)
        reg = page.evaluate('() => [CONFIG.regulars.list[0].id, CONFIG.regulars.gifts[0]]')
        for name, d in (('goal', save_at(8, up=dict(MAXUP, **{k: 1 for k in THINGS}), regulars={reg[0]: reg[1] - 1})), ('boss', save_at(30, up=dict(MAXUP, **{k: 1 for k in THINGS}))),
                        ('plain', save_at(5, day=1, daysPlayed=0))):
            g.load(d); g.snap(f'{tag}_top_{name}', 500)
            bar = max(b for _, b in page.evaluate(R, '.hubpills > *')); news = page.evaluate(R, '.news')[0]; shelf = min(t for t, _ in page.evaluate(R, '.hubroom .onshelf') or [[999, 999]])
            print(tag, name, 'bar ends', round(bar), '| card', [round(x) for x in news], '| shelf things start', round(shelf))
            if news[0] < bar + 2: bad.append(f'{tag} {name}: card under the top bar')
            if news[1] > shelf + 6: bad.append(f'{tag} {name}: card over the shelf')
        # a secret chest in the shop: title and item apart, a tap closes it once the coins are home
        g.load(save_at(8)); g.tap('[data-open]', 900)
        page.evaluate("() => __game.view.chest({ tier: 'secret', coins: 85, stars: 0, item: 'glasses.diamond', src: 'trophy' })")
        for _ in range(12):
            if page.locator('.chestover.open').count(): break
            page.locator('.chestover').click(force=True); page.wait_for_timeout(350)
        page.wait_for_timeout(500); page.locator('.chestover').click(force=True); page.wait_for_timeout(200)
        if not page.locator('.chestover').count(): bad.append(f'{tag}: closed before the coins landed')
        page.wait_for_timeout(2900); g.snap(f'{tag}_secret')
        top = page.evaluate(R, '.chestover h2, .chestover .why')
        if top: bad.append(f'{tag}: title still behind the secret item')
        if not page.locator('.tapclose').count(): bad.append(f'{tag}: no tap to close hint')
        page.locator('.chestover').click(force=True); page.wait_for_timeout(300)
        if page.locator('.chestover').count(): bad.append(f'{tag}: a tap did not close it')
        if page.evaluate('() => __game.view.frozen'): bad.append(f'{tag}: shop still paused')
    print('problems:', bad or 'none')
    report()
