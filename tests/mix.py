exec(open(__file__.replace('mix.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
errs = []
with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errs.append(str(e)))
    stock = dict(batter=90, lemon=60, cocoa=60, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40)
    page.goto(URL if 'test' in URL else URL + '?test&notips'); page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(dict(save, day=14, stars=440, stock=stock, up=dict(cocoa=2, taps=1)))); page.reload(); page.wait_for_load_state('networkidle')
    def tap(s, ms=600):
        if s in ('[data-settings]', '[data-open]'):
            for _ in range(6):
                if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
        page.locator(s).first.tap(force=True); page.wait_for_timeout(ms)
    tap('[data-play]', 3400); tap('[data-open]', 2000)
    for i in range(3):
        if page.locator('[data-ok]').count(): tap('[data-ok]')
    page.evaluate("""() => { const v = __game.view, s = v.shop; s.slots.fill(null); s.plan.length = s.next;
      for (const [who, w] of [['mixup', 'lemon+berry'], ['n101', 'cocoa+sprinkle'], ['mixup', 'lemon+blue'], ['n102', 'cocoa+banana']]) s.plan.push({ at: s.t, who, want: [w] }); }""")
    page.wait_for_function("() => __game.view.shop.slots.filter(Boolean).length === 4", timeout=30000); page.wait_for_timeout(3000)
    print('made:', page.evaluate("""() => { const v = __game.view, s = v.shop; ['lemon', 'lemon', 'cocoa', 'cocoa'].forEach((k, i) => s.cups[i] = { kind: k, fill: 0.9, tops: [], blend: 0 });
      s.hand = null; v.tap('berry'); v.tap('sprinkle'); v.tap('blue'); v.tap('banana'); return JSON.stringify(s.cups.map(c => c.kind + '+' + c.tops.join('+'))); }"""))
    page.wait_for_timeout(700); page.screenshot(path=str(shots / 'mixgame.png'))
    browser.close()
server.shutdown()
print('errors', errs)
