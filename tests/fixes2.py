"""Two-player fixes: one shop after a round's chest, and a pause card whose buttons stay on it.  python fixes2.py"""
from base5 import *

with sync_playwright() as p:
    g = Game(p); page = g.page
    bad = []
    def check(ok, what):
        print('ok  ' if ok else 'FAIL', what); ok or bad.append(what)
    page.set_viewport_size({'width': 1180, 'height': 820})
    home = URL.split('/?')[0]
    for rnd_ in (3, 6):
        page.goto(home + '/market/?test'); page.evaluate('localStorage.clear()'); page.reload(); page.wait_for_timeout(1200)
        page.evaluate("n => { const g = window.__nct; g.at(n, 'two'); document.querySelectorAll('.over.card [data-ok]').forEach(b => b.click()); }", rnd_)
        def cards():
            for _ in range(6):                       # the night's event and visitor cards come first
                page.wait_for_timeout(700)
                if not page.locator('.over.card [data-ok]').count(): break
                page.locator('.over.card [data-ok]').first.click()
        cards()
        page.evaluate("() => { const l = window.__nct.state().line; l.plan.length = l.next; l.slots.fill(null); l.closed = true; }")
        page.evaluate('window.__nct.advance(3)'); page.wait_for_timeout(900)
        check(page.locator('.over.chestwrap').count() == 1, f'round {rnd_}: a chest comes')
        for _ in range(6):
            if page.locator('.chestover:not(.open)').count():
                page.locator('.chestover').dispatch_event('pointerdown'); page.wait_for_timeout(450)
        page.wait_for_timeout(5500)
        overs = lambda: page.evaluate("[...document.querySelectorAll('.over')].map(n => n.className)")
        coins = page.evaluate('window.__nct.state().run.coins')
        check(overs() == ['over shop stalls'], f'round {rnd_}: then one shop {overs()}')
        page.evaluate('window.__nct.advance(20)'); page.wait_for_timeout(2500)
        check(overs() == ['over shop stalls'], f'round {rnd_}: still one shop later {overs()}')
        check(page.evaluate('window.__nct.state().run.coins') == coins, f'round {rnd_}: the bonus is paid once')
        for _ in range(6):
            b = page.locator('.over [data-buy]:not([disabled])')
            if b.count(): b.first.click(); page.wait_for_timeout(200)
        check(page.evaluate('window.__nct.state().run.coins') >= 0, f'round {rnd_}: coins never below zero')
        page.locator('.over [data-go]').click(); page.wait_for_timeout(1500)
        check(page.evaluate('window.__nct.state().run.round') == rnd_ + 1, f'round {rnd_}: next round starts')
    page.goto(home + '/wars/?test'); page.wait_for_timeout(1500)
    page.evaluate("() => { const g = window.__wars; g.at(2, 'dill'); g.advance(6); }")
    for _ in range(4):
        if page.locator('.over [data-ok]').count(): page.locator('.over [data-ok]').first.click(); page.wait_for_timeout(500)
    page.wait_for_timeout(2500)
    page.locator('#pausebtn').dispatch_event('pointerdown'); page.wait_for_timeout(900)
    inside = page.evaluate("""() => { const s = document.querySelector('.over .sheet'), a = s.getBoundingClientRect();
        return [...s.querySelectorAll('button')].map(b => { const r = b.getBoundingClientRect(); return r.left >= a.left && r.right <= a.right; }); }""")
    check(len(inside) == 3 and all(inside), f'pause buttons on the card {inside}')
    g.browser.close()
print('failed:', bad or 'none')
report()
