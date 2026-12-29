"""Plays days 1 to 8 in WebKit with touch at both upright iPad sizes, using every screen,
then checks saving, an older save, offline and mashing.    python tests/play.py
"""
import functools, http.server, json, pathlib, random, sys, threading, time
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
shots = root / 'tests' / 'shots'
shots.mkdir(exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


Quiet.extensions_map = {**Quiet.extensions_map, '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.js': 'text/javascript'}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/'
errors, problems = [], []

STATE = """() => { const g = window.__game, v = g.view, s = document.querySelector('.screen');
  const o = { screen: s ? s.className.replace('screen ', '') : '', day: g.save.day };
  if (v && !s) { o.want = v.force ? v.force(v.shop) : v.shop.hint(); o.practice = v.shop.practice; o.t = v.shop.t; o.waffle = v.shop.cookers.length; }
  return o; }"""

# pictures that did not load, text that spills out of its box, buttons too small
CHECKS = """() => { const out = [];
  document.querySelectorAll('img').forEach(i => { if (i.offsetParent && !i.naturalWidth) out.push('missing ' + i.getAttribute('src')); });
  const scale = document.getElementById('stage').getBoundingClientRect().width / 768;
  const scr = document.querySelector('.screen'), stage = document.getElementById('stage').getBoundingClientRect();
  (scr || document).querySelectorAll('button, .target').forEach(b => { const r = b.getBoundingClientRect();
    if (!r.width || getComputedStyle(b).visibility === 'hidden') return;
    const min = b.classList.contains('target') ? 104 : 75;
    if (r.width / scale < min - 1 || r.height / scale < min - 1) out.push('small ' + (b.dataset.id || b.className) + ' ' + Math.round(r.width / scale) + 'x' + Math.round(r.height / scale));
    if (r.bottom > stage.bottom + 1 || r.right > stage.right + 1 || r.top < stage.top - 1) out.push('off screen ' + (b.dataset.id || b.className));
    if (b.tagName === 'BUTTON' && (b.scrollWidth > b.clientWidth + 2)) out.push('spills ' + b.className + ' ' + b.textContent); });
  const hits = [...(scr || document).querySelectorAll('button, .target')].filter(b => b.getBoundingClientRect().width && getComputedStyle(b).visibility !== 'hidden');
  for (let i = 0; i < hits.length; i++) for (let j = i + 1; j < hits.length; j++) {
    const a = hits[i].getBoundingClientRect(), c = hits[j].getBoundingClientRect();
    const x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
    if (x > 6 * scale && y > 6 * scale) out.push('overlap ' + (hits[i].dataset.id || hits[i].className) + ' / ' + (hits[j].dataset.id || hits[j].className)); }
  (scr || document).querySelectorAll('.wearables, .cats, .sheet, .item, .supply, .line, .wearable, .choice').forEach(n => {
    if (n.scrollHeight > n.clientHeight + 3 || n.scrollWidth > n.clientWidth + 3) out.push('overflows ' + n.className); });
  return out; }"""


def tap(page, selector):
    try:
        page.locator(selector).first.evaluate("e => { const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth) e.scrollIntoView({ inline: 'center', block: 'nearest' }); }", timeout=8000)     # a sideways row: swipe to it
        page.locator(selector).first.tap(force=True, timeout=8000)
    except Exception:
        page.screenshot(path=str(shots / 'stuck.png'))
        print('STUCK tapping', selector, page.evaluate(STATE), flush=True)
        raise


def hold(page, target):
    """Presses on a glass with a real pointer and lets go at the line."""
    jug = target.startswith('jug_')
    box = page.locator(f'[data-id="{target}"]').bounding_box()
    page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    page.mouse.down()
    for _ in range(80):
        page.evaluate('__game.advance(0.1)')
        if page.evaluate('() => { const s = __game.view.shop, i = Object.keys(s.pouring)[0]; return i === undefined || s.cups[+i].fill >= 0.9; }'):
            break
    page.mouse.up()


class Player:
    def __init__(self, page, label):
        self.page, self.label, self.seen = page, label, set()

    def snap(self, name, wait=500, once=True):
        if once and name in self.seen:
            return
        self.seen.add(name)
        self.page.wait_for_timeout(wait)
        self.page.screenshot(path=str(shots / f'{self.label}_{name}.png'))
        for p in self.page.evaluate(CHECKS):
            problems.append(f'{self.label} {name}: {p}')

    def go(self, until_day, coins_for_testing=0):
        page = self.page
        visited = set()
        round_ = 0
        for _ in range(4000):
            if page.locator('[data-yay]').count():              # the level up screen
                page.wait_for_timeout(500); tap(page, '[data-yay]'); continue
            if page.locator('.meet [data-ok]').count():       # an explanation or a chest has stopped the shop
                page.wait_for_timeout(500); tap(page, '.meet [data-ok]'); continue
            if page.locator('.chestover:not(.open)').count():
                page.locator('.chestover').first.tap(force=True); page.wait_for_timeout(400); continue
            if page.locator('.chestover').count() and not page.locator('[data-thanks]').count():
                page.wait_for_timeout(600); continue
            s = page.evaluate(STATE)
            scr, day = s['screen'], s['day']
            round_ = round_ + 1 if scr else 0
                 # many screens in a row with no shop open: going in circles
            if round_ == 150:
                page.screenshot(path=str(shots / f'{self.label}_circles.png'))
                raise AssertionError(f'going in circles at day {day}, screen {scr}: ' + page.locator('.screen').inner_text()[:200])
            if scr == 'title':
                self.snap('title'); tap(page, '[data-play]')
            elif scr == 'naming':
                page.locator('input').fill('Sunny Cafe'); tap(page, '[data-go]')
            elif scr == 'card':
                text = page.locator('.lesson').inner_text()
                self.snap(f'd{day}_card_{text[:14].strip().replace(" ", "_").replace("?", "").replace("!", "")}')
                page.wait_for_timeout(500); tap(page, '[data-ok]')
            elif page.locator('[data-onward]').count():
                tap(page, '[data-onward]')
            elif page.locator('[data-anyway]').count():
                tap(page, '[data-anyway]')
            elif page.locator('.meet.popup [data-ok]').count():    # a one-time explanation on top of a screen
                self.snap(f'popup_{day}', wait=900); page.wait_for_timeout(500); tap(page, '.meet.popup [data-ok]')
            elif page.locator('[data-gift]').count():          # pick a present
                self.snap(f'd{day}_gift'); tap(page, '[data-gift]'); tap(page, '[data-takeit]'); page.wait_for_timeout(1900)
            elif page.locator('[data-use]').count():
                tap(page, '[data-use]')
            elif page.locator('[data-take]').count():          # pick your day
                self.snap(f'd{day}_pick'); tap(page, f'[data-take] >> nth={day % 2}'); page.wait_for_timeout(1000)
            elif page.locator('[data-keep]').count():          # the player's own dish
                self.snap(f'd{day}_dish'); tap(page, '[data-keep]')
            elif scr.startswith('card'):
                page.wait_for_timeout(500); tap(page, '[data-ok]')
            elif scr == 'cheer':
                page.wait_for_timeout(400)
            elif scr == 'hub':
                if day >= until_day:
                    return
                self.snap(f'd{day}_hub')
                if coins_for_testing and day in (3, 5, 6, 7) and ('coins', day) not in visited:
                    visited.add(('coins', day))
                    page.evaluate(f'__game.save.coins += {coins_for_testing}; __game.store(); __game.hub()')
                    continue
                todo = [k for k in ('shop', 'deco', 'food') if page.locator(f'[data-{k}]').count() and (k, day) not in visited]
                if todo:
                    visited.add((todo[0], day)); tap(page, f'[data-{todo[0]}]')
                else:
                    tap(page, '[data-open]')
            elif scr.startswith('supplies'):
                self.snap(f'd{day}_supplies')
                stock = page.evaluate('__game.save.stock')
                for key, want in (('batter', 16), ('cream', 8), ('lemon', 8), ('berry', 8), ('blue', 4), ('choc', 4), ('cocoa', 4)):
                    for _ in range((want - stock.get(key, 0) + 3) // 4):
                        if page.locator(f'[data-more="{key}"]:not([disabled])').count():
                            tap(page, f'[data-more="{key}"]')
                self.snap(f'd{day}_supplies_bought')
                tap(page, '[data-done]')
            elif scr == 'shop':
                self.snap(f'd{day}_shop')
                if page.locator('[data-pin]').count():
                    tap(page, '[data-pin] >> nth=-1')
                if page.locator('.item .buy:not(.short)').count():
                    page.wait_for_timeout(500); tap(page, '.item .buy:not(.short)')
                    self.snap(f'd{day}_bought', wait=700)
                    page.wait_for_timeout(1100)
                self.snap(f'd{day}_shop_after')
                if day % 2:
                    tap(page, '[data-tab="rosy"]')
                else:
                    tap(page, '[data-done]')
            elif scr == 'dress':
                cats = ['fur', 'hat', 'glasses', 'bow', 'back', 'paws', 'bed', 'toy', 'trick']
                self.snap(f'd{day}_dress')
                for cat in cats:                               # one of each kind, buying whatever the player can afford
                    tap(page, f'[data-cat="{cat}"]')
                    free = page.locator('.wearable:not(.mine):not(:has(.rar.secret))')     # a secret one only explains itself
                    if free.count():
                        free.first.tap(force=True)
                        self.snap(f'dress_try_{cat}')
                        if page.locator('[data-get]:not(.short)').count():
                            page.wait_for_timeout(500); tap(page, '[data-get]'); page.wait_for_timeout(1700)
                    self.snap(f'd{day}_dress_{cat}', wait=200)
                tap(page, '[data-done]')
            elif scr == 'deco':
                self.snap(f'd{day}_decorate')
                spot, theme = {4: ('wall', 'rainbow'), 5: ('art', 'beach'), 6: ('lights', 'rainbow'), 7: ('counter', 'beach'), 8: ('plant', 'beach')}.get(day, ('plant', 'rainbow'))
                tap(page, f'[data-spot="{spot}"]')
                page.wait_for_timeout(300)
                if not page.locator('[data-pick]').count():
                    at = page.evaluate("""k => { const b = document.querySelector('[data-spot="' + k + '"]'), r = b.getBoundingClientRect();
                        const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
                        return [b.style.cssText, t.tagName, t.getAttribute('class'), t.parentElement.getAttribute('class'), document.querySelector('.screen').className]; }""", spot)
                    print('IGNORED TAP on', spot, 'day', day, at, flush=True)
                    problems.append(f'{self.label} day {day}: first tap on {spot} sparkle ignored')
                    tap(page, f'[data-spot="{spot}"]')
                tap(page, f'[data-pick="{theme}"]')
                self.snap(f'd{day}_decorate_try')
                if page.locator('[data-get]').count():
                    page.wait_for_timeout(500); tap(page, '[data-get]')
                    page.wait_for_timeout(500)
                if day == 6:
                    tap(page, '[data-spot="rosy"]')
                else:
                    tap(page, '[data-done]')
            elif scr == 'closing':
                page.wait_for_timeout(200)
                self.snap(f'd{day - 1}_closing', wait=6500)
                tap(page, '[data-next]')                    # then perhaps a chest, then the road of levels
            elif page.locator('.chestover:not(.open)').count():
                tap(page, '.chestover'); page.wait_for_timeout(2000)
            elif page.locator('[data-thanks]').count():
                tap(page, '[data-thanks]')
            elif scr in ('pause', 'book'):
                tap(page, '[data-resume], [data-close]')
            elif not scr:
                if s.get('want'):
                    sel = f'[data-id="{s["want"].replace("stop:", "")}"]'
                    drink = s['want'].startswith('jug_')
                    if drink:
                        hold(page, s['want'])
                    elif page.locator(sel).count():
                        tap(page, sel)
                    else:
                        problems.append(f'{self.label} day {day}: hint points at missing {s["want"]}')
                page.evaluate('__game.advance(1.1)')
                if s.get('practice'):
                    self.snap(f'd{day}_practice_{len([x for x in self.seen if "practice" in x])}', wait=50) if s.get('t', 0) < 1.5 else None
                else:
                    t = s.get('t', 0)
                    for at in (12, 40, 70):
                        if t >= at:
                            self.snap(f'd{day}_open_{at}', wait=250)
                if not s.get('want'):
                    page.wait_for_timeout(100)
            else:
                page.wait_for_timeout(200)
        page.screenshot(path=str(shots / 'stuck.png'))
        print(page.evaluate('() => { const v = __game.view, s = v.shop; return JSON.stringify({ cups: s.cups, pouring: s.pouring, frozen: v.frozen, chest: document.querySelector(".chestover, .meet") && 1, stock: s.stock, hand: s.hand, t: s.t }); }'))
        raise AssertionError(f'stuck at {page.evaluate(STATE)}')


with sync_playwright() as p:
    browser = p.webkit.launch()
    for w, h in [s for s in ((768, 1024), (810, 1080)) if len(sys.argv) < 2 or str(s[0]) in sys.argv[1:]]:
        label = f'{w}x{h}'
        ctx = browser.new_context(viewport={'width': w, 'height': h}, has_touch=True)
        page = ctx.new_page()
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL + '?test&notips')
        page.wait_for_load_state('networkidle')
        player = Player(page, label)
        player.go(9, coins_for_testing=250)
        save = page.evaluate('__game.save')
        print(label, 'reached day', save['day'], 'coins', save['coins'], 'stars', save['stars'], 'up', save['up'], 'rosy', save['pet']['wear'],
              'owned', list(save['owned']), 'seen', list(save['seen']))

        # the save survives closing the page
        page.goto(URL + '?test&notips'); page.wait_for_load_state('networkidle')
        assert page.evaluate('__game.save.day') == save['day'], 'save lost'

        # help book, pause, burnt pancake, mashing and leaving
        tap(page, '[data-play]')
        tap(page, '[data-book]')
        for i in range(18):
            player.snap(f'book_{i}', wait=150); tap(page, '[data-next]')
        tap(page, '[data-close]')
        page.evaluate('__game.save.stock.batter = Math.max(__game.save.stock.batter || 0, 20); __game.store()')
        tap(page, '[data-open]')
        first = True
        for _ in range(300):
            st = page.evaluate(STATE)
            if not st['screen'] and page.evaluate('!!(window.__game.view && !window.__game.view.shop.practice)'):
                break
            if first:
                print(label, 'before the day starts:', st, flush=True); first = False
            if page.locator('[data-anyway]').count():
                tap(page, '[data-anyway]')
            elif st['screen'].startswith('card'):
                page.wait_for_timeout(500); tap(page, '[data-ok]')
            elif st.get('want'):
                if st['want'].startswith('jug_'):
                    hold(page, st['want'])
                else:
                    tap(page, f'[data-id="{st["want"].replace("stop:", "")}"]')
            page.evaluate('__game.advance(0.6)'); page.wait_for_timeout(120)
        else:
            raise AssertionError(f'day never started: {page.evaluate(STATE)}')
        tap(page, '[data-id="pancakemix"]')
        if page.locator('[data-id="wafflemix"]').count():
            tap(page, '[data-id="wafflemix"]'); tap(page, '[data-id="cook1"]'); tap(page, '[data-id="cook1"]')
        page.evaluate('__game.advance(7)'); player.snap('cooking_ready', wait=150)
        page.evaluate('__game.advance(30)'); player.snap('burnt', wait=150)
        tap(page, '[data-id="cook0"]')
        tap(page, '[data-id="help"]'); player.snap('book_in_day')
        tap(page, '[data-close]'); page.wait_for_timeout(2500)          # three, two, one
        tap(page, '[data-id="pause"]')
        t0 = page.evaluate('__game.day.t'); page.evaluate('__game.advance(20)')
        assert page.evaluate('__game.day.t') == t0, 'clock ran while paused'
        tap(page, '[data-resume]')
        rnd = random.Random(w)
        for _ in range(400):
            page.evaluate("""pts => pts.forEach(([x, y]) => { const n = document.elementFromPoint(x, y); if (!n) return;
                n.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, bubbles: true, cancelable: true }));
                if (document.querySelector('.screen')) n.click && n.click(); })""",
                          [[rnd.uniform(0, w), rnd.uniform(130, h)] for _ in range(2)])
            page.evaluate('__game.advance(0.2)')
        page.evaluate("""() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true });
            document.dispatchEvent(new Event('visibilitychange')); }""")
        print(label, 'after mashing and leaving:', page.evaluate("document.querySelector('.screen')?.className || 'playing'"))
        ctx.close()

    # an older save: Version 5 starts again from the beginning, and keeps the old one aside
    ctx = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL + '?test&notips')
    old = dict(v=1, coins=152, stars=24, day=1, daysPlayed=3, name='Old Cafe', color='#7b5cc0', muted=False, named=True,
               seen=dict(pancake=True, cream=True, lemon=True, bin=True, sheet=True), history=['ok'], bestKept=51)
    page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(old))
    page.reload(); page.wait_for_load_state('networkidle')
    got = page.evaluate('__game.save')
    print('old save ->', {k: got[k] for k in ('day', 'coins', 'stars', 'name', 'color')})
    assert got['day'] == 1 and got['coins'] == 0 and got['stars'] == 0 and got['name'] == ''
    assert page.evaluate("JSON.parse(localStorage.getItem('cookingcity.save.before5')).coins") == 152
    page.evaluate("() => { __game.save.coins = 7; __game.store(); }"); page.reload(); page.wait_for_load_state('networkidle')
    assert page.evaluate('__game.save.coins') == 7                # only reset once
    Player(page, 'oldsave').go(4)
    print('old save played on to day', page.evaluate('__game.save.day'))
    ctx.close()

    # offline: load once, stop the server, load again
    ctx = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True)
    page = ctx.new_page()
    page.goto(URL + '?test&notips')
    page.evaluate('navigator.serviceWorker && navigator.serviceWorker.ready.then(() => 1)')
    time.sleep(3)
    server.shutdown(); server.server_close()
    page.reload(); page.wait_for_load_state('networkidle')
    print('loads with the server switched off:', page.evaluate("[...document.images].every(i => i.naturalWidth) && !!document.querySelector('.screen.title')"))
    browser.close()

print('console errors:', errors[:10] or 'none')
print('layout problems:', len(problems))
for line in sorted(set(problems)):
    print('  ', line)
