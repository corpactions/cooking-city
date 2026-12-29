"""Every rival and every Chef trick: one banner at a time, clear of the orders and the kitchen."""
from base5 import *
CHECK = """() => { const boxes = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => e.getBoundingClientRect());
  const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const signs = boxes('.announce, .fx .shout'), out = [];
  if (signs.length > 1) out.push(signs.length + ' signs at once');
  signs.forEach(s => { boxes('.customer:not(.empty) .bubble, .board .slot, .board .cooker, .board .station, .board .food, .board .round').forEach(b => { if (hit(s, b)) out.push('sign covers an order or the kitchen ' + JSON.stringify([[...document.querySelectorAll('.announce, .fx .shout')].map(e => e.className + ' ' + e.textContent), Math.round(s.top), Math.round(s.bottom), Math.round(b.top), Math.round(b.left)])); }); });
  const p = document.querySelector('.announce'); if (p && (p.scrollHeight > p.clientHeight + 2 || p.querySelector('div').scrollHeight > p.clientHeight - 8)) out.push('words do not fit: ' + p.textContent);
  return [...new Set(out)]; }"""
bad = []
with sync_playwright() as p:
    g = Game(p); page = g.page
    def look(name):
        bad.extend(f'{name}: {x}' for x in page.evaluate(CHECK))
    for level, rival in ((5, 'waffle'), (10, 'berry'), (17, 'scoop'), (22, 'muffin'), (27, 'smoothie'), (30, 'boss')):
        g.load(save_at(level, trophies={str(c): 1 for c in (5, 10, 17, 22, 27) if c < level}, tried=0)); g.tap('[data-ok]', 900); g.tap('[data-open]', 900)
        page.evaluate('__game.advance(2)'); page.wait_for_timeout(900); g.snap(f'say_{rival}'); look(rival)
        for line in ('half', 'beaten'):
            page.evaluate('([r, k]) => __game.view.rivalSays(r, TEXT.rivals[r][k])', [rival, line]); page.wait_for_timeout(600); look(f'{rival} {line}')
    for kind in ('ice', 'flour', 'snatch', 'dark', 'rush'):        # a trick on top of the Chef still talking
        page.evaluate('() => __game.view.rivalSays("boss", TEXT.rivals.boss.intro)')
        # the real order of things: the warning, then two seconds later the trick
        page.evaluate('k => { const s = __game.view.shop; if (k === "snatch") s.plates[0] = { base: "pancake", tops: [] }; s.boss.warn = null; s.boss.turn = ["ice", "flour", "snatch", "dark", "ice", "rush"].indexOf(k); s.boss.next = s.t; }', kind)
        page.evaluate('__game.advance(0.1)'); page.wait_for_timeout(600); g.snap(f'warn_{kind}'); look(kind + ' warning')
        print(kind, '| banner:', page.evaluate('() => (document.querySelector(".announce.trick") || {}).textContent'))
        page.evaluate('__game.advance(2.1)'); page.wait_for_timeout(600); g.snap(f'trick_{kind}'); look(kind)
        page.evaluate('() => { const d = __game.view; if (d.shop.hand) d.shop.hand = null; }'); page.wait_for_timeout(3800)
    print('problems:', bad or 'none')
    report()
