"""Screenshots of the Version 5 shop at a few levels, the between-days screen, and any script error or missing picture.
    python tests/look5.py [case ...]"""
import sys
exec(open(__file__.replace('look5.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
lv = lambda n: [0, 14, 35, 60, 90, 130, 170, 210, 255, 300, 355, 410, 470, 535, 595, 655, 715, 790, 875, 965, 1050, 1140, 1220, 1315, 1415, 1520, 1630, 1725, 1830, 1935][n - 1] + 5
S = {k: True for k in list(seen) + 'ice muffin smoothie rare out regular stand fair book hints berrycloud choconana dream rainbow split tower cupcake helper chart flyers'.split()}
full = dict(batter=90, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40, lemon=60, cocoa=60)
things = 'fridge sofa seat music warm tipjar balloons register clover jukebox aquarium piggy cookbook goldbell eggtimer mixer juicer popper trophy'.split()
CASES = {
    'start': None,
    'mid': dict(level=12, up=dict(spot=1, irons=1, plates=1, cocoa=1, tipjar=1, register=1, music=1, fridge=1)),
    'max': dict(level=30, up=dict(spot=3, irons=4, taps=1, cocoa=2, plates=7, fast=1, iron=1, **{t: 1 for t in things})),
}

with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    page.on('response', lambda r: broken.add(r.url) if r.status >= 400 else None)

    def tap(sel, wait=600):
        page.locator(sel).first.tap(force=True); page.wait_for_timeout(wait)

    def snap(n):
        page.wait_for_timeout(1400); page.screenshot(path=str(shots / f'v5_{n}.png'))

    for name in sys.argv[1:] or CASES:
        case = CASES[name]
        page.goto(URL)
        page.evaluate('() => localStorage.clear()')
        if case:
            d = dict(save, season=5, curve=2, stars=lv(case['level']), up=case['up'], stock=full, seen=S, day=40, daysPlayed=39, doom=99, tried=40,
                     trophies={'5': 1, '10': 1, '17': 1, '22': 1, '27': 1}, regulars={}, fails={}, box=0)
            page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(d))
        page.reload(); page.wait_for_load_state('networkidle'); tap('[data-play]', 1200)
        if not case:
            snap('start_naming'); tap('[data-go]', 900)
        snap(f'{name}_hub')
        if page.locator('[data-ok]').count():
            tap('[data-ok]', 900); snap(f'{name}_after_card')
        if page.locator('[data-open]').count():
            tap('[data-open]', 1200)
        snap(f'{name}_open')
        if case:
            for i in range(40):
                page.evaluate('__game.advance(0.5)')
            snap(f'{name}_busy')
            for i in range(30):
                page.evaluate(STEP); page.evaluate('__game.advance(0.4)'); page.wait_for_timeout(60)
            snap(f'{name}_cooking')
    print('errors:', errors[:8] or 'none')
    print('missing:', sorted(broken) or 'none')
    browser.close()
