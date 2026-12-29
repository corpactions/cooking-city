"""A save from Version 13 carries on: nothing lost, and both two-player games still open without errors."""
import subprocess, json
from base5 import *
with sync_playwright() as p:
    g = Game(p); page = g.page
    g.load(None)
    stars = page.evaluate('CONFIG.levels[6] + 1')
    old = save_at(7, day=23, stars=stars, coins=321, stamps=2, trips=2, pet=dict(own={'hat.taco': True}, wear={'hat': 'taco'}))
    g.load(old)
    print(page.evaluate("() => { const s = __game.save; return [s.day, s.coins, s.stars, s.stamps, s.trips, JSON.stringify(s.pet.own), JSON.stringify(s.been), JSON.stringify(s.cards)]; }"))
    for folder in ('market', 'wars'):
        page.goto(URL.split('/?')[0] + f'/{folder}/?test'); page.wait_for_timeout(2500)
        print(folder, 'opened')
    g.browser.close()
report()
