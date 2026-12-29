"""The main menu as the player uses it (without ?test): story goes straight to the shop, and there is a way back."""
import json
from base5 import *
BASE = URL.split('/?')[0]
seen = dict(SEEN, pick=True, party=True, dish=True, gift=True, truck=True, rent=True, taxes=True, jar=True, unicorn=True, rare=True, book=True)
where = """() => ({ menu: !!document.getElementById('home'), screen: (document.querySelector('#stage .screen') || {}).className || (document.querySelector('.board') ? 'playing' : ''),
  chip: document.querySelectorAll('.tohome').length })"""
with sync_playwright() as p:
    browser = p.webkit.launch(); errs = []
    for w, h in ((768, 1024), (390, 844)):
        page = browser.new_context(viewport={'width': w, 'height': h}, has_touch=True, service_workers='block').new_page()
        page.on('pageerror', lambda e: errs.append(str(e)))
        def step(name, sel=None, wait=900):
            if sel: page.locator(sel).first.tap(); page.wait_for_timeout(wait)
            print(w, name, page.evaluate(where)); page.screenshot(path=str(shots / f'home_{w}_{name}.png'))
        page.goto(BASE + '/index.html'); page.wait_for_timeout(1200)
        if page.locator('[data-here]').count() and not page.locator('#home').count(): page.locator('[data-here]').tap()
        step('new_menu'); step('new_story', '.hcard.story')
        stars = page.evaluate('CONFIG.levels[14]')
        page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(save_at(15, day=21, stars=stars, seen=seen)))
        page.reload(); page.wait_for_timeout(1500)
        step('menu'); step('pick', '.hcard.story', 1800); step('hub', '[data-take]', 1800); step('back', '.tohome'); step('hub_again', '.hcard.story')
        step('shop', '[data-shop]')
    browser.close()
print('errors:', errs[:5] or 'none')
