import sys
# The scrutiny pass. Every screen and state, at both iPad sizes: pictures saved for looking at, plus
# measured checks: text too close to its box edge, spilling text, small or covered or off-screen buttons,
# missing pictures, and characters drawn over the shop sign, goal box or counter.
import re
exec(open(__file__.replace('audit.py', 'friends.py'), encoding='utf-8').read().split("with sync_playwright() as p:")[0])
CHECKS = re.search(r'CHECKS = """(.*?)"""', (root / 'tests' / 'play.py').read_text(encoding='utf-8'), re.S).group(1)

SPACING = """() => { const out = [], stage = document.getElementById('stage').getBoundingClientRect(), k = stage.width / 768;
  const boxed = e => { const c = getComputedStyle(e); return (parseFloat(c.borderTopWidth) > 0 && c.borderTopColor !== 'rgba(0, 0, 0, 0)')
    || (c.backgroundColor !== 'rgba(0, 0, 0, 0)') || c.backgroundImage.includes('gradient'); };
  const walker = document.createTreeWalker(document.getElementById('stage'), NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const words = n.textContent.trim(); if (!words) continue;
    let e = n.parentElement; if (!e || getComputedStyle(e).visibility === 'hidden' || !e.getClientRects().length) continue;
    let box = e; while (box && box.id !== 'stage' && !boxed(box)) box = box.parentElement;
    if (!box || box.id === 'stage' || box.classList.contains('screen') || box.classList.contains('backdrop')) continue;
    if (box.closest('.party, .float')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const t = range.getBoundingClientRect(), b = box.getBoundingClientRect(); if (!t.width) continue;
    const side = Math.min(t.left - b.left, b.right - t.right) / k, topBottom = Math.min(t.top - b.top, b.bottom - t.bottom) / k;
    const min = box.classList.contains('stock') ? 3 : 9;
    if (side < min) out.push('tight sides ' + Math.round(side) + 'px "' + words.slice(0, 24) + '" in .' + box.className);
    if (topBottom < -1) out.push('text outside top/bottom ' + Math.round(topBottom) + ' "' + words.slice(0, 24) + '" in .' + box.className);
  }
  // nothing on the shop floor may sit on top of the sign or the goal box
  document.querySelectorAll('.sign, .goalchip').forEach(s => { const r = s.getBoundingClientRect(); if (!r.width) return;
    for (const fx of [0.08, 0.3, 0.5, 0.7, 0.92]) { const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height / 2);
      if (hit && hit.closest('.person')) out.push('character over ' + s.className); } });
  // a card must be wholly on screen
  document.querySelectorAll('.sheet').forEach(c => { const r = c.getBoundingClientRect(); if (r.width && (r.bottom > stage.bottom - 3 * k || r.top < stage.top - 1)) out.push('card runs off the screen ' + c.className); });
  // speech bubbles must not touch one another
  const said = [...document.querySelectorAll('.customer .say')].filter(e => e.textContent && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length).map(e => e.getBoundingClientRect());
  said.forEach((a, i) => said.slice(i + 1).forEach(b => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > -4 * k && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)) out.push('speech bubbles touch'); }));
  return out; }"""

found = {}
def note(name, page):
    page.screenshot(path=str(shots / f'a_{name}.png'))
    for p in set(page.evaluate(CHECKS) + page.evaluate(SPACING)):
        found.setdefault(re.sub(r'\d+px ', '', p), []).append(name)

stock = dict(batter=90, cream=40, berry=40, blue=40, choc=40, banana=40, sprinkle=40, lemon=60, cocoa=60)
full = dict(save, day=14, stock=stock)
new = dict(v=1, season=5, lv=2, coins=0, stars=0, day=1, daysPlayed=0, name='', named=False, seen={}, up={}, pet=dict(own={}, wear={}),
           owned={}, use={}, stock={}, age={}, history=[], spent=0, pin='', muted=True, color='#d94f45', bestKept=0)
long = dict(full, name='The Very Best Cafe', coins=99999, stars=2000, day=128, trophies=dict(save['trophies'], **{'30': 1}))

