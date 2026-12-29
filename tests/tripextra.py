"""The screens a trip touches that the bot never visits, plus close looks at crowded bubbles."""
from v8ui_checks import BROKEN, CUT
from base5 import *
bad = []
seen = dict(SEEN, pick=True, party=True, dish=True, gift=True, truck=True, rent=True, taxes=True, jar=True, unicorn=True, rare=True, book=True,
            beach1=True, beach2=True, beach3=True, night1=True, night2=True, night3=True)
met = {k: 1 for k in ('crab', 'seal', 'parrot', 'surfmonkey', 'chefpanda', 'lanternfox', 'nightowl', 'moonbunny')}
with sync_playwright() as p:
    g = Game(p); page = g.page
    def look(name, wait=900):
        page.wait_for_timeout(wait)
        page.screenshot(path=str(shots / f'trip_x_{name}.png'))
        bad.extend(f'{name}: missing {x}' for x in page.evaluate(BROKEN))
        bad.extend(f'{name}: cut off {x}' for x in page.evaluate(CUT))
    g.load(None); stars = page.evaluate('CONFIG.levels[24] + 2')
    def start(**kw):
        g.load(save_at(25, day=41, stars=stars, seen=seen, met=met, **kw))
        page.wait_for_timeout(600)
        if not page.locator('[data-stickers]').count(): page.screenshot(path=str(shots / 'trip_x_where.png'))
    start(); g.tap('[data-stickers]'); look('stickers')
    page.evaluate("document.querySelector('.sheet').scrollTop = 9999"); look('stickers_end')
    page.locator('[data-friend="surfmonkey"]').tap(force=True); look('friend')
    start(); g.tap('[data-book]')
    for i in range(60):
        h = page.locator('.sheet h1').first.inner_text()
        if h in ('Beach stall', 'Tall cones', 'Slush floats', 'Night market', 'Tall steamers', 'Bubble tea'): look('book_' + h.replace(' ', '_'), 200)
        page.locator('[data-next]').first.tap(force=True); page.wait_for_timeout(90)
    for hat in ('surf', 'lantern'):
        start(pet=dict(own={'hat.' + hat: True}, wear={'hat': hat}))
        look('hub_' + hat)
        g.tap('[data-shop]'); g.tap('[data-tab="rosy"]'); look('shop_' + hat)
        page.evaluate("document.querySelector('[data-thing=" + hat + "]').scrollIntoView({block: 'center'})"); look('thumb_' + hat, 300)
    # the fullest bubbles: three things each
    for kind, wants in (('beach', ['waffle+van+straw+choco', 'lemon+choco', 'pancake+cream+berry+blue+choc']), ('night', ['waffle+three', 'cocoa+pop', 'pancake+cream+berry+blue+choc'])):
        start()
        page.evaluate("""([kind, wants]) => { TRIPS.skin(kind);
          const kit = Logic.kit(CONFIG, __game.save.up, {level: 25, trip: kind, tripStage: 3});
          const who = CROWD.people.slice(3, 7);
          const shop = new Logic.Shop(CONFIG, 2, {kit, practice: true, customers: [{at: 0.1, who: who[0], want: wants}]});
          shop.trip = kind; shop.plan = who.map((w, i) => ({at: 0.1 + i * 0.1, who: w, want: i % 2 ? wants : [wants[0]]}));
          shop.practice = false;
          const stage = document.querySelector('.board') ? document.querySelector('.board').parentNode : document.getElementById('stage');
          stage.innerHTML = '';
          const v = new ShopView(stage, shop, {shopName: '', muted: true, baseCoins: 0, baseStars: 0, look: {up: {}, wear: {}, toys: {}, tricks: {}}, onMenu() {}});
          for (let t = 0; t < 40; t++) { v.update(0.1); v.handle(shop.drain()); } }""", [kind, wants])
        page.wait_for_timeout(1500)
        page.screenshot(path=str(shots / f'trip_x_bubbles_{kind}.png'), clip=dict(x=0, y=120, width=768, height=340))
    g.browser.close()
print('problems:', bad[:14] or 'none')
report()
