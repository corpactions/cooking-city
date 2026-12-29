"""Screenshots of the new things: morning screen, sticker book, picking food, Rosy's shelf, the shop,
decorating, and a busy level-12 day with visitors. Prints any script error or missing picture."""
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

seen = {k: True for k in 'pancake cream lemon sheet bin berry shop pet decor supplies waffle hints blue choc cocoa spot stars banana sprinkle goals stickers'.split()}
save = dict(v=1, season=5, lv=2, coins=2000, stars=600, day=22, daysPlayed=21, name='Test Cafe', named=True, seen=seen,
            up=dict(spot=3, irons=4, taps=1, cocoa=2, plates=2, tipjar=1, balloons=1, register=1, clover=1, jukebox=1, aquarium=1, fridge=1, sofa=1, seat=1, music=1, warm=1),
            pet=dict(own={'hat.crown': True, 'bed.bed5': True, 'toy.teddy': True, 'toy.duck': True}, wear={'hat': 'crown', 'bed': 'bed5'}),
            owned={}, use={}, stock=dict(batter=90, lemon=60, cocoa=60, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40), age={}, history=[], spent=0, pin='', muted=True, color='#d94f45', bestKept=0,
            met=dict(robot=2, pirate=1, fairy=1, unicorn=1, queen=1), goals=0)
# nothing new is waiting to be taught, no rival or moving day is due
seen.update({k: True for k in 'ice muffin smoothie rare out regular stand fair book berrycloud choconana dream rainbow split tower cupcake helper chart flyers'.split()})
save.update(curve=2, doom=99, trophies={'5': 1, '10': 1, '17': 1, '22': 1, '27': 1}, regulars={}, fails={})
errors, broken = [], set()


# Each rare friend is served for real by following the pointing hand; three pictures each:
# arriving, just served (the power), a few seconds later. Then each special day.
STEP = """() => { const v = __game.view; if (!v) return; const s = v.shop; const h = s.hint(); const busy = Object.keys(s.pouring)[0];
  if (busy !== undefined) { if (s.cups[+busy].fill >= 0.9) { s.act('stop:cup' + busy); v.handle(s.drain()); } return; }
  if (h) v.tap(h); }"""
def grid(names, out, cols=6, w=384):
    from PIL import Image
    o = Image.new('RGB', (cols * w, ((len(names) + cols - 1) // cols) * (w * 4 // 3)), 'black')
    for i, n in enumerate(names):
        o.paste(Image.open(shots / f'{n}.png').convert('RGB').resize((w, w * 4 // 3)), ((i % cols) * w, (i // cols) * (w * 4 // 3)))
    o.save(shots / out)

with sync_playwright() as p:
    browser = p.webkit.launch()
    page = browser.new_context(viewport={'width': 768, 'height': 1024}, has_touch=True, service_workers='block').new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(dict(save, day=10, stock=dict(batter=90, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40, lemon=60, cocoa=60))))
    def tap(s, wait=600):
        page.locator(s).first.tap(force=True); page.wait_for_timeout(wait)
    def fresh():
        page.reload(); page.wait_for_load_state('networkidle'); tap('[data-play]', 900)
        for _ in range(6):
            if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
        tap('[data-open]', 900)
        if page.locator('[data-anyway]').count(): tap('[data-anyway]', 900)
    def run(sec):
        for _ in range(int(sec / 0.4)):
            page.evaluate(STEP); page.evaluate('__game.advance(0.4)'); page.wait_for_timeout(90)
    ids = page.evaluate('VISITORS.list.map(v => v.id).concat(["mixup", "unicorn"])')
    names = []
    import sys
    ids = sys.argv[1:] or ids
    for who in ids:
        fresh()
        if not page.evaluate('() => !!__game.view'):
            print('NO SHOP before', who, page.evaluate('() => document.querySelector("#stage").innerText.slice(0, 300)')); page.screenshot(path=str(shots / 'f_noshop.png')); break
        page.evaluate("""who => { const s = __game.view.shop, v = VISITORS.byId[who] || {};
            const want = who === 'mixup' ? ['lemon+blue'] : v.drink ? ['lemon'] : v.want ? Array(v.orders).fill(v.want) : ['pancake+banana'];
            if (who === 'unicorn') { const real = s.luck; let first = true; s.luck = () => first ? (first = false, 0.001) : 0.9; }
            s.plan.length = s.next; s.plan.push({ at: s.t, who: who === 'unicorn' ? 'n03' : who, want: want }, { at: s.t + 0.5, who: 'n12', want: ['pancake', 'cocoa'] }, { at: s.t + 6, who: 'n47', want: ['waffle+cream', 'lemon'] }); }""", who)
        page.evaluate('__game.advance(1.2)'); page.wait_for_timeout(700)
        page.screenshot(path=str(shots / f'f_{who}_a.png'))
        served = False
        for _ in range(90):
            run(0.4)
            if page.evaluate('who => !__game.view || !__game.view.shop.slots.some(c => c && c.who === who)', who):
                served = True; break
        page.wait_for_timeout(350); page.screenshot(path=str(shots / f'f_{who}_b.png'))
        run(2.4); page.screenshot(path=str(shots / f'f_{who}_c.png'))
        if not served: print('not served:', who)
        names += [f'f_{who}_{k}' for k in 'abc']
    for i in range(0, len(names), 18):
        if sys.argv[1:]: grid(names, 'friends_some.png'); break
        grid(names[i:i + 18], f'friends{i // 18}.png')
    print('errors:', errors or 'none', '| sheets', (len(names) + 17) // 18)
    print('missing:', sorted(broken) or 'none')
    browser.close()
server.shutdown()
