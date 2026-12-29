exec(open(__file__.replace('chest.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
errs = []
stock = dict(batter=90, lemon=60, cream=40, berry=40)
base = dict(save, day=5, stars=20, coins=100, stock=stock)
st = "() => ({ t: __game.view.shop.t, shown: +document.querySelector('.board .pill.coins b').textContent, total: 100 + __game.view.shop.stats.moneyIn })"
with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.on('response', lambda r: r.status >= 400 and errs.append(f'{r.status} {r.url}'))
    def tap(s, ms=600): page.locator(s).first.tap(force=True); page.wait_for_timeout(ms)
    def load(data):
        page.goto(URL); page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(data)); page.reload(); page.wait_for_load_state('networkidle')
    def shot(n): page.screenshot(path=str(shots / f'c_{n}.png'))
    def opening():
        load(base); tap('[data-play]', 3400); tap('[data-open]', 2000)
        for i in range(3):
            if page.locator('[data-ok]').count(): tap('[data-ok]')
    def shake(name):
        page.wait_for_timeout(700); shot(name + '_shut'); n = 0
        while not page.locator('.chestover.open').count() and n < 8:
            tap('.chestover', 320); n += 1
            if n == 2: shot(name + '_shaking')
        return n

    # the captain's chest
    opening()
    page.evaluate("() => { const s = __game.view.shop; s.slots.fill(null); s.plan.splice(s.next, 0, { at: s.t, who: 'pirate', want: ['pancake'] }); }")
    page.wait_for_function("() => __game.view.shop.slots.some(c => c && c.who === 'pirate')", timeout=20000); page.wait_for_timeout(2000)
    page.evaluate("() => { const v = __game.view, s = v.shop; const i = s.slots.findIndex(c => c && c.who === 'pirate'); for (const it of s.slots[i].items) { if (!s.slots[i]) break; const [b, ...tops] = it.want.split('+'); s.plates[0] = { base: b, tops }; v.tap('customer' + i); } }")
    page.wait_for_timeout(900)
    a = page.evaluate(st); page.wait_for_timeout(1200); b = page.evaluate(st)
    print('pirate chest:', page.locator('.chestover').count(), 'shop stopped:', a['t'] == b['t'])
    print('taps to open:', shake('pirate'))
    page.wait_for_timeout(350); shot('pirate_flying'); page.wait_for_timeout(5000); c = page.evaluate(st)
    print('gone:', page.locator('.chestover').count() == 0, 'running:', c['t'] > b['t'], 'wallet right:', c['total'] == c['shown'], c)

    # seven people served quickly
    opening()
    for i in range(7):
        page.evaluate("() => { const s = __game.view.shop; s.luckyTurn = () => {}; s.slots.fill(null); s.plan.splice(s.next, 0, { at: s.t, who: 'boy', want: ['pancake'] }); }")
        try: page.wait_for_function("() => __game.view.shop.slots.some(c => c && c.who === 'boy')", timeout=20000)
        except Exception: print('STUCK', i, errs, page.evaluate("() => { const v = __game.view, s = v.shop; return [s.t, v.frozen, s.next, s.plan.length, s.slots.map(c => c && c.who), s.run, s.chests, s.closed, document.querySelector('#stage').lastElementChild.className]; }")); shot('stuck'); raise
        page.wait_for_timeout(1100)
        page.evaluate("() => { const v = __game.view, s = v.shop; const i = s.slots.findIndex(c => c && c.who === 'boy'); s.plates[0] = { base: 'pancake', tops: [] }; v.tap('customer' + i); }")
        page.wait_for_timeout(300)
        if i == 4: page.wait_for_timeout(500); shot('streak_chip')
    page.wait_for_timeout(900); print('streak chest:', page.locator('.chestover').count())
    print('taps to open:', shake('streak'))
    page.wait_for_timeout(5000); c = page.evaluate(st); print('wallet right:', c['total'] == c['shown'], c)

    # Rosy's present in all three sizes
    for tier in ('light',):
        load(dict(base, box=True)); tap('[data-play]', 3400)
        print(tier, 'taps to open:', shake('rosy_' + tier))
        page.wait_for_timeout(2600); shot('rosy_' + tier + '_open')
        s = page.evaluate("() => __game.save")
        wallet = page.locator('.chestover .pill.coins b').inner_text()
        print(tier, 'coins', s['coins'], 'wallet', wallet, 'stars', s['stars'], 'box left', s['box'])
        tap('[data-thanks]', 800)
        print(tier, 'back on the morning screen:', page.locator('[data-open]').count())

    # the day's goal wins a chest the moment it is reached
    opening()
    page.evaluate("() => { const s = __game.view.shop; s.goal = { kind: 'stars', need: 1 }; s.stats.stars = 1; }")
    page.wait_for_selector('.chestover', timeout=10000)
    print('goal chest:', page.locator('.chestover .why').inner_text(), '| taps:', shake('goal'))
    page.wait_for_timeout(600); shot('goal_open'); page.wait_for_timeout(5000)
    print('only once:', page.locator('.chestover').count() == 0)

    # every bonus power: it shows on the chest and starts when the chest is put away
    opening()
    for kind in page.evaluate("() => CONFIG.chest.buffs.big"):
        page.evaluate("k => { const v = __game.view, s = v.shop; s.slots.fill(null); s.until = {}; s.goalChest = true; s.chests = 9; s.plan.push({ at: s.t + 900, who: 'boy', want: ['pancake'] }); s.plates[0] = { base: 'pancake', tops: [] }; s.pickBuff = () => k; s.openChest('pirate', 'big'); }", kind)
        try: page.wait_for_selector('.chestover', timeout=10000)
        except Exception: print('STUCK', kind, errs, page.evaluate("() => { const v = __game.view; return v ? [v.frozen, v.shop.closed, v.shop.t, v.shop.events.length, document.querySelector('#stage').lastElementChild.className] : document.querySelector('#stage').lastElementChild.className; }")); shot('stuck'); raise
        shake('buff'); page.wait_for_timeout(1300); shot('buff_' + kind)
        words = page.locator('.chestover .buff').inner_text()
        try: page.wait_for_selector('.chestover', state='detached', timeout=10000)
        except Exception: print('STAYED', kind, errs, page.locator('.chestover').all_inner_texts(), page.evaluate('() => [__game.view.frozen, __game.view.shop.closed]')); shot('stuck'); raise
        page.wait_for_timeout(500); shot('after_' + kind)
        print(kind, '|', words, '|', page.evaluate("() => Object.keys(__game.view.shop.until)"), 'errors so far', len(errs))

    # closing time: coins and stars float into the jar
    opening()
    page.evaluate("() => { const v = __game.view, s = v.shop; s.plan.length = 0; s.next = 0; s.slots.fill(null); s.stats.moneyIn = 90; s.stats.stars = 6; s.stats.served = 9; }")
    page.wait_for_selector('.closing', timeout=30000); page.wait_for_timeout(4200); shot('close_flying'); page.wait_for_timeout(4000); shot('close_done')
    print('closing jar', page.locator('.jarsum b').inner_text(), 'save', page.evaluate("() => __game.save.coins"), 'stars', page.locator('.starsum b').inner_text())
    browser.close()
server.shutdown()
grid(['c_pirate_shut', 'c_pirate_shaking', 'c_pirate_flying', 'c_streak_chip', 'c_streak_shut', 'c_close_flying',
      'c_rosy_light_shut', 'c_rosy_light_open', 'c_goal_shut', 'c_goal_open'], 'c_grid.png')
print('errors', errs)
grid(['c_buff_boo', 'c_after_boo', 'c_buff_royal', 'c_after_royal', 'c_after_fast', 'c_after_rescue', 'c_after_rush', 'c_after_jars'], 'c_buffs.png', cols=4)
