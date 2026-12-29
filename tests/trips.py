"""The beach and night market days: morning, lesson, the open stall played by a bot, and the report."""
import sys
from v8ui_checks import BROKEN, CUT
import os
from base5 import *
SIZE = os.environ.get('SIZE', 'pad')

bad = []
up = dict(MAXUP, **{k: 1 for k in THINGS})
seen = dict(SEEN, pick=True, party=True, dish=True, gift=True, truck=True, rent=True, taxes=True, jar=True, unicorn=True, rare=True)
PLAY = 'id => { const v = __game.view; const sw = TRIPS.swipe(v.shop, id, v); if (id.startsWith("cook") && sw) sw.go(); v.shop.act(id); v.handle(v.shop.drain()); }'
STATE = "() => ({ closed: !__game.view || __game.view.shop.closed, want: __game.view && !__game.view.frozen && __game.view.shop.hint() })"
ITEMS = "() => __game.view ? __game.view.shop.slots.flatMap(c => c ? c.items.map(it => { it.id = it.id || Math.random(); return [it.id, it.want, !!it.done]; }) : []) : []"
only = sys.argv[1:] or ['beach1', 'beach2', 'beach3', 'night1', 'night2', 'night3', 'truck1']

with sync_playwright() as p:
    g = Game(p); page = g.page
    if SIZE == 'phone': page.set_viewport_size({'width': 430, 'height': 932})

    def look(name, wait=500):
        page.wait_for_timeout(wait)
        page.screenshot(path=str(shots / f'trip_{SIZE}_{name}.png'))
        bad.extend(f'{name}: missing {x}' for x in page.evaluate(BROKEN))
        bad.extend(f'{name}: cut off {x}' for x in page.evaluate(CUT))

    for key in only:
        kind, stage = key[:-1], int(key[-1])
        at = dict(truck=9, beach=9, night=9); at[kind] = 1
        g.load(None)
        stars = page.evaluate('CONFIG.levels[24] + 2')
        had = {f'{kind}{n}': True for n in range(1, stage)}
        if kind == 'truck': had = {}
        seen['truck'] = kind != 'truck'
        g.load(save_at(25, up=up, day=41, rosyFix=0, stars=stars, seen=dict(seen, **had), been={kind: stage - 1}, tripAt=at, cards={kind: 2}))
        look(f'{key}_hub', 900)
        got = page.evaluate('() => { const t = Career.today(CONFIG, __game.save); return [t.trip, t.visitors]; }')
        if got[0] != kind: bad.append(f'{key}: the day is {got}'); continue
        g.tap('[data-open]', 900)
        for _ in range(4):                                   # any other news first
            if page.locator('.card [data-ok]').count(): break
            page.wait_for_timeout(500)
        look(f'{key}_card'); g.tap('[data-ok]', 900); look(f'{key}_try')
        for _ in range(200):
            if not page.evaluate('() => !!__game.view'): break
            st = page.evaluate(STATE)
            if st['want']: page.evaluate(PLAY, st['want'])
            page.evaluate('__game.advance(0.4)'); page.wait_for_timeout(30)
        else:
            bad.append(f'{key}: the practice never finished'); look(f'{key}_stuck'); continue
        page.wait_for_timeout(3500)
        if not page.evaluate('() => !!__game.view && !__game.view.shop.practice'):
            look(f'{key}_after')
            if page.locator('[data-open]').count(): g.tap('[data-open]', 900)
        items = {}
        page.evaluate('() => { __game.view.shop.chests = 9; }')
        for i in range(1800):
            st = page.evaluate(STATE)
            if st['closed']: break
            if st['want']: page.evaluate(PLAY, st['want'])
            page.evaluate('__game.advance(0.4)'); page.wait_for_timeout(5)
            for ident, want, done in page.evaluate(ITEMS):
                items[ident] = [want, done or items.get(ident, [0, False])[1]]
            if page.locator('.meet [data-ok]').count(): g.tap('.meet [data-ok]', 100)
            if i == 40: look(f'{key}_open', 900)
            if i == 120: look(f'{key}_busy', 900)
        else:
            bad.append(f'{key}: the day never closed'); look(f'{key}_stuck')
            print(page.evaluate('() => { const s = __game.view.shop; return JSON.stringify({hint: s.hint(), hand: s.hand, plates: s.plates, cups: s.cups, cookers: s.cookers, slots: s.slots.map(c => c && c.items.map(i => [i.want, i.done, i.out])), frozen: __game.view.frozen}); }'))
        tally = {}
        for want, done in items.values():
            form = want if want.startswith(('waffle', 'lemon+', 'cocoa+')) else want.split('+')[0]
            x = tally.setdefault(form, [0, 0]); x[0] += 1; x[1] += done
        stats = page.evaluate('() => __game.day ? [__game.day.stats.served, __game.day.stats.missed, __game.day.plan.length] : null')
        print(key, 'visitors', got[1], '| served, missed, people', stats, '|', {k: f'{v[1]}/{v[0]}' for k, v in sorted(tally.items())})
        page.wait_for_timeout(2500)
        for _ in range(4):
            if page.locator('.banker').count(): g.tap('.banker', 2500); break
            page.wait_for_timeout(1500)
        look(f'{key}_report', 6000)
        after = page.evaluate('() => [__game.save.day, __game.save.been, __game.save.cards]')
        print(key, 'saved', after)
    g.browser.close()

print('problems:', bad[:14] or 'none')
report()
