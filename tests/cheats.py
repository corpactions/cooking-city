exec(open(__file__.replace('cheats.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
errs = []
with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(URL if 'test' in URL else URL + '?test&notips'); page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(dict(save, day=9, coins=10, up={}))); page.reload(); page.wait_for_load_state('networkidle')
    def tap(s, ms=500):
        if s in ('[data-settings]', '[data-open]'):
            for _ in range(6):
                if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
        page.locator(s).first.tap(force=True); page.wait_for_timeout(ms)
    tap('[data-play]', 3400); tap('[data-settings]', 700)
    b = page.locator('.ver').bounding_box(); page.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); page.mouse.down()
    page.wait_for_timeout(5000); page.screenshot(path=str(shots / 'holding.png')); page.wait_for_timeout(3400); page.mouse.up(); page.wait_for_timeout(500)
    page.screenshot(path=str(shots / 'cheats.png'))
    for k in ['coins', 'rich', 'food', 'kitchen', 'rosy', 'decor', 'stickers', 'patient', 'noburn']:
        tap(f'[data-cheat="{k}"]', 120)
    tap('[data-friendstep="1"]', 200); tap('[data-summon]', 300); page.screenshot(path=str(shots / 'cheats_on.png'))
    print('save:', page.evaluate("() => { const s = __game.save; return [s.coins, s.stock.batter, s.up.irons, Object.keys(s.pet.own).length, Object.keys(s.owned).length, Object.keys(s.met).length, s.patient, s.noburn, s.summon]; }"))
    page.evaluate("document.querySelector('.grownups .sheet').scrollTop = 2000"); page.wait_for_timeout(300); page.screenshot(path=str(shots / 'cheats_end.png'))
    tap('[data-close]'); tap('[data-close]'); tap('[data-open]', 1500)
    page.evaluate('__game.advance(120)'); page.wait_for_timeout(800)
    print('after 2 minutes untouched:', page.evaluate("() => { const d = __game.view.shop; return { missed: d.stats.missed, met: d.met, waiting: d.slots.filter(Boolean).length }; }"))
    page.screenshot(path=str(shots / 'cheats_day.png'))
    browser.close()
server.shutdown()
print('errors', errs)
