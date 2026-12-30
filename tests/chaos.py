"""Bot players with different habits tap through the story and report anything broken.
   python chaos.py PLAYER START SEED [SECONDS]
   PLAYER: masher quitter saver spender skipper slow fast bad wanderer
   START : new, or a level number (a save made for that level)
Every tap is a real touch at a point on the glass, so covered buttons are found too."""
import json, os, random, re, sys, threading, time, collections
from base5 import *

who, start, seed = sys.argv[1], sys.argv[2], int(sys.argv[3])
budget = float(sys.argv[4]) if len(sys.argv) > 4 else 240
rnd = random.Random(seed)
tag = f'{who}_{start}_{seed}'
out = shots / 'chaos'
out.mkdir(parents=True, exist_ok=True)
CHECKS = re.search(r'CHECKS = """(.*?)"""', (root / 'tests' / 'play.py').read_text(encoding='utf-8'), re.S).group(1)

beat = [time.time()]
def watchdog():
    while True:
        time.sleep(5)
        if time.time() - beat[0] > 240:
            print('FAIL stalled for 240s', flush=True); os._exit(3)
threading.Thread(target=watchdog, daemon=True).start()

LOOK = """() => {
  const g = window.__game; if (!g) return null;
  const v = g.view, s = document.querySelector('.screen'), st = document.getElementById('stage');
  const taps = [];
  st.querySelectorAll('button, .target, [data-id], .chestover, .banker, [data-spot], [data-pick], .wearable, .choice').forEach(n => {
    const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
    if (r.width < 8 || cs.visibility === 'hidden' || cs.pointerEvents === 'none' || n.disabled) return;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
    const top = document.elementFromPoint(x, y);
    if (!top || !(n === top || n.contains(top) || top.contains(n))) return;
    const data = [...n.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name.slice(5) + (a.value ? '=' + a.value : ''));
    taps.push({ x, y, k: data[0] || (n.className.baseVal !== undefined ? n.className.baseVal : n.className), dis: n.classList.contains('short') });
  });
  const o = { screen: s ? s.className.replace('screen ', '') : '', taps, save: g.save, screens: document.querySelectorAll('.screen').length,
    popups: document.querySelectorAll('.meet').length, countdown: !!document.querySelector('.countdown') };
  if (v) { o.t = v.shop.t; o.closed = v.shop.closed; o.practice = v.shop.practice; if (!s) o.want = v.force ? v.force(v.shop) : v.shop.hint(); }
  const text = st.innerText;
  const bad = text.match(/.{0,25}(\\bNaN\\b|\\bundefined\\b|\\bnull\\b|\\{[a-z]\\}|\\[object).{0,25}/);
  o.badtext = bad && bad[0];
  o.broken = [...document.images].filter(i => i.offsetParent && i.complete && !i.naturalWidth && i.getAttribute('src')).map(i => i.getAttribute('src'));
  o.head = (document.querySelector('.meet h1, .screen h1, .screen h2') || {}).textContent || '';
  return o; }"""

found = collections.OrderedDict()
log = collections.deque(maxlen=40)


def bug(kind, detail=''):
    key = f'{kind}: {detail}'[:220]
    if key in found:
        found[key] += 1
        return
    found[key] = 1
    print('BUG', key, flush=True)
    try:
        page.screenshot(path=str(out / f'{tag}_bug{len(found)}.png'))
    except Exception:
        pass
    (out / f'{tag}_bug{len(found)}.txt').write_text(key + '\n' + '\n'.join(log), encoding='utf-8')


def swipe(x, y):
    page.mouse.move(x - 45, y); page.mouse.down(); page.mouse.move(x + 55, y, steps=4); page.mouse.up()


def touch(x, y, hold=0):
    if hold:
        page.mouse.move(x, y); page.mouse.down()
        for _ in range(int(hold / 0.1)):
            page.evaluate('window.__game && __game.advance(0.1)')
        page.wait_for_timeout(int(hold * 100))
        page.mouse.up()
    else:
        page.touchscreen.tap(x, y)


BUY = ('buy', 'get', 'commit', 'takeit')
FORWARD = ('yay', 'ok', 'thanks', 'onward', 'anyway', 'use', 'keep', 'go', 'next', 'done', 'resume', 'close', 'open', 'play', 'later', 'no', 'take', 'gift', 'chestover')
P = dict(masher=dict(smart=.35, wait=40, adv=.3), quitter=dict(smart=.75, wait=250, adv=1), saver=dict(smart=.8, wait=250, adv=1.5),
         spender=dict(smart=.55, wait=250, adv=1.5), skipper=dict(smart=.8, wait=250, adv=1.5), slow=dict(smart=.8, wait=500, adv=12),
         fast=dict(smart=.97, wait=120, adv=1), bad=dict(smart=.25, wait=200, adv=2), wanderer=dict(smart=.7, wait=250, adv=1.5))[who]


