"""Bot players for the two-player games: real taps and presses all over the board, some rounds helped along by the built-in cook.
   python chaos2.py market|wars HABIT SEED [SECONDS]      HABIT: masher player quitter shopper idle"""
import collections, os, random, sys, threading, time, json
from base5 import *

game, who, seed = sys.argv[1], sys.argv[2], int(sys.argv[3])
budget = float(sys.argv[4]) if len(sys.argv) > 4 else 200
rnd = random.Random(seed)
H = '__wars' if game == 'wars' else '__nct'
tag = f'{game}_{who}_{seed}'
out = shots / 'chaos'
out.mkdir(parents=True, exist_ok=True)
beat = [time.time()]
def watchdog():
    while True:
        time.sleep(5)
        if time.time() - beat[0] > 240:
            print('FAIL stalled for 240s', flush=True); os._exit(3)
threading.Thread(target=watchdog, daemon=True).start()

LOOK = """h => { const g = window[h], s = g.state(), st = document.getElementById('stage');
  const taps = [];
  st.querySelectorAll('button, .target, [data-id], .chestover').forEach(n => { const r = n.getBoundingClientRect(), cs = getComputedStyle(n);
    if (r.width < 8 || cs.visibility === 'hidden' || n.disabled) return;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
    const top = document.elementFromPoint(x, y); if (!top || !(n === top || n.contains(top) || top.contains(n))) return;
    const d = [...n.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name.slice(5) + (a.value ? '=' + a.value : ''));
    taps.push({ x, y, k: d[0] || String(n.className), over: !!n.closest('.over') }); });
  const text = st.innerText, bad = text.match(/.{0,25}(\\bNaN\\b|\\bundefined\\b|\\bnull\\b|\\{[a-z]\\}|\\[object).{0,25}/);
  const run = s.run;
  return { taps, playing: s.playing, paused: s.paused, overs: [...st.querySelectorAll('.over')].map(n => n.className),
    round: run && run.round, coins: run && run.coins, hearts: run && (run.hearts !== undefined ? [run.hearts] : run.sides.map(x => x.hearts)),
    sides: run && run.sides && run.sides.map(x => x.coins), served: run && run.served, bad: bad && bad[0],
    broken: [...document.images].filter(i => i.offsetParent && i.complete && !i.naturalWidth && i.getAttribute('src')).map(i => i.getAttribute('src')) }; }"""

found = collections.OrderedDict()
log = collections.deque(maxlen=40)
def bug(kind, detail=''):
    key = f'{kind}: {detail}'[:220]
    if key in found:
        found[key] += 1; return
    found[key] = 1
    print('BUG', key, flush=True)
    page.screenshot(path=str(out / f'{tag}_bug{len(found)}.png'))
    (out / f'{tag}_bug{len(found)}.txt').write_text(key + '\n' + '\n'.join(log), encoding='utf-8')

