"""Presents (pick one of three), Rosy wearing them, the shop ones in the room, and the new pour."""
from base5 import *
BROKEN = "() => [...document.images].filter(i => i.getClientRects().length && i.complete && !i.naturalWidth).map(i => i.getAttribute('src'))"
CUT = """() => { const k = document.getElementById('stage').getBoundingClientRect(); return [...document.querySelectorAll('.card .sheet, .sheet.top')]
  .filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.top < k.top - 2 || r.bottom > k.bottom + 2 || e.scrollHeight > e.clientHeight + 4); }).map(e => e.className); }"""
bad = []
ALL = ['hat.cupcake', 'glasses.firework', 'back.partycape', 'apron.cook', 'bed.bed_pancake', 'bed.bed_teacup', 'toy.waffle', 'toy.penguin', 'shop.lanterns', 'shop.whisk', 'shop.frame', 'shop.cake']
seen = dict(SEEN, pick=True, party=True, dish=True, gift=True, pet=True, rarity=True, secret=True)
with sync_playwright() as p:
    g = Game(p); page = g.page
    def look(name, wait=600):
        g.snap(name, wait)
        bad.extend(f'{name}: missing {x}' for x in page.evaluate(BROKEN))
        bad.extend(f'{name}: cut off {x}' for x in page.evaluate(CUT))
    g.load(save_at(16, owed=1, seen={k: v for k, v in seen.items() if k != 'gift'})); look('gift_card'); g.tap('[data-ok]')
    # every present, one after another, through the real screen
    g.load(save_at(16, owed=12, seen=seen, dish=dict(id='pancake+berry+choc', name='Berry Best')))
    got = []
    for n in range(12):
        if not page.locator('[data-gift]').count(): bad.append(f'no offer at {n}'); break
        ids = page.evaluate("() => [...document.querySelectorAll('[data-gift]')].map(e => e.dataset.gift)")
        if set(ids) & set(got): bad.append(f'offered something owned: {ids}')
        kinds = {('wear' if i in ALL[:4] else 'corner' if i in ALL[4:8] else 'shop') for i in ids}
        left = {('wear' if i in ALL[:4] else 'corner' if i in ALL[4:8] else 'shop') for i in ALL if i not in got}
        if len(kinds) != min(len(left), len(ids)): bad.append(f'kinds repeat: {ids}')
        if n in (0, 4, 11): look(f'gift_offer{n}')
        g.tap('[data-takeit]', 200)
        if page.evaluate('() => __game.save.owed') != 12 - n: bad.append('took a present without choosing')
        if n == 0:
            page.reload(); page.wait_for_load_state('networkidle'); g.tap('[data-play]', 900)
            if page.evaluate("() => [...document.querySelectorAll('[data-gift]')].map(e => e.dataset.gift)") != ids: bad.append('offer changed on reload')
        pick = ids[n % len(ids)]
        g.tap(f'[data-gift="{pick}"]', 300)
        if n == 0: look('gift_chosen', 300)
        g.tap('[data-takeit]', 900)
        got.append(pick)
        if page.locator('[data-use]').count():
            if n < 6: look(f'gift_use{n}', 700)
            g.tap('[data-use]' if n % 2 == 0 else '[data-later]', 700)
        else:
            page.wait_for_timeout(1600)
    s = page.evaluate('__game.save')
    print('taken', len(got), 'unique', len(set(got)), 'owed', s['owed'], 'shelf', sorted(s['shelf']))
    if len(set(got)) != 12: bad.append('not all twelve: ' + str(got))
    look('gift_room')
    if not page.locator('[data-open]').count(): bad.append('not back at the hub')
    # Rosy's tabs, and each wearable actually on her
    g.tap('[data-shop]' if page.locator('[data-shop]').count() else '[data-open]', 900)
    g.tap('[data-tab="rosy"]', 700)
    for cat, thing in (('apron', 'cook'), ('hat', 'cupcake'), ('glasses', 'firework'), ('back', 'partycape'), ('bed', 'bed_teacup'), ('toy', 'penguin')):
        g.tap(f'[data-cat="{cat}"]', 400); page.locator(f'[data-thing="{thing}"]').scroll_into_view_if_needed(); g.tap(f'[data-thing="{thing}"]', 500)
        look(f'gift_tab_{cat}')
    g.load(save_at(16, seen=seen)); g.tap('[data-shop]', 700); g.tap('[data-tab="rosy"]', 500); g.tap('[data-cat="apron"]', 400); g.tap('[data-thing="cook"]', 500); look('gift_locked')
    wear = dict(hat='cupcake', glasses='firework', back='partycape', apron='cook', bed='bed_pancake')
    own = {i: True for i in ALL if not i.startswith('shop')}
    own.update({'toy.' + t: True for t in 'ball bone duck carrot rope teddy'.split()})
    g.load(save_at(16, pet=dict(own=own, wear=wear), shelf=dict(lanterns=True, whisk=True, frame=True, cake=True), seen=seen)); look('gift_everything')
    g.tap('[data-open]', 900); look('gift_day', 1200)
    # a party finished and a third recipe star really give presents
    r = page.evaluate("""() => { const s = Career.fresh(); s.stars = CONFIG.levels[15] + 2; s.day = 33; s.dish = { id: 'pancake+cream', name: 'x' };
      const sh = Career.shop(CONFIG, s); sh.stats.parties = 1; sh.made = { 'pancake+cream': 80, 'waffle': 80 }; const out = Career.close(CONFIG, s, sh); return [out.gifts, s.owed]; }""")
    if r != [4, 4]: bad.append(f'presents from a day: {r}')     # party 1, every second third-star 1, dish 20 and 60
    # the pour, partly and nearly full, for each drink
    for kind in ('lemon', 'cocoa', 'milk'):
        g.load(save_at(25, seen=seen, doom=99)); g.tap('[data-open]', 900)
        for when, secs in (('early', 0.35), ('late', 1.5)):
            page.evaluate("""([kind, secs]) => { const v = __game.view, s = v.shop; while (document.querySelector('.meet [data-ok]')) document.querySelector('.meet [data-ok]').click();
              s.cups.forEach((c, i) => { s.cups[i] = null; }); s.pouring = {}; [0, 1].forEach(i => { if (i < s.cups.length) { s.act('jug_' + kind); if (!s.pouring[i]) s.act('cup' + i); } });
              __game.advance(secs); v.handle(s.drain()); }""", [kind, secs])
            page.wait_for_timeout(350)
            state = page.evaluate("() => ({ pouring: Object.keys(__game.view.shop.pouring).length, rigs: document.querySelectorAll('.station.cup.pouring').length })")
            print(kind, when, state)
            if not state['rigs']: bad.append(f'no pour showing: {kind} {when}')
            g.snap(f'pour_{kind}_{when}')
            bad.extend(f'pour {kind}: missing {x}' for x in page.evaluate(BROKEN))
    print('problems:', bad or 'none')
    report()
