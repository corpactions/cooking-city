# the fullest closing card: goal won, two new stickers, a gift and a new level, at both sizes
exec(open(__file__.replace('closing.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
with sync_playwright() as p:
    browser = p.webkit.launch()
    for w, h in ((768, 1024), (810, 1080)):
        page = browser.new_context(viewport={'width': w, 'height': h}, has_touch=True, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL)
        page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(dict(save, day=4, stars=104, met={}, stock=dict(batter=90, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40, lemon=60, cocoa=60))))
        page.reload(); page.wait_for_load_state('networkidle')
        page.locator('[data-play]').tap(force=True); page.wait_for_timeout(600); page.locator('[data-open]').tap(force=True); page.wait_for_timeout(600)
        page.evaluate("""() => { const s = __game.view.shop; s.plan.splice(s.next, 0, { at: s.t, who: 'robot', want: ['pancake'] }); }""")
        for _ in range(600):
            if page.evaluate('!!document.querySelector(".screen.closing")'): break
            if page.locator('.chestover').count(): page.locator('[data-thanks], .chestover').first.tap(force=True); page.wait_for_timeout(350); continue
            if page.locator('[data-yay], .meet [data-ok]').count(): page.wait_for_timeout(500); page.locator('[data-yay], .meet [data-ok]').first.tap(force=True); continue
            page.evaluate(STEP); page.evaluate('__game.advance(0.6)'); page.wait_for_timeout(15)
        page.wait_for_timeout(7000); page.screenshot(path=str(shots / f'closing_{w}.png'))
    print('errors:', errors or 'none'); browser.close()
server.shutdown()
