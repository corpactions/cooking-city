"""Turns the renders into the game's pictures and icons, then writes the offline file list.

    python tools/build.py [icon_sky|icon_sun|icon_berry]  (default: icon_berry)
"""
import hashlib
import json
import pathlib
import sys

from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
out, assets, icons = root / 'art' / 'out', root / 'assets', root / 'icons'
assets.mkdir(exist_ok=True)
icons.mkdir(exist_ok=True)

people = ['grandma', 'boy', 'man', 'woman', 'girl', 'cat', 'banker']
names = [p + m for p in people for m in ('', '_happy', '_impatient')]
names += ['rosy', 'rosy_happy', 'rosy_perk', 'rosy_cover', 'rosy_nap', 'raw', 'bubbles', 'pancake', 'dark', 'burnt',
          'pancake_plate', 'plate_cream', 'glass_empty', 'lemonade', 'cream', 'batter', 'jug', 'griddle', 'bin',
          'coin', 'cushion', 'bg_wall', 'counter', 'logo']

if out.exists():
    for n in names:
        im = Image.open(out / f'{n}.png')
        im.save(assets / f'{n}.webp', 'WEBP', quality=86, method=6)

    choice = sys.argv[1] if len(sys.argv) > 1 else 'icon_berry'
    big = Image.open(out / f'{choice}.png').convert('RGB')
    for name, size in (('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)):
        big.resize((size, size), Image.LANCZOS).save(icons / f'{name}.png', optimize=True)

if out.exists():                                     # the picture a texted link shows
    card = Image.open(assets / 'bg_wall.webp').convert('RGBA').resize((1200, 812)).crop((0, 90, 1200, 720))
    for n, height, x, y in (('logo', 420, 40, 40), ('rosy_happy', 440, 800, 170), ('stack', 0, 0, 0)):
        if not height:
            continue
        im = Image.open(assets / f'{n}.webp').convert('RGBA')
        im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
        card.alpha_composite(im, (x, y))
    card.convert('RGB').save(icons / 'preview.jpg', quality=86)

manifest = {
    'name': 'Cooking City', 'short_name': 'Cooking City', 'start_url': './', 'scope': './',
    'display': 'standalone', 'background_color': '#3a2316', 'theme_color': '#3a2316',
    'icons': [{'src': f'icons/icon-{s}.png', 'sizes': f'{s}x{s}', 'type': 'image/png', 'purpose': 'any'} for s in (192, 512)],
}
(root / 'manifest.webmanifest').write_text(json.dumps(manifest, indent=2), encoding='utf-8')

files = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css']
files += [f'js/{n}.js' for n in ('config', 'text', 'logic', 'audio', 'view', 'main')]
files += sorted('assets/' + p.name for p in assets.glob('*.webp'))
files += ['icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png']
digest = hashlib.sha256()
for f in files[1:]:
    digest.update((root / f).read_bytes())
version = digest.hexdigest()[:12]

(root / 'sw.js').write_text(f"""/* Written by tools/build.py. Keeps the whole game on the iPad so it works without internet.
   A new version downloads quietly and is used the next time the game is opened. The save is not touched. */
const CACHE = 'cooking-city-{version}';
const FILES = {json.dumps(files)};
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {{ cache: 'reload' }}))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cooking-city-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, {{ ignoreSearch: true }})).then(hit => hit || fetch(e.request)));
}});
""", encoding='utf-8')

size = sum((root / f).stat().st_size for f in files[1:])
print(f'{len(files)} files, {size / 1e6:.2f} MB, cache {version}')
