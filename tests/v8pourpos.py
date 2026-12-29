"""The pour at every glass position, from one glass to all of them."""
from base5 import *
with sync_playwright() as p:
    g = Game(p); page = g.page
    crops = []
    for tag, level, up in (('one', 3, {}), ('all', 25, None)):
        g.load(save_at(level, up=up, doom=99, seen=dict(SEEN, pick=True, party=True, dish=True, gift=True))); g.tap('[data-open]', 900)
        for _ in range(3):
            if page.locator('.meet [data-ok]').count(): g.tap('.meet [data-ok]', 300)
        n = page.evaluate('() => __game.view.shop.cups.length')
        for i in range(n):
            page.evaluate("""i => { const v = __game.view, s = v.shop; document.querySelectorAll('.meet [data-ok]').forEach(b => b.click());
                s.cups.forEach((c, j) => { s.cups[j] = j === i ? null : { kind: 'lemon', fill: 1, tops: [] }; }); s.pouring = {}; s.act('jug_lemon'); if (!s.pouring[i]) s.act('cup' + i);
                __game.advance(0.8); v.handle(s.drain()); }""", i)
            page.wait_for_timeout(300)
            on = page.evaluate("() => [...document.querySelectorAll('.station.cup')].map((e, j) => e.classList.contains('pouring') ? j : -1).filter(j => j >= 0)")
            print(tag, 'glass', i, 'pouring', on)
            g.snap(f'pos_{tag}_{i}')
    report()
