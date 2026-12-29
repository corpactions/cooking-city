"""Practises every lesson by doing what the pointing hand shows, and takes a picture half way.
    python tests/learn5.py [lesson ...]"""
import sys
exec(open(__file__.replace('learn5.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
exec(open(__file__.replace('learn5.py', 'look5.py'), encoding='utf-8').read().split("CASES = {")[0].split("friends.py'), encoding='utf-8').read().split(\"with sync_playwright() as p:\")[0])")[1])
KEYS = 'pancake lemon bin cream berry blue choc banana sprinkle waffle spot cocoa ice muffin smoothie cupcake berrycloud choconana dream rainbow split tower'.split()
NEXT = """() => { const v = __game.view; if (!v || !v.shop.practice) return 'gone'; const s = v.shop;
  const busy = Object.keys(s.pouring)[0];
  if (busy !== undefined) { if (s.cups[+busy].fill >= 0.9) { s.act('stop:cup' + busy); v.handle(s.drain()); } return 'pouring'; }
  const h = v.force ? v.force(s) : s.hint(); if (!h) return 'wait'; v.tap(h); return h; }"""

with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: broken.add(r.url) if r.status >= 400 else None)
    stuck = []
    for key in sys.argv[1:] or KEYS:
        s = dict(S); s.pop(key, None)
        d = dict(save, season=5, curve=2, stars=lv(30), up=dict(spot=3, irons=4, taps=1, cocoa=2, plates=7), stock=full, seen=s, day=40, daysPlayed=39,
                 doom=99, tried=40, newBill=40, helperAsked=40, trophies={'5': 1, '10': 1, '17': 1, '22': 1, '27': 1}, regulars={}, fails={}, box=0)
        page.goto(URL); page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(d)); page.reload()
        page.wait_for_load_state('networkidle')
        page.locator('[data-play]').tap(force=True); page.wait_for_timeout(700)
        page.locator('[data-open]').tap(force=True); page.wait_for_timeout(700)
        if not page.locator('[data-ok]').count():
            stuck.append(f'{key}: no card'); continue
        page.screenshot(path=str(shots / f'v5_card_{key}.png'))
        page.locator('[data-ok]').tap(force=True); page.wait_for_timeout(500)
        trail, done = [], False
        for i in range(120):
            page.evaluate('__game.advance(0.5)'); page.wait_for_timeout(50)
            got = page.evaluate(NEXT)
            trail.append(got)
            if i == 4:
                page.screenshot(path=str(shots / f'v5_try_{key}.png'))
            if got == 'gone':
                done = True; break
        if not done:
            stuck.append(f'{key}: {trail[-12:]}')
            page.screenshot(path=str(shots / f'v5_stuck_{key}.png'))
    print('stuck:', stuck or 'none')
    print('errors:', errors[:6] or 'none')
    print('missing:', sorted(broken) or 'none')
    browser.close()
