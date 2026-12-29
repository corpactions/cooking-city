"""Plays whole days by tapping, from the levels where the Version 8 things appear.   python tests/late.py"""
import json, sys
from base5 import *

src = (root / 'tests' / 'play.py').read_text(encoding='utf-8').split('with sync_playwright() as p:')[0]
ns = {'__file__': str(root / 'tests' / 'play.py'), '__name__': 'play'}
exec(compile(src, 'play.py', 'exec'), ns)
Player, problems = ns['Player'], ns['problems']
fresh = {k: v for k, v in SEEN.items() if k not in ('pick', 'party', 'dish')}
made = {}
with sync_playwright() as p:
    g = Game(p); page = g.page
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    for level, day, days in ((11, 30, 5), (14, 37, 8), (16, 51, 8), (29, 61, 6)) if len(sys.argv) < 2 else ((int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])),):
        up = dict(spot=2, irons=2, taps=1, cocoa=1, plates=3) if level < 20 else MAXUP
        g.load(save_at(level, up=up, day=day, daysPlayed=day - 1, seen=fresh if level < 29 else SEEN, coins=3000))
        player = Player(page, f'late{level}')
        try:
            player.go(day + days)
        except Exception as e:
            problems.append(f'late{level}: {type(e).__name__} {str(e)[:300]}')
            page.screenshot(path=str(shots / f'late{level}_stuck.png'))
        s = page.evaluate('__game.save')
        print('level', level, '| reached day', s['day'], '| coins', s['coins'], '| level now', page.evaluate('Career.levelOf(CONFIG, __game.save)'),
              '| dish', s.get('dish'), '| picked', s.get('pick'), '| recipes', len(s.get('made', {})), '| trophies', list(s['trophies']), flush=True)
    kinds = sorted(set(x.split(': ', 1)[1] for x in problems if ': ' in x))
    print('layout notes', len(problems))
    for k in kinds:
        if not k.startswith(('overlap customer', 'overflows wearables', 'small ')): print('  ', k[:160])
    report()
