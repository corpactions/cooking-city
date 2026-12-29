# first food shop: warning before running out, a walked-through lesson, Pick for me once a day; levels kept
exec(open(__file__.replace('day2.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
errs = []
with sync_playwright() as p:
    b = p.webkit.launch(); page = b.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errs.append(str(e)))
    seen = {k: v for k, v in save['seen'].items() if k not in ('supplies',) and not k.startswith('got_')}
    new = dict(save, day=4, coins=120, stars=40, curve=2, seen=seen, met={'pirate': 1}, stock={})
    page.goto(URL); page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(new)); page.reload(); page.wait_for_load_state('networkidle')
    tap = lambda s, w=600: (page.locator(s).first.tap(force=True), page.wait_for_timeout(w))
    shot = lambda n: page.screenshot(path=str(shots / f'd2_{n}.png'))
    guide = lambda: page.locator('.guide').inner_text() if page.locator('.guide').count() else None
    tap('[data-play]', 3400); shot('card'); print('card:', page.locator('.lesson').inner_text())
    tap('[data-ok]'); shot('step1'); print('1', guide(), '| hand', page.locator('.hand.coach').count())
    tap('[data-more="batter"]'); shot('step2'); print('2', guide())
    tap('[data-pickme]'); shot('step3'); print('3', guide())
    tap('[data-clear]'); shot('used'); print('after start over: disabled', page.locator('[data-pickme]').is_disabled(), page.locator('[data-pickme]').inner_text())
    tap('[data-done]'); tap('[data-food]'); print('back again: disabled', page.locator('[data-pickme]').is_disabled(), '| guide', guide()); tap('[data-done]')
    page.reload(); page.wait_for_load_state('networkidle'); tap('[data-play]', 3400); tap('[data-food]'); print('after reload: disabled', page.locator('[data-pickme]').is_disabled())
    # the warning, with empty-ish shelves
    page.evaluate("() => { const s = __game.save; s.stock = { batter: 4, lemon: 4 }; s.coins = 200; __game.store(); }"); page.reload(); page.wait_for_load_state('networkidle')
    tap('[data-play]', 3400); tap('[data-open]', 900); shot('short'); print('warning:', page.locator('.short .lesson').inner_text() if page.locator('.short').count() else None)
    tap('[data-go]'); print('goes to buying:', page.locator('[data-more="batter"]').count() == 1); tap('[data-done]')
    tap('[data-open]', 900); print('asked twice:', page.locator('.short').count())
    # an older, quicker-scale save keeps its level
    for stars in (0, 7, 16, 30, 65):
        old = dict(save, stars=stars); old.pop('curve', None)
        page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(old)); page.reload(); page.wait_for_load_state('networkidle')
        print('stars', stars, '->', page.evaluate('() => [__game.save.stars, Logic.level(CONFIG, __game.save.stars)]'), end='; ')
    b.close()
server.shutdown()
print('\nerrors', errs)
