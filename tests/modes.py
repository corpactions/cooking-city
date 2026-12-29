"""The two-player games as published: every round to 30 with computer players, then whole matches for balance.
   python modes.py [wars|market] [rounds|balance]"""
import sys, time
from base5 import *
game = sys.argv[1]; what = sys.argv[2] if len(sys.argv) > 2 else 'rounds'
H = '__wars' if game == 'wars' else '__nct'
BASE = URL.split('/?')[0]
BAD = """() => { const out = []; const t = document.getElementById('stage').innerText; if (/NaN|undefined|null|\\{[a-z]\\}/.test(t)) out.push('text ' + t.match(/.{0,20}(NaN|undefined|null|\\{[a-z]\\}).{0,20}/)[0]);
  document.querySelectorAll('img').forEach(i => { if (i.complete && !i.naturalWidth && i.getAttribute('src')) out.push('img ' + i.getAttribute('src')); }); return out; }"""
ROUND = """([h, n, mode]) => { const g = window[h]; g.auto(); g.at(n, mode); const t0 = performance.now(); let i = 0, events = new Set();
  for (; i < 2600; i++) {
    let s = g.state(); if (!s.run || !s.playing || s.run.round !== n) break;
    s.kitchens.forEach(k => { if (!k.dill) k.bot = true; k.react = 0.8; k.miss = 0.05; });
    if (s.run.hearts !== undefined) s.run.hearts = 5; (s.run.sides || []).forEach(x => x.hearts = 5);
    if (s.run.event) events.add(s.run.event);
    g.advance(0.1);
    document.querySelectorAll('.over.card [data-ok]').forEach(b => b.click());
  }
  return { steps: i, events: [...events], over: i >= 2600 }; }"""
MATCH = """([h, a, b]) => { const g = window[h]; g.auto(); g.start('two'); let spent = 0;
  for (let i = 0; i < 16000; i++) { const s = g.state(); if (!s.playing || !s.run || s.run.round > 30) break;
    s.kitchens.forEach((k, n) => { k.bot = true; k.react = (n ? b : a)[0]; k.miss = (n ? b : a)[1]; });
    g.advance(0.1); spent += 0.1; document.querySelectorAll('.over.card [data-ok]').forEach(x => x.click()); }
  const r = g.state().run; return { round: r.round, hearts: r.hearts !== undefined ? r.hearts : r.sides.map(x => x.hearts), minutes: Math.round(spent / 6) / 10 }; }"""
with sync_playwright() as p:
    g = Game(p); page = g.page
    page.set_viewport_size({'width': 1180, 'height': 820}); page.set_default_timeout(250000)
    began = time.time()
    page.goto(f'{BASE}/{game}/?test'); page.wait_for_timeout(1500)
    if what == 'rounds':
        for n in range(1, 31):
            if time.time() - began > 560: break
            mode = 'two' if n % 2 else 'dill'
            r = page.evaluate(ROUND, [H, n, mode])
            found = page.evaluate(BAD)
            if n % 3 == 0 or n <= 6:
                page.evaluate("([h, n, m]) => { const g = window[h]; g.at(n, m); document.querySelectorAll('.over.card [data-ok]').forEach(b => b.click()); g.advance(14); }", [H, n, mode])
                page.wait_for_timeout(900); page.screenshot(path=str(shots / f'm_{game}_{n:02}.png'))
            print(n, mode, r, found[:3], flush=True)
    else:
        S, A, Q = [1.8, 0.15], [1.2, 0.1], [0.8, 0.05]
        for name, pair in (('slow+slow', (S, S)), ('average+average', (A, A)), ('quick+quick', (Q, Q)), ('quick+slow', (Q, S))):
            for _ in range(3):
                if time.time() - began > 540: break
                page.goto(f'{BASE}/{game}/?test'); page.wait_for_timeout(700)
                print(name, page.evaluate(MATCH, [H, *pair]), flush=True)
    g.browser.close()
report()
