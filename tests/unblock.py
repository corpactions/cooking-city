"""Old screen tests use saves from before newer one-time screens (rent, invent a dish, pick a day).
   Before they tap the shop buttons, close whatever new screen is in the way."""
import runpy, sys
from playwright.sync_api import Locator
_tap = Locator.tap
def tap(self, *a, **k):
    text = str(self)
    if any(x in text for x in ('data-open', 'data-settings', 'data-road', 'data-stickers', 'data-shop')):
        page = self.page
        for _ in range(10):
            if self.count() and self.first.is_visible(): break
            for sel in ('[data-ok]', '[data-keep]', '[data-take]', '[data-thanks]', '[data-onward]', '[data-anyway]'):
                if page.locator(sel).count():
                    _tap(page.locator(sel).first, force=True); break
            page.wait_for_timeout(700)
        if not (self.count() and self.first.is_visible()):
            print('BLOCKED for', text[-60:], page.evaluate("() => [...document.querySelectorAll('button')].map(x => x.outerHTML.slice(0, 45))")[:12])
    return _tap(self, *a, **k)
Locator.tap = tap
if __name__ == '__main__':
    sys.argv = sys.argv[1:]; runpy.run_path(sys.argv[0], run_name='__main__')
