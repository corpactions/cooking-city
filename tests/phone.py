"""The nine reports from a real phone, checked on a phone-shaped screen and an iPad-shaped one."""
from base5 import *
BROKEN = "() => [...document.images].filter(i => i.getClientRects().length && i.complete && !i.naturalWidth).map(i => i.getAttribute('src'))"
CUT = """() => { const k = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('.meet .sheet, .card .sheet, .news, .sheet.top')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.top < k.top - 2 || r.bottom > k.bottom + 2); }).map(e => e.className); }"""
bad = []
import sys
with sync_playwright() as p:
    g = Game(p); page = g.page
    for tag, w, h in (('phone', 430, 932), ('pad', 768, 1024)):
        page.set_viewport_size({'width': w, 'height': h})
        def look(name):
            g.snap(f'{tag}_{name}')
            bad.extend(f'{tag} {name}: missing {x}' for x in page.evaluate(BROKEN))
            bad.extend(f'{tag} {name}: cut off {x}' for x in page.evaluate(CUT))
        # 9: the level road, low and high
        for level in (2, 8, 30):
            g.load(save_at(level)); g.tap('[data-road]', 600); page.locator('.track').click(force=True); page.wait_for_timeout(900); look(f'road{level}')
        # 5: popups over the wardrobe and decorating
        g.load(save_at(5)); g.tap('[data-shop]'); g.tap('[data-tab="rosy"]', 700); g.tap('[data-cat="hat"]'); g.tap('.rar', 900); look('rarity')
        g.load(save_at(5)); g.tap('[data-road]', 600); page.locator('.track').click(force=True); page.wait_for_timeout(900); page.evaluate('() => document.querySelector(".road .stop.rival .node").dispatchEvent(new MouseEvent("click", { bubbles: true }))'); page.wait_for_timeout(900); look('trophy')
        # 4: the morning card with a goal and a regular nearly ready
        reg = page.evaluate('() => [CONFIG.regulars.list[0].id, CONFIG.regulars.gifts[0]]')
        g.load(save_at(5, regulars={reg[0]: reg[1] - 1})); look('morning')
        g.tap('[data-open]', 900); page.evaluate('__game.advance(1.6)'); page.wait_for_timeout(700)
        if page.locator('.meet [data-ok]').count(): g.tap('.meet [data-ok]')
        look('goal_start')
        if page.evaluate('() => !!(__game.view && __game.view.shop.goal)'):
            page.evaluate("() => { const s = __game.view.shop; s.stats.topped = s.stats.happy = s.stats.served = s.stats.quick = s.stats.lemons = s.stats.pancakes = 1; }")
            page.evaluate('__game.advance(5)'); page.wait_for_timeout(600); look('goal_step')
        # 6: every battle
        for level, rival in ((5, 'waffle'), (10, 'berry'), (30, 'boss')):
            g.load(save_at(level, trophies={str(c): 1 for c in (5, 10, 17, 22, 27) if c < level}, tried=0)); look(f'battle_{rival}')
            g.tap('[data-ok]', 900); look(f'battle_{rival}_news')
        # 7, 8: confetti and coins must keep falling, not stop in a row
        g.load(save_at(5)); page.evaluate("() => { const d = document.createElement('div'); document.querySelector('.screen').appendChild(d); UI.party(d, 'confetti', 40); }")
        page.wait_for_timeout(4000)
        left = page.evaluate("() => { const k = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('.party i, .party img')].filter(e => e.getBoundingClientRect().top < k.bottom - 5 && e.getAnimations().every(a => a.playState === 'finished')).length; }")
        if left: bad.append(f'{tag}: {left} confetti stopped on screen')
        # 1: the unicorn as the very last customer closes the day with no taps
        g.load(save_at(8)); g.tap('[data-open]', 900)
        page.evaluate("() => { const s = __game.view.shop; s.slots = [null, null, null, null]; s.next = s.plan.length - 1; s.cfg.unicorn.chance = 1; s.luck = () => 0; s.plan[s.next].at = s.t; s.magicAt = null; }")
        t = 0
        while t < 30 and page.evaluate('() => !!__game.view && !__game.view.shop.closed'):
            page.evaluate('__game.advance(0.5)'); page.wait_for_timeout(20); t += 0.5
            if page.locator('.meet [data-ok]').count(): g.tap('.meet [data-ok]', 200)
        print(tag, 'unicorn last: day closed by itself after', t, 's')
        if t >= 12: bad.append(f'{tag}: unicorn still holds the day open')
        # 2, 3: level up is its own screen
        g.load(save_at(8, stars=LV(9) - 6)); g.tap('[data-open]', 900)
        page.evaluate("() => { const s = __game.view.shop; s.stats.stars = 20; s.goalChest = true; s.next = s.plan.length; s.slots = [null, null, null, null]; }")
        for _ in range(60):
            page.evaluate('__game.advance(0.5)'); page.wait_for_timeout(60)
            if page.locator('[data-yay], [data-next]').count(): break
            if page.locator('.meet [data-ok], [data-ok]').count(): g.tap('[data-ok]', 200)
        if page.locator('[data-ok]').count() and not page.locator('[data-yay], [data-next]').count(): g.tap('[data-ok]', 900)
        page.wait_for_timeout(1200)
        if page.locator('[data-yay]').count():
            look('levelup'); g.tap('[data-yay]', 2500); look('summary')
        else:
            g.snap(f'{tag}_nolevelup'); bad.append(f'{tag}: no level up screen')
    print('problems:', bad or 'none')
    report()
