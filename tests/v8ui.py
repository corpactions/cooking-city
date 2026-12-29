"""Pick your day, party orders, the player's own dish and recipe stars, on a phone and an iPad shape."""
from base5 import *
BROKEN = "() => [...document.images].filter(i => i.getClientRects().length && i.complete && !i.naturalWidth).map(i => i.getAttribute('src'))"
CUT = """() => { const k = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('.meet .sheet, .card .sheet, .news, .sheet.top, .sheet.clip, .dock')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.top < k.top - 2 || r.bottom > k.bottom + 2 || e.scrollHeight > e.clientHeight + 4); }).map(e => e.className); }"""
bad = []
seen = dict(SEEN, pick=True, party=True, dish=True)
with sync_playwright() as p:
    g = Game(p); page = g.page
    for tag, w, h in (('phone', 430, 932), ('pad', 768, 1024)):
        page.set_viewport_size({'width': w, 'height': h})
        def look(name, wait=500):
            g.snap(f'{tag}_{name}', wait)
            bad.extend(f'{tag} {name}: missing {x}' for x in page.evaluate(BROKEN))
            bad.extend(f'{tag} {name}: cut off {x}' for x in page.evaluate(CUT))
        # first-time cards, then the pick screen
        g.load(None)
        days = page.evaluate("""() => { const out = {}; for (const lv of [11, 16]) for (let d = 20; d < 80; d++) { const s = Career.fresh(); s.day = d; s.stars = CONFIG.levels[lv - 1] + 2;
              s.trophies = { 5: 1, 10: 1, 17: 1 }; const t = Career.today(CONFIG, s); if (lv === 11 && t.offer.length && !out.pick) out.pick = d; if (lv === 16 && t.party && !out.party) out.party = d;
              if (lv === 16 && t.offer.length && !out.pick16) out.pick16 = d; } return out; }""")
        up = dict(MAXUP, **{k: 1 for k in THINGS})
        g.load(save_at(11, up=up, day=days['pick'], stars=LV(11))); look('card_pick'); g.tap('[data-ok]'); look('pick')
        which = page.evaluate("() => [...document.querySelectorAll('[data-take]')].map(e => e.dataset.take)")
        g.tap('[data-take]', 1500); look('picked_hub')
        if page.evaluate('() => __game.save.pick.id') != which[0]: bad.append('pick not saved')
        g.tap('[data-open]', 900); look('picked_shop', 1500)
        # dish: the card, inventing it, names with odd characters
        g.load(save_at(16, up=up, day=days['pick16'], stars=LV(16), seen={k: v for k, v in seen.items() if k != 'dish'})); look('card_dish'); g.tap('[data-ok]'); look('dish')
        g.tap('[data-base="waffle"]'); g.tap('[data-top="berry"]'); g.tap('[data-top="choc"]'); g.tap('[data-shuffle]')
        page.locator('input').fill('<b>"Rosy\'s" & Co</b>'); look('dish_named')
        g.tap('[data-stars]'); look('stars_empty'); g.tap('[data-close]')
        if page.locator('input').input_value() != "bRosy's & Co": bad.append(f'{tag}: name lost: {page.locator("input").input_value()}')
        g.tap('[data-keep]', 900)
        dish = page.evaluate('() => __game.save.dish')
        if not dish.get('id'): bad.append(f'{tag}: dish not saved')
        if page.locator('[data-take]').count(): g.tap('[data-take]', 1500)
        look('dish_hub')
        if not page.locator('[data-dish]').count(): bad.append(f'{tag}: no My dish button')
        g.tap('[data-open]', 900)
        page.evaluate("() => { const s = __game.view.shop; s.goalChest = true; s.chests = 9; }")
        asked = False
        for _ in range(200):
            page.evaluate('__game.advance(1)'); page.wait_for_timeout(15)
            if page.locator('.meet [data-ok]').count(): g.tap('.meet [data-ok]', 100)
            if page.locator('.want.dish').count(): asked = True; break
            page.evaluate("() => { const v = __game.view; if (v && !v.shop.closed) { const h = v.shop.hint(); if (h && h.startsWith('customer')) { v.shop.act(h); v.handle(v.shop.drain()); } } }")
        if asked: look('dish_order')
        else: bad.append(f'{tag}: nobody asked for the dish')
        if page.evaluate("() => !!document.querySelector('.say b')"): bad.append(f'{tag}: the name was read as markup')
        # party day, served to the end by the helper
        g.load(save_at(16, up=up, day=days['party'], stars=LV(16), seen=seen)); look('party_hub')
        g.tap('[data-open]', 900); page.evaluate("() => { const s = __game.view.shop; s.goalChest = true; s.chests = 9; }")
        shot = False; chest = False
        for _ in range(2500):
            st = page.evaluate("() => ({ closed: !__game.view || __game.view.shop.closed, want: __game.view && !__game.view.frozen && __game.view.shop.hint() })")
            if st['closed']: break
            if st['want']: page.evaluate('id => { const v = __game.view; v.shop.act(id); v.handle(v.shop.drain()); }', st['want'])
            page.evaluate('__game.advance(0.3)'); page.wait_for_timeout(5)
            if page.locator('.meet [data-ok]').count(): g.tap('.meet [data-ok]', 100)
            if not shot and page.locator('.customer.host .want').count(): page.wait_for_timeout(700); look('party_order'); shot = True
            if page.locator('.chestover').count():
                chest = True
                for _ in range(8):
                    if page.locator('.chestover.open').count() or not page.locator('.chestover').count(): break
                    page.locator('.chestover').click(force=True); page.wait_for_timeout(350)
                page.wait_for_timeout(2600)
                if page.locator('.chestover').count(): page.locator('.chestover').click(force=True); page.wait_for_timeout(300)
        won = page.evaluate('() => __game.view ? __game.view.shop.stats.parties : null')
        print(tag, 'party order seen', shot, '| chest', chest, '| parties won', won)
        if not shot or not chest: bad.append(f'{tag}: party did not play through')
        # closing with new recipe stars
        page.evaluate("() => { const s = __game.view.shop; s.made = { 'pancake+cream': 40, 'waffle': 12, 'lemon': 11 }; s.next = s.plan.length; s.slots = [null, null, null, null]; }")
        for _ in range(80):
            page.evaluate('__game.advance(0.5)'); page.wait_for_timeout(50)
            if page.locator('[data-next], [data-yay]').count(): break
            if page.locator('.chestover').count(): page.locator('.chestover').click(force=True); page.wait_for_timeout(400)
            if page.locator('[data-ok]').count(): g.tap('[data-ok]', 200)
        if page.locator('[data-yay]').count(): g.tap('[data-yay]')
        look('closing', 3500)
        g.load(save_at(16, made={'pancake': 90, 'waffle+cream': 31, 'lemon': 12, 'cocoa': 3, 'pancake+berry+choc': 8}, seen=seen, dish=dict(id='pancake+berry', name='Berry Best'))); g.tap('[data-dish]'); g.tap('[data-stars]'); look('stars')
    print('problems:', bad or 'none')
    report()
