# every special day and a goal win: morning screen, start of play, busy, closing
exec(open(__file__.replace('days.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    stock = dict(batter=90, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40, lemon=60, cocoa=60)
    names, seen_days = [], {}
    for day in range(3, 40):
        page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(dict(save, day=day, stock=stock)))
        page.reload(); page.wait_for_load_state('networkidle')
        special = page.evaluate('() => (__game.hub, Career.today(CONFIG, __game.save).special)')
        if not special or special in seen_days: continue
        seen_days[special] = day
        page.locator('[data-play]').tap(force=True); page.wait_for_timeout(1200); page.screenshot(path=str(shots / f'd_{special}_a.png'))
        for _ in range(6):
            if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
        page.locator('[data-open]').tap(force=True); page.wait_for_timeout(900)
        for _ in range(22): page.evaluate(STEP); page.evaluate('__game.advance(0.4)'); page.wait_for_timeout(60)
        page.screenshot(path=str(shots / f'd_{special}_b.png'))
        for _ in range(400):
            if page.evaluate('!__game.view || !!document.querySelector(".screen.closing")'): break
            page.evaluate(STEP); page.evaluate('__game.advance(0.6)'); page.wait_for_timeout(15)
        page.wait_for_timeout(7000); page.screenshot(path=str(shots / f'd_{special}_c.png'))
        names += [f'd_{special}_{k}' for k in 'abc']
    grid(names, 'days.png')
    print(seen_days, 'errors:', errors or 'none', '| missing:', sorted(broken) or 'none')
    browser.close()
server.shutdown()