with sync_playwright() as p:
    g = Game(p)
    page = g.page
    page.set_default_timeout(20000)
    page.set_viewport_size({'width': 1180, 'height': 820})
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    home = URL.split('/?')[0] + f'/{game}/?test'
    page.goto(home); page.wait_for_timeout(1200)
    began, n, stuck, frozen, last, rounds = time.time(), 0, 0, 0, None, set()
    seen = set()
    while time.time() - began < budget and len(found) < 10:
        beat[0] = time.time(); n += 1
        try:
            if not page.evaluate('h => !!window[h]', H):          # a bot pressed Home: come back
                page.goto(home); page.wait_for_timeout(800)
            s = page.evaluate(LOOK, H)
        except Exception as e:
            bug('page unreadable', str(e)[:120]); page.goto(home); page.wait_for_timeout(1000); continue
        rounds.add(s['round'])
        for c in ([s['coins']] if s['coins'] is not None else []) + (s['sides'] or []):
            if c is not None and (c < 0 or c != int(c)):
                bug('bad coins', str(c))
        if s['bad']:
            bug('broken words', f"{s['overs']} {s['bad']}")
        for src in s['broken']:
            bug('picture missing', src)
        if len(s['overs']) > 1:
            bug('stacked pop-ups', str(s['overs']))
        for e in errors[:]:
            bug('error', e[:200]); errors.remove(e)
        key = str(s['overs'])
        if key not in seen:
            seen.add(key); page.wait_for_timeout(900)
            page.screenshot(path=str(out / f'{tag}_screen{len(seen)}.png'))
        # paused with nothing on top to press: nobody can go on
        stuck = stuck + 1 if s['playing'] and s['paused'] and not s['overs'] else 0
        if stuck == 12:
            bug('stuck paused', f"round {s['round']}"); page.goto(home); page.wait_for_timeout(1000); stuck = 0; continue
        sig = json.dumps([s['overs'], sorted(t['k'] for t in s['taps']), s['round'], s['served'], s['coins'], s['sides']])
        frozen = frozen + 1 if sig == last else 0
        last = sig
        if frozen == 60 and who != 'idle':
            bug('nothing changes', f"round {s['round']} overs {s['overs']} buttons {[t['k'] for t in s['taps']][:12]}")
            page.goto(home); page.wait_for_timeout(1000); frozen = 0; continue

        r = rnd.random()
        if who == 'quitter' and r < .02:
            log.append(f'{n} RELOAD'); page.reload(); page.wait_for_timeout(1000); continue
        if who in ('quitter', 'idle') and r > .97:
            log.append(f'{n} AWAY')
            page.evaluate("""() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange'));
                Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }""")
        if who == 'idle' and r < .05:
            vp = rnd.choice(((1180, 820), (820, 1180), (844, 390), (1024, 768)))
            log.append(f'{n} TURN {vp}'); page.set_viewport_size({'width': vp[0], 'height': vp[1]})
        # the cook helps so later rounds and their screens are reached
        if who in ('player', 'shopper', 'quitter'):
            page.evaluate("""h => { const s = window[h].state(); (s.kitchens || []).forEach(k => { if (!k.dill) k.bot = true; k.react = 0.6; k.miss = 0.05; }); }""", H)
        taps = [t for t in s['taps'] if t['k'] not in ('home',) or rnd.random() < .08]
        chest = [t for t in taps if 'chestover' in t['k']]
        if chest and rnd.random() < .7:
            taps = chest
        over = [t for t in taps if t['over']]
        t = None
        if over:
            buys = [t for t in over if t['k'].startswith('buy')]
            t = rnd.choice(buys) if who == 'shopper' and buys and r < .8 else rnd.choice(over)
        elif taps and rnd.random() < (.9 if who != 'idle' else .2):
            t = rnd.choice(taps)
        try:
            if t:
                log.append(f"{n} r{s['round']} {s['overs']} tap {t['k']}")
                if rnd.random() < .12:
                    page.mouse.move(t['x'], t['y']); page.mouse.down(); page.wait_for_timeout(rnd.choice((200, 900, 2500)))
                    if rnd.random() < .5:
                        page.mouse.move(rnd.uniform(0, 1180), rnd.uniform(0, 820), steps=4)
                    page.mouse.up()
                else:
                    page.touchscreen.tap(t['x'], t['y'])
                if who == 'masher':
                    for _ in range(rnd.randint(2, 6)):
                        page.touchscreen.tap(rnd.uniform(0, 1180), rnd.uniform(0, 820))
            page.evaluate('([h, a]) => { const g = window[h]; g.auto && a > 1 && 0; g.advance(a); }', [H, {'idle': 3, 'masher': .3}.get(who, 1.2)])
            page.wait_for_timeout(120)
        except Exception as e:
            bug('tap failed', str(e)[:120])
    print(f'END {tag}: actions {n}, rounds {sorted(x for x in rounds if x)[-6:]}, screens {len(seen)}', flush=True)
    g.browser.close()
print('BUGS', len(found))
for k, v in found.items():
    print(f'  x{v} {k}')