def kind(t):
    return t['k'].split('=')[0].split(' ')[0]


def allowed(t):
    k = t['k']
    if k.startswith(('reset', 'restore', 'copy', 'update', 'say')) or k.startswith('pill ver'):
        return False
    if who == 'saver' and (kind(t) in BUY):
        return False
    if who == 'skipper' and re.search(r'waffle|iron|taps|cocoa', k) and kind(t) in BUY + ('pin',):
        return False
    return True


def choose(s):
    taps = [t for t in s['taps'] if allowed(t)]
    if not taps:
        return None
    chest = [t for t in taps if kind(t) in ('chestover', 'thanks', 'ok', 'yay')]     # anyone taps what is in front of them
    if chest and not s['screen'] and rnd.random() < .8:
        return chest[0]
    if rnd.random() < P['smart']:
        if not s['screen'] and s.get('want'):
            w = s['want'].replace('stop:', '')
            for t in taps:
                if t['k'] == 'id=' + w:
                    return dict(t, hold=2.2 if w.startswith('jug_') else 0)
        if who == 'spender':
            buys = [t for t in taps if kind(t) in BUY + ('more',) and not t['dis']]
            if buys and rnd.random() < .8:
                return rnd.choice(buys)
        if s['screen']:
            if s['screen'].startswith('supplies') and who != 'saver' and rnd.random() < .7:
                more = [t for t in taps if kind(t) == 'more']
                if more:
                    return rnd.choice(more)
            if s['screen'] in ('shop', 'dress', 'deco') and rnd.random() < .4:
                things = [t for t in taps if kind(t) in ('buy', 'get', 'spot', 'pick', 'cat', 'tab', 'wearable')]
                if things:
                    return rnd.choice(things)
            fwd = [t for t in taps if kind(t) in FORWARD]
            if fwd:
                return min(fwd, key=lambda t: FORWARD.index(kind(t)) + rnd.random() * 3)
        elif not s.get('want'):
            return None
    t = rnd.choice(taps)
    return dict(t, hold=rnd.choice((0.3, 1, 3, 6)) if 'jug_' in t['k'] and rnd.random() < .8 else 0)


