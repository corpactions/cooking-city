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

people = json.loads((root / 'js' / 'crowd.js').read_text().split('root.CROWD = ')[1].split(';\n')[0])['people'] + ['banker']
extra = ['unicorn', 'unicorn_happy']


def fresh(src, made):                 # already converted since it was last rendered
    return made.exists() and made.stat().st_mtime >= src.stat().st_mtime


names = [p + m for p in people for m in ('', '_happy', '_impatient', '_angry', '_sad')]
names += extra
# the pieces of the centre stage, each with where it sits around its own middle
stage = sorted(out.glob('s_*.json'))
if stage:
    boxes = {p.stem: json.loads(p.read_text()) for p in stage}
    (root / 'js' / 'stage.js').write_text('/* Written by tools/build.py. */\nwindow.STAGE = ' + json.dumps(boxes) + ';\n')
    for n in boxes:
        if fresh(out / f'{n}.png', assets / f'{n}.webp'):
            continue
        im = Image.open(out / f'{n}.png').convert('RGBA')
        im.putalpha(im.getchannel('A').point(lambda v: max(0, v - 34) * 255 // 221))   # the faint wash of the shadow floor
        im.save(assets / f'{n}.webp', 'WEBP', quality=88, method=6)
names += ['raw', 'bubbles', 'pancake', 'dark', 'burnt',
          'pancake_plate', 'plate_cream', 'glass_empty', 'lemonade', 'cream', 'batter', 'jug', 'griddle', 'bin',
          'coin', 'cushion', 'bg_wall', 'counter', 'logo']
# days 2 to 6
names += ['p_' + b + t for b in ('pancake', 'waffle') for t in ('', '_cream', '_berry', '_blue', '_choc', '_cream_berry',
          '_cream_blue', '_cream_choc', '_berry_blue', '_berry_choc', '_blue_choc')]
moods = ('', '_happy', '_perk', '_cover', '_nap')
VISITORS = 'mixup robot turtle pirate dragon popstar astronaut ghost queen magician dino alien snowman hero fairy beekeeper clockman painter mermaid'.split()
names += [p + m for p in VISITORS for m in ('', '_happy', '_impatient', '_angry', '_sad')]
names += ['bed4', 'bed5', 'bed6', 'bed7', 'bed8', 'toy_carrot', 'toy_teddy', 'toy_rope', 'jukebox', 'tipjar', 'aquarium', 'balloons',
          'register', 'clover']
names += [a + t for a in ('art_', 'plant_', 'bg_wall_', 'counter_') for t in ('candy', 'space', 'jungle')]
names += ['p_' + b + '_' + t for b in ('pancake', 'waffle') for t in ('banana', 'sprinkle', 'cream_banana', 'cream_sprinkle', 'berry_banana',
          'berry_sprinkle', 'blue_banana', 'blue_sprinkle', 'choc_banana', 'choc_sprinkle', 'banana_sprinkle')]
worn = {'hat': 'party chef wizard crown flowers sunhat pirate horn tiara cowboy propeller', 'glasses': 'round hearts stars shades', 'bow': 'pink daisy rainbow tie',
        'back': 'cape wings', 'paws': 'socks boots'}
names += ['pet_' + f + m for f in ('gold', 'cocoa', 'snow', 'berry', 'lilac', 'mint', 'sky') for m in moods]
names += [f'wear_{s}_{k}{m}' for s, ks in worn.items() for k in ks.split() for m in moods]
for old in [*assets.glob('rosy*.webp'), *assets.glob('wear_back_pack*.webp')]:
    old.unlink()
names += ['strawberries', 'waffle', 'iron_open', 'iron_filled', 'iron_closed', 'blue_bowl', 'choc_bowl', 'cocoa', 'mug_empty',
          'cocoa_pot', 'clock', 'warmer', 'fridge', 'sofa', 'seat', 'radio', 'bed1', 'bed2', 'bed3', 'toy_ball', 'toy_bone',
          'toy_duck', 'art_rainbow', 'art_beach', 'plant_rainbow', 'plant_beach', 'bg_wall_rainbow', 'bg_wall_beach',
          'counter_rainbow', 'counter_beach']
for old in ('pancake_plate', 'plate_cream', 'raw', 'bubbles', 'pancake', 'dark', 'burnt', 'glass_empty', 'lemonade', 'cream',
            'batter', 'jug', 'griddle', 'bin', 'strawberries', 'iron_open', 'iron_filled', 'iron_closed', 'blue_bowl',
            'choc_bowl', 'cocoa', 'mug_empty', 'cocoa_pot'):          # replaced by the p_ pictures and the 3D counter
    names.remove(old)
    (assets / f'{old}.webp').unlink(missing_ok=True)

if out.exists():
    for n in names:
        if not fresh(out / f'{n}.png', assets / f'{n}.webp'):
            Image.open(out / f'{n}.png').save(assets / f'{n}.webp', 'WEBP', quality=86, method=6)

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
files += [f'js/{n}.js' for n in ('config', 'text', 'crowd', 'visitors', 'stage', 'logic', 'career', 'audio', 'view', 'main')]
files += sorted('assets/' + p.name for p in assets.glob('*.webp'))
files += ['icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png']
digest = hashlib.sha256()
for f in files[1:]:
    digest.update((root / f).read_bytes())
version = digest.hexdigest()[:12]

(root / 'sw.js').write_text(f"""/* Written by tools/build.py. Keeps the whole game on the iPad so it works without internet.
   A new version downloads quietly; the game then offers an Update button. The save is not touched. */
const CACHE = 'cooking-city-{version}';
const FILES = {json.dumps(files)};
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {{ cache: 'reload' }}))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cooking-city-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('message', e => {{ if (e.data === 'update') self.skipWaiting(); }});
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, {{ ignoreSearch: true }})).then(hit => hit || fetch(e.request)));
}});
""", encoding='utf-8')

size = sum((root / f).stat().st_size for f in files[1:])
print(f'{len(files)} files, {size / 1e6:.2f} MB, cache {version}')
