"""Holds the bugs the bot players turned up.   python fixes.py"""
from base5 import *

with sync_playwright() as p:
    g = Game(p); page = g.page
    bad = []
    def check(ok, what):
        print('ok  ' if ok else 'FAIL', what); ok or bad.append(what)
    g.load(save_at(20, seen=dict(SEEN, helper=True, rent=True, taxes=True, jar=True, chart=True, sheet=True), books=[dict(day=1, kept=5)] * 4, since=dict(rent=1, taxes=1, jar=1), stock=FULL))
    for _ in range(12):                      # any morning news in the way
        if page.locator('[data-book]').count(): break
        for sel in ('[data-take]', '[data-keep]', '[data-later]', '[data-no]', '[data-ok]', '[data-takeit]', '[data-gift]', '[data-thanks]', '[data-done]', '[data-close]'):
            if page.locator(sel).count(): g.tap(sel, 700); break
    g.tap('[data-book]', 900)
    seen = set()
    for _ in range(70):
        head = page.locator('.screen.book h1').inner_text()
        if head in seen: break
        seen.add(head)
        info = page.evaluate("""() => { const t = document.querySelector('.screen.book .tip'), pr = t.querySelector('p'), a = t.getBoundingClientRect(), b = pr.getBoundingClientRect();
            return { spill: b.top < a.top - 1 || b.bottom > a.bottom + 1, text: pr.innerText, sub: document.querySelector('.screen.book h2').innerText,
              cook: !!document.querySelector('.screen.book [data-try]') }; }""")
        check(not info['spill'], f'{head}: words fit the box ({info["text"]!r})')
        check(info['cook'] or info['sub'] != 'How to cook', f'{head}: subtitle {info["sub"]!r}')
        if head == 'Mr. Dill': check('Mr.\n' not in info['text'], 'Mr. Dill stays on one line')
        g.tap('[data-next]', 120)
    check('Mr. Dill' in seen and 'Rent' in seen, f'saw {len(seen)} pages')
    g.tap('[data-close]', 700)
    g.tap('[data-road]', 500)
    check(not page.locator('.road .togo').is_visible(), 'no empty box on the road while walking')
    page.wait_for_timeout(6000)
    check(page.locator('.road .togo').is_visible(), 'stars to go shows once Rosy arrives')
    g.tap('[data-onward]', 900)
    page.evaluate("""() => { const s = document.createElement('div'); s.className = 'announce boss'; document.getElementById('stage').prepend(s); s.textContent = 'x'; }""")
    check(page.evaluate("getComputedStyle(document.querySelector('.announce')).visibility") == 'hidden', 'a banner does not show over a menu')
    check('wins a chest' not in page.evaluate('JSON.stringify(TEXT.picks)'), 'chest day grammar')
    g.browser.close()
print('failed:', bad or 'none')
report()

# the player's dish can be saved on a day away, when today's kitchen is a truck or a stall
with sync_playwright() as p:
    g = Game(p); page = g.page
    bad2 = []
    for name, more in (('truck', {}), ('beach', dict(tripAt=dict(truck=30, night=30))), ('night', dict(tripAt=dict(truck=30, beach=30)))):
        d = save_at(24, day=41, trophies={str(n): 1 for n in range(1, 31)}, seen={k: v for k, v in SEEN.items() if k != 'dish'}, **more)
        g.load(d)
        for _ in range(10):
            if page.locator('.screen.dishes').count(): break
            for sel in ('[data-take]', '[data-ok]', '[data-takeit]', '[data-gift]', '[data-thanks]'):
                if page.locator(sel).count(): g.tap(sel, 800); break
            else: g.tap('[data-dish]', 800) if page.locator('[data-dish]').count() else page.wait_for_timeout(700)
        if not page.locator('.screen.dishes').count(): print('AT', page.evaluate("document.querySelector('.screen')?.className + ' | ' + document.querySelector('.screen')?.innerText.slice(0,120)"))
        g.tap('[data-keep]', 900)
        ok = not page.locator('.screen.dishes').count() and page.evaluate('__game.save.dish.id')
        print('ok  ' if ok else 'FAIL', f'{name} day: the dish is saved ({ok})'); ok or bad2.append(name)
    g.browser.close()
print('failed:', bad2 or 'none')