with sync_playwright() as p:
    browser = p.webkit.launch()
    for w, h in [s for s in ((768, 1024), (810, 1080)) if len(sys.argv) < 2 or str(s[0]) in sys.argv[1:]]:
        page = browser.new_context(viewport={'width': w, 'height': h}, has_touch=True, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL)
        def load(data):
            page.evaluate('s => localStorage.setItem("cookingcity.save", s)', json.dumps(data))
            page.reload(); page.wait_for_load_state('networkidle')
        def tap(s, wait=550):
            if s == '[data-open]':                   # a moving day, a rival or a lesson may come first
                for _ in range(4):
                    if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(900)
            page.locator(s).first.tap(force=True); page.wait_for_timeout(wait)
            if s == '[data-open]' and page.locator('[data-anyway]').count(): page.locator('[data-anyway]').tap(force=True); page.wait_for_timeout(900)
        def has(s): return page.locator(s).count()

        load(new); note(f'{w}_title', page); tap('[data-play]')
        for i in range(6):
            note(f'{w}_first{i}', page)
            if has('input'): page.locator('input').fill('My Shop'); tap('[data-go]')
            elif has('[data-ok]'): tap('[data-ok]', 900)
            else: break
        for label, data in (('full', full), ('long', long)):
            load(data); note(f'{w}_{label}_title', page); tap('[data-play]', 3400); note(f'{w}_{label}_hub', page)
            tap('[data-road]', 9000); note(f'{w}_{label}_road', page); tap('[data-onward]')
            load(dict(data, box=True)); tap('[data-play]', 3400); note(f'{w}_{label}_present', page); page.wait_for_timeout(700); [(page.locator('.chestover').tap(force=True), page.wait_for_timeout(350)) for _ in range(5) if not page.locator('.chestover.open').count()]; page.wait_for_timeout(2500); note(f'{w}_{label}_opened', page); tap('[data-thanks]')
            tap('[data-settings]'); note(f'{w}_{label}_settings', page)
            bx = page.locator('.ver').bounding_box(); page.mouse.move(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2)
            page.mouse.down(); page.wait_for_timeout(8300); page.mouse.up(); page.wait_for_timeout(400); note(f'{w}_{label}_tools', page)
            tap('[data-close]'); tap('[data-close]')
            tap('[data-stickers]'); note(f'{w}_{label}_stickers', page)
            tap('[data-friend="robot"]'); note(f'{w}_{label}_sticker1', page); tap('[data-done]')
            tap('[data-food]'); note(f'{w}_{label}_food', page); tap('[data-pickme]'); note(f'{w}_{label}_picked', page); tap('[data-done]') if has('[data-done]') else tap('[data-clear]')
            if has('[data-done]'): tap('[data-done]')
        load(full); tap('[data-play]', 3400)
        tap('[data-shop]')
        for i in range(8):
            note(f'{w}_kitchen{i}', page)
            if not has('.item .buy:not(.short)'): break
            tap('.item .buy:not(.short)', 1800)
        tap('[data-tab="rosy"]')
        for cat in ('fur', 'hat', 'glasses', 'bow', 'back', 'paws', 'bed', 'toy', 'trick'):
            tap(f'[data-cat="{cat}"]'); free = page.locator('.wearable:not(.mine)')
            if free.count(): free.first.tap(force=True); page.wait_for_timeout(700)
            note(f'{w}_rosy_{cat}', page)
        tap('[data-done]')
        tap('[data-deco]'); note(f'{w}_deco', page)
        for spot in ('wall', 'counter', 'art', 'plant', 'lights', 'rosy'):
            if not has(f'[data-spot="{spot}"]'): continue
            tap(f'[data-spot="{spot}"]'); note(f'{w}_deco_{spot}', page)
            if spot == 'rosy' and has('[data-cat]'): break
        if has('[data-done]'): tap('[data-done]')
        for theme in ('rainbow', 'beach', 'candy', 'space', 'jungle'):
            use = dict(wall=theme, counter=theme, art=theme, plant=theme, lights=theme)
            load(dict(full, use=use, owned={f'{k}.{theme}': True for k in use}))
            tap('[data-play]', 3400); note(f'{w}_{theme}_hub', page)
            for _ in range(6):
                if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
            tap('[data-open]', 900)
            for _ in range(16): page.evaluate(STEP); page.evaluate('__game.advance(0.5)'); page.wait_for_timeout(80)
            page.wait_for_timeout(1200); note(f'{w}_{theme}_day', page)
        # saving up for something: the extra card must not push anything off the screen
        for label, coins in (('poor', 11), ('rich', 99999)):
            load(dict(save, day=5, stars=40, coins=coins, up={}, pet=dict(own={}, wear={}), stock=stock))
            tap('[data-play]', 3400); tap('[data-shop]')
            if has('[data-pin]'): tap('[data-pin]')
            note(f'{w}_{label}_save_kitchen', page)
            tap('[data-tab="rosy"]')
            for cat in ('fur', 'hat', 'glasses', 'bow', 'back', 'paws', 'bed', 'toy', 'trick'):
                tap(f'[data-cat="{cat}"]'); free = page.locator('.wearable:not(.mine)')
                if free.count(): free.first.tap(force=True); page.wait_for_timeout(700)
                if cat == 'fur' and has('[data-pin]'): tap('[data-pin]')
                note(f'{w}_{label}_save_rosy_{cat}', page)
            tap('[data-tab="kitchen"]'); note(f'{w}_{label}_save_kitchen2', page); tap('[data-done]'); note(f'{w}_{label}_save_hub', page)
        # every level's counter
        size = page.viewport_size
        page.context.close(); page = browser.new_context(viewport=size, has_touch=True, service_workers='block').new_page()
        page.on('pageerror', lambda e: errors.append(str(e))); page.goto(URL)
        for lv, stars in enumerate(page.evaluate('CONFIG.levels'), 1):
            up = dict(spot=min(3, lv // 3), irons=min(4, max(0, lv - 3) // 2), taps=int(lv >= 8), cocoa=(int(lv >= 6) + int(lv >= 10)), plates=min(2, lv // 4))
            load(dict(save, stars=stars, day=2 + lv * 2, up=up, pet=dict(own={}, wear={}), stock=stock, seen=dict(seen)))
            tap('[data-play]', 900)
            for _ in range(6):
                if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
            tap('[data-open]', 1500)
            for _ in range(12): page.evaluate(STEP); page.evaluate('__game.advance(0.6)'); page.wait_for_timeout(60)
            page.wait_for_timeout(1000); note(f'{w}_level{lv}', page)
        # a full day: pause, help, four waiting, long speech, closing
        load(full); tap('[data-play]', 900)
        for _ in range(6):
            if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
        tap('[data-open]', 1200)
        page.evaluate("""() => { const v = __game.view, s = v.shop; s.plan.length = s.next; s.slots.fill(null);
          for (const [who, want] of [['n101', ['pancake+cream+berry', 'lemon', 'cocoa']], ['queen', ['waffle+choc+banana', 'lemon+blue']], ['alien', ['pancake', 'pancake', 'pancake']], ['banker', ['waffle+cream+sprinkle']]]) { s.plan.push({ at: s.t, who, want }); s.arrive(); } v.handle(s.drain()); }""")
        page.wait_for_timeout(3200); note(f'{w}_busy', page)
        for i in range(4):
            page.evaluate("i => { __game.view.say(i, 'What did the big flower say to the little one? Hi, bud!', 9); }", i)
        page.wait_for_timeout(500); note(f'{w}_talk', page)
        tap('[data-id="pause"]'); note(f'{w}_pause', page); tap('[data-resume]', 2600)
        tap('[data-id="help"]'); note(f'{w}_help', page)
        for i in range(8): tap('[data-next]', 250); note(f'{w}_help{i}', page)
        tap('[data-close]'); page.goto(URL + ('' if 'test' in URL else '?test&notips')); load(full); tap('[data-play]', 3400)
        for _ in range(6):
            if page.locator('[data-ok], [data-keep]').count(): page.locator('[data-ok], [data-keep]').first.tap(force=True); page.wait_for_timeout(600)
        tap('[data-open]', 1500)
        page.evaluate('__game.advance(900)'); page.wait_for_timeout(6000); note(f'{w}_closing', page)
        tap('[data-next]', 9000); note(f'{w}_after_road', page); tap('[data-onward]')
        if has('.screen.present'): note(f'{w}_after_present', page)
    print('errors:', errors or 'none', '| missing:', sorted(broken) or 'none')
    for k, v in sorted(found.items()):
        print(len(v), 'x', k, '|', ', '.join(v[:4]))
    browser.close()
server.shutdown()
