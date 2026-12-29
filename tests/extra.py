"""Checks the fixes the full playthrough does not reach: the longest shopping list, "Try it"
from the morning screen, the fridge in the open shop, golden fur and news that stays put."""
import functools, http.server, json, pathlib, threading
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
shots = root / 'tests' / 'shots'
shots.mkdir(exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


Quiet.extensions_map = {**Quiet.extensions_map, '.webp': 'image/webp', '.js': 'text/javascript'}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/?test&notips'

seen = {k: True for k in ('pancake cream lemon sheet bin berry shop pet decor supplies waffle hints blue choc cocoa spot stars banana sprinkle goals stickers book').split()}
save = dict(v=1, season=5, coins=300, stars=60, day=8, daysPlayed=7, name='Test Cafe', named=True, seen=seen,
            up=dict(blue=1, choc=1, cocoa=1, fridge=1, sofa=1), pet=dict(own={}, wear={'fur': ''}), owned={}, use={}, stock={}, age={},
            history=[], spent=0, pin='', muted=True, color='#d94f45', bestKept=0)
errors = []

with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True).new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(save))
    page.reload(); page.wait_for_load_state('networkidle')
    tap = lambda s: (page.locator(s).first.tap(force=True), page.wait_for_timeout(600))
    tap('[data-play]')
    tap('[data-food]')
    page.screenshot(path=str(shots / 'x_supplies.png'))
    box = page.locator('.supplies .big[data-done]').bounding_box()
    print('foods listed', page.locator('.supply').count(), '| Close button bottom', round(box['y'] + box['height']), 'of 1024')
    tap('[data-done]')
    tap('[data-book]')
    for _ in range(5):
        tap('[data-next]')
    tap('[data-try]')
    print('Try it from the morning screen:', page.evaluate('!!(__game.view && __game.view.shop.practice)'))
    for _ in range(200):
        state = page.evaluate("""() => { const v = __game.view; if (!v || document.querySelector('.screen')) return null;
            return v.force ? v.force(v.shop) : v.shop.hint(); }""")
        if page.evaluate("!!document.querySelector('.screen.hub')"):
            break
        if state:
            page.locator(f'[data-id="{state}"]').first.tap(force=True)
        page.evaluate('__game.advance(1.1)'); page.wait_for_timeout(80)
    print('practice returns to the morning screen:', page.evaluate("!!document.querySelector('.screen.hub')"))
    tap('[data-shop]'); tap('[data-tab="rosy"]'); tap('[data-cat="fur"]')
    print('golden fur listed:', page.locator('[data-thing="gold"]').count())
    tap('[data-done]')
    tap('[data-food]')
    for key in ('batter', 'cream', 'lemon'):
        tap(f'[data-more="{key}"]')
    tap('[data-done]')
    tap('[data-open]')
    page.wait_for_timeout(1500)
    page.screenshot(path=str(shots / 'x_open.png'))
    print('errors:', errors or 'none')
    browser.close()
server.shutdown()