with sync_playwright() as p:
    g = Game(p)
    page = g.page
    page.set_default_timeout(20000)
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    BASE = URL.split('/?')[0]
    page.goto(BASE + '/?test')
    if start != 'new':
        lv, day, trip = re.match(r'(\d+)(?:d(\d+))?([bn]?)$', start).groups()   # "22d41b": level 22, day 41, a beach trip
        more = {'day': int(day)} if day else {}
        if trip:
            more['tripAt'] = {'truck': 30, ('night' if trip == 'b' else 'beach'): 30}
        d = save_at(int(lv), coins=rnd.choice((0, 40, 400, 3000)), up=rnd.choice(({}, dict(spot=1, plates=3), None)), **more)
        page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(d))
        page.reload()
    page.wait_for_load_state('networkidle')

    began, n, same, last_sig, last_t, frozen = time.time(), 0, 0, None, None, 0
    prev = None
    seen_screens = set()
    reloads = days_done = 0
    first_day = None
    while time.time() - began < budget and len(found) < 12:
        beat[0] = time.time()
        n += 1
        try:
            s = page.evaluate(LOOK)
        except Exception as e:
            bug('page unreadable', str(e)[:100]); page.goto(BASE + '/?test'); page.wait_for_timeout(1000); continue
        if s is None:
            page.wait_for_timeout(300); continue
        sv = s['save']
        first_day = first_day or sv['day']
        # things that must always hold
        if sv['coins'] < 0 or sv['coins'] != int(sv['coins']):
            bug('bad coins', str(sv['coins']))
        neg = {k: v for k, v in sv['stock'].items() if v < 0 or v != int(v)}
        if neg:
            bug('bad stock', str(neg))
        if prev and sv['stars'] < prev['stars']:
            bug('stars went down', f"{prev['stars']} -> {sv['stars']} on {s['screen']}")
        if prev and sv['day'] < prev['day']:
            bug('day went back', f"{prev['day']} -> {sv['day']} on {s['screen']}")
        if prev:
            lost = [k for k in list(prev['up']) if sv['up'].get(k, 0) < prev['up'][k]] + [k for k in prev['owned'] if k not in sv['owned']] + [k for k in prev['pet']['own'] if k not in sv['pet']['own']]
            if lost:
                bug('lost something bought', str(lost))
        prev = json.loads(json.dumps(sv))
        if s['screens'] > 1:
            bug('two screens at once', s['screen'])
        if s['popups'] > 1:
            bug('stacked pop-ups', s['head'])
        if s['badtext']:
            bug('broken words', f"{s['screen']}: {s['badtext']}")
        for src in s['broken']:
            bug('picture missing', src)
        for e in errors[:]:
            bug('error', e[:200]); errors.remove(e)

        # a look at each new kind of screen
        key = (s['screen'], s['head'][:30], s['popups'])
        if key not in seen_screens and len(seen_screens) < 90:
            seen_screens.add(key)
            page.wait_for_timeout(900)
            name = re.sub(r'\W+', '_', f"{s['screen'] or 'shopday'}_{s['head'][:24]}_{s['popups']}")
            page.screenshot(path=str(out / f'{tag}_{name}.png'))
            for c in page.evaluate(CHECKS):
                print('LAYOUT', name, c, flush=True)

        # stuck: nothing changes although the player keeps trying
        sig = json.dumps([s['screen'], s['head'], s['popups'], sv['day'], sv['coins'], sorted(t['k'] for t in s['taps']), round(s.get('t') or 0)])
        same = same + 1 if sig == last_sig else 0
        last_sig = sig
        if same == 45:
            bug('stuck', f"screen={s['screen'] or 'shop'} want={s.get('want')} head={s['head'][:40]} buttons={[t['k'] for t in s['taps']][:10]}")
            page.goto(BASE + '/?test'); page.wait_for_load_state('networkidle'); same = 0
            continue
        if not s['screen'] and not s['popups'] and not s['countdown'] and not s.get('practice') and s.get('t') is not None:
            held = any(kind(t) == 'chestover' for t in s['taps'])
            frozen = frozen + 1 if s['t'] == last_t and not s.get('closed') and not held else 0
            if frozen == 40:
                bug('clock stopped', f"t={s['t']} want={s.get('want')}")
        last_t = s.get('t')

        # habits
        r = rnd.random()
        if who == 'quitter' and r < .04:
            keep = page.evaluate('localStorage.getItem("cookingcity.save")')
            log.append(f'{n} RELOAD on {s["screen"]}'); reloads += 1
            page.reload(); page.wait_for_load_state('networkidle')
            now = page.evaluate('__game.save')
            if keep:
                k = json.loads(keep)
                for f in ('coins', 'stars', 'day'):
                    if now[f] != k[f]:
                        bug('changed by reopening', f'{f} {k[f]} -> {now[f]}')
            prev = None
            continue
        if who in ('quitter', 'wanderer') and r > .97:
            log.append(f'{n} AWAY on {s["screen"]}')
            page.evaluate("""() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));
                Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }""")
        if who == 'wanderer' and r < .05:
            vp = rnd.choice(((768, 1024), (1024, 768), (390, 844), (810, 1080), (844, 390)))
            log.append(f'{n} TURN {vp}'); page.set_viewport_size({'width': vp[0], 'height': vp[1]}); page.wait_for_timeout(300)
        if who == 'wanderer' and .05 < r < .07:
            log.append(f'{n} IDLE'); page.evaluate('__game.advance(400)')

        t = choose(s)
        try:
            if t:
                log.append(f"{n} day{sv['day']} [{s['screen']}] tap {t['k']}" + (f" hold {t.get('hold')}" if t.get('hold') else ''))
                if (t['k'].startswith('id=scoop_') or t['k'] == 'id=pancakemix') and rnd.random() < .7:
                    swipe(t['x'], t['y'])                      # scoops and pulled noodles are swipes on a trip
                else:
                    touch(t['x'], t['y'], t.get('hold', 0))
                if who == 'masher':
                    for _ in range(rnd.randint(1, 5)):
                        q = t if rnd.random() < .5 else dict(x=rnd.uniform(0, 768), y=rnd.uniform(0, 1024))
                        page.touchscreen.tap(q['x'], q['y'])
            page.evaluate('a => window.__game && __game.advance(a)', P['adv'])
            page.wait_for_timeout(P['wait'] if not s['screen'] else max(P['wait'], 480 if rnd.random() < P['smart'] else P['wait']))
        except Exception as e:
            bug('tap failed', str(e)[:120])

    try:
        sv = page.evaluate('__game.save')
        print(f"END {tag}: actions {n}, days {first_day}->{sv['day']}, coins {sv['coins']}, stars {sv['stars']}, screens {len(seen_screens)}, reloads {reloads}", flush=True)
    except Exception as e:
        print('END unreadable', str(e)[:100])
    g.browser.close()
print('BUGS', len(found))
for k, v in found.items():
    print(f'  x{v} {k}')
