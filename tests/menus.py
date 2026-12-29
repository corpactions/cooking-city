exec(open(__file__.replace('menus.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
errs = []
with sync_playwright() as p:
    browser = p.webkit.launch()
    for w, h in ((768, 1024), (810, 1080)):
        page = browser.new_context(viewport={'width': w, 'height': h}, has_touch=True, service_workers='block').new_page()
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.goto(URL if 'test' in URL else URL + '?test&notips'); page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(dict(save, day=9, stars=130))); page.reload(); page.wait_for_load_state('networkidle')
        def tap(s, ms=600): page.locator(s).first.tap(force=True); page.wait_for_timeout(ms)
        def shot(n): page.screenshot(path=str(shots / f'm_{n}_{w}.png'))
        tap('[data-play]', 3600); shot('hub')
        tap('[data-road]', 2200); shot('rolling'); page.wait_for_timeout(5200); shot('road'); tap('[data-onward]')
        tap('[data-open]', 2500)
        for i in range(3):
            if page.locator('[data-ok]').count(): tap('[data-ok]')
        page.evaluate('__game.advance(30)'); page.wait_for_timeout(400)
        page.evaluate('__game.view.opts.onMenu("pause", __game.view)'); page.wait_for_timeout(700); shot('pause'); tap('[data-resume]', 2600)
        page.evaluate('__game.advance(900)'); page.wait_for_timeout(4500); shot('close')
        print('after closing:', page.evaluate("() => [__game.save.box, __game.save.day]"))
        tap('[data-next]', 7000); shot('road2'); tap('[data-onward]', 1500); shot('gift')
        if page.locator('.screen.present').count():
            page.wait_for_timeout(700); [(page.locator('.chestover').tap(force=True), page.wait_for_timeout(350)) for _ in range(5) if not page.locator('.chestover.open').count()]; page.wait_for_timeout(2500); shot('gift_open'); tap('[data-thanks]')
        tap('[data-settings]'); shot('settings')
    browser.close()
server.shutdown()
print('errors', errs)
