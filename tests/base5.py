"""What the Version 5 browser tests share: a local server, a test save, and a new browser page."""
import functools, http.server, json, pathlib, threading
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
shots = root / 'tests' / 'shots'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


Quiet.extensions_map = {**Quiet.extensions_map, '.webp': 'image/webp', '.js': 'text/javascript'}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/?test&notips'
errors, broken = [], set()

SEEN = {k: True for k in ('pancake cream lemon sheet bin berry shop pet decor supplies waffle hints blue choc cocoa spot stars banana sprinkle goals stickers price '
                          'ice muffin smoothie rare out regular stand fair book berrycloud choconana dream rainbow split tower cupcake helper chart flyers').split()}
FULL = dict(batter=90, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40, lemon=60, cocoa=60)
LV = lambda n: [0, 14, 35, 60, 90, 130, 170, 210, 255, 300, 355, 410, 470, 535, 595, 655, 715, 790, 875, 965, 1050, 1140, 1220, 1315, 1415, 1520, 1630, 1725, 1830, 1935][n - 1] + 5
THINGS = 'fridge sofa seat music warm tipjar balloons register clover jukebox aquarium piggy cookbook goldbell eggtimer mixer juicer popper trophy'.split()
MAXUP = dict(spot=3, irons=4, taps=1, cocoa=2, plates=7)


def save_at(level, up=None, seen=None, **kw):
    d = dict(v=1, season=5, curve=2, lv=2, coins=2000, stars=LV(level), day=40, daysPlayed=39, name='Test Cafe', named=True, newBill=40, seen=SEEN if seen is None else seen,
             up=MAXUP if up is None else up, pet=dict(own={'hat.crown': True, 'bed.bed5': True, 'toy.teddy': True}, wear={'hat': 'crown', 'bed': 'bed5'}),
             owned={}, use={}, stock=FULL, age={}, history=[], spent=0, pin='', muted=True, color='#d94f45', bestKept=0, met={}, goals=0, doom=99, tried=40,
             trophies={'5': 1, '10': 1, '17': 1, '22': 1, '27': 1}, regulars={}, fails={}, box=0)
    d.update(kw)
    d['newBill'] = kw.get('newBill', d['day'])
    d['helperAsked'] = kw.get('helperAsked', d['day'])
    return d


class Game:
    def __init__(self, p):
        self.browser = p.webkit.launch()
        self.page = self.browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
        self.page.on('pageerror', lambda e: errors.append(str(e)))
        self.page.on('response', lambda r: broken.add(r.url) if r.status >= 400 else None)

    def tap(self, sel, wait=600):
        self.page.locator(sel).first.tap(force=True)
        self.page.wait_for_timeout(wait)

    def load(self, d):
        self.page.goto(URL)
        self.page.evaluate('s => { localStorage.clear(); if (s) localStorage.setItem("cookingcity.save", s); }', d and json.dumps(d))
        self.page.reload()
        self.page.wait_for_load_state('networkidle')
        self.tap('[data-play]', 900)

    def snap(self, name, wait=0):
        self.page.wait_for_timeout(wait)
        self.page.screenshot(path=str(shots / f'v5_{name}.png'))


def report():
    print('errors:', errors[:6] or 'none')
    print('missing:', sorted(broken) or 'none')
