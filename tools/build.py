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
names += ['raw', 'bubbles', 'pancake', 'dark', 'burnt',
          'pancake_plate', 'plate_cream', 'glass_empty', 'lemonade', 'cream', 'batter', 'jug', 'griddle', 'bin',
          'coin', 'cushion', 'bg_wall', 'counter', 'logo']
# days 2 to 6
names += ['p_' + b + t for b in ('pancake', 'waffle') for t in ('', '_cream', '_berry', '_blue', '_choc', '_cream_berry',
          '_cream_blue', '_cream_choc', '_berry_blue', '_berry_choc', '_blue_choc')]
moods = ('', '_happy', '_perk', '_cover', '_nap')
worn = {'hat': 'party chef wizard crown flowers sunhat', 'glasses': 'round hearts stars', 'bow': 'pink daisy',
        'back': 'cape wings', 'paws': 'socks boots'}
names += ['pet_' + f + m for f in ('gold', 'cocoa', 'snow', 'berry', 'lilac') for m in moods]
names += [f'wear_{s}_{k}{m}' for s, ks in worn.items() for k in ks.split() for m in moods]
for old in [*assets.glob('rosy*.webp'), *assets.glob('wear_back_pack*.webp')]:
    old.unlink()
names += ['strawberries', 'waffle', 'iron_open', 'iron_filled', 'iron_closed', 'blue_bowl', 'choc_bowl', 'cocoa', 'mug_empty',
          'cocoa_pot', 'clock', 'warmer', 'fridge', 'sofa', 'seat', 'radio', 'bed1', 'bed2', 'bed3', 'toy_ball', 'toy_bone',
          'toy_duck', 'art_rainbow', 'art_beach', 'plant_rainbow', 'plant_beach', 'bg_wall_rainbow', 'bg_wall_beach',
          'counter_rainbow', 'counter_beach']
for old in ('pancake_plate', 'plate_cream'):          # replaced by the p_ pictures
    names.remove(old)
    (assets / f'{old}.webp').unlink(missing_ok=True)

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
    for n, height, x, y in (('logo', 420, 40, 40), ('pet_gold_happy', 500, 770, 130), ('stack', 0, 0, 0)):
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
files += [f'js/{n}.js' for n in ('config', 'text', 'logic', 'career', 'audio', 'view', 'main')]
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