# "Try it" from the help book in the middle of a day away leaves the stall as it was
errors.clear(); broken.clear()
with sync_playwright() as p:
    g = Game(p); page = g.page
    bad3 = []
    for name, more in (('beach', dict(truck=30, night=30)), ('night', dict(truck=30, beach=30))):
        g.load(save_at(24, day=41, tripAt=more, trophies={str(n): 1 for n in range(1, 31)}, seen=dict(SEEN, truck=True, beach1=True, beach2=True, beach3=True, night1=True, night2=True, night3=True)))
        for _ in range(12):
            if not page.locator('.screen').count(): break
            for sel in ('[data-take]', '[data-keep]', '[data-ok]', '[data-takeit]', '[data-gift]', '[data-thanks]', '[data-open]', '[data-anyway]', '[data-nohire]', '[data-no]', '[data-later]'):
                if page.locator(sel).count(): g.tap(sel, 900); break
            else: page.wait_for_timeout(700)
        page.wait_for_timeout(2500)
        before = page.evaluate('Object.keys(__game.view.targets).length')
        page.locator('[data-id="help"]').dispatch_event('pointerdown', {'pointerId': 1}); page.wait_for_timeout(900)
        g.tap('[data-try]', 1500)
        for _ in range(120):
            if not page.evaluate('__game.view && __game.view.shop.practice'): break
            page.evaluate("""() => { const v = __game.view, s = v.shop; const w = v.force ? v.force(s) : s.hint();
                if (w) { if (w.startsWith('jug_')) { s.act(w); s.cups.forEach(c => c && (c.fill = .9)); s.act('stop:cup0'); } else s.act(w.replace('stop:', '')); v.handle(s.drain()); } __game.advance(1.2); }""")
            page.wait_for_timeout(100)
        page.wait_for_timeout(3500)
        page.evaluate('__game.advance(25)'); page.wait_for_timeout(1500)
        trip = page.evaluate('__game.view && !__game.view.shop.practice && __game.view.shop.trip')
        ok = trip == name and not errors and not broken and page.evaluate('[...document.images].every(i => !i.offsetParent || !i.complete || i.naturalWidth)')
        print('ok  ' if ok else 'FAIL', f'{name}: back from Try it with its pictures (trip={trip}, targets={before}, errors={errors[:2]}, missing={sorted(broken)[:3]})'); ok or bad3.append(name)
        page.screenshot(path=str(shots / f'fix_try_{name}.png'))
    g.browser.close()
print('failed:', bad3 or 'none')

# every friend's sticker back shows its picture
errors.clear(); broken.clear()
with sync_playwright() as p:
    g = Game(p); page = g.page
    g.load(save_at(30, trophies={str(n): 1 for n in range(1, 31)}))
    ids = page.evaluate('VISITORS.all')
    g.load(save_at(30, met={i: 1 for i in ids}, trophies={str(n): 1 for n in range(1, 31)}))
    for _ in range(10):
        if page.locator('[data-stickers], [data-book]').count(): break
        for sel in ('[data-take]', '[data-keep]', '[data-ok]', '[data-thanks]'):
            if page.locator(sel).count(): g.tap(sel, 900); break
        else: page.wait_for_timeout(700)
    g.tap('[data-stickers]' if page.locator('[data-stickers]').count() else '[data-book]', 1200)
    bad4, seen_n = [], 0
    for i in ids:
        card = page.locator(f'[data-friend="{i}"]')
        if not card.count(): continue
        card.first.dispatch_event('click'); page.wait_for_timeout(350); seen_n += 1
        dead = page.evaluate("[...document.querySelectorAll('.stickerback img')].filter(x => !x.complete || !x.naturalWidth).map(x => x.getAttribute('src'))")
        if dead: bad4.append((i, dead))
        if i == 'pirate': page.screenshot(path=str(shots / 'fix_captain.png'))
        page.locator('[data-turnback]').dispatch_event('click'); page.wait_for_timeout(100)
    ok = seen_n == len(ids) and not bad4 and not broken
    print('ok  ' if ok else 'FAIL', f'{seen_n} sticker backs have their pictures {bad4[:4]} {sorted(broken)[:4]}'); ok or bad4.append('cards')
    g.browser.close()
print('failed:', bad4 or 'none')
