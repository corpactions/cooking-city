"""Turns the renders into the game's pictures and icons, then writes the offline file list.

    python tools/build.py [icon_sky|icon_sun|icon_berry]  (default: icon_berry)
"""
import re, hashlib
import json
import pathlib
import sys

from PIL import Image, ImageFilter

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
names += ['rival_' + r + m for r in ('waffle', 'berry', 'scoop', 'muffin', 'smoothie') for m in ('', '_happy', '_sad')]
names += ['boss', 'boss_happy', 'boss_angry', 'boss_sad']
names += ['counter_stand', 'counter_fair']
# the thirteen rooms, softened so that faces and orders stand out in front of them
menu = json.loads((root / 'art' / 'menu.json').read_text())
for src in sorted(out.glob('room_*.png')):
    theme = src.stem[len('room_'):]
    made = assets / ('bg_wall.webp' if theme == 'cozy' else f'bg_wall_{theme}.webp')
    if theme not in ('a', 'b', 'c') and not fresh(src, made):
        Image.open(src).convert('RGB').filter(ImageFilter.GaussianBlur(6.4)).save(made, 'WEBP', quality=84, method=6)
if (out / 'shelf_oak.png').exists() and not fresh(out / 'shelf_oak.png', assets / 'shelf.webp'):
    Image.open(out / 'shelf_oak.png').save(assets / 'shelf.webp', 'WEBP', quality=88, method=6)
# the kitchen: tools and worktops keep their names, and every dish on the menu is p_<its id>
dishes = {'p_' + i.replace('+', '_') for i in menu} | {'p_melt'}
kitchen = {}
for src in sorted(out.glob('k_*.json')):
    n = src.stem
    if n.startswith('k_dish_') or (n.startswith('k_cup_') and n != 'k_cupbase'):     # drafts
        continue
    made = n[2:] if n.startswith('k_p_') else n
    if n.startswith('k_p_') and made not in dishes:
        continue
    kitchen[made] = json.loads(src.read_text())
    if not fresh(out / f'{n}.png', assets / f'{made}.webp'):
        Image.open(out / f'{n}.png').save(assets / f'{made}.webp', 'WEBP', quality=86, method=6)
missing = dishes - set(kitchen)
assert not missing, f'no picture for {sorted(missing)}'
for old in assets.glob('p_*.webp'):
    if old.stem not in kitchen:
        old.unlink()

# the pieces of the counter, each with where it sits around its own middle
stage = sorted(out.glob('s_chest_*.json'))          # the rest of the old counter has gone
if stage:
    boxes = {p.stem: json.loads(p.read_text()) for p in stage}
    boxes.update(kitchen)
    for old in assets.glob('s_*.webp'):
        if old.stem not in boxes:
            old.unlink()
    (root / 'js' / 'stage.js').write_text('/* Written by tools/build.py. */\nwindow.STAGE = ' + json.dumps(boxes) + ';\n')
    for n in boxes:
        if n in kitchen:
            continue
        if fresh(out / f'{n}.png', assets / f'{n}.webp'):
            continue
        im = Image.open(out / f'{n}.png').convert('RGBA')
        im.putalpha(im.getchannel('A').point(lambda v: max(0, v - 34) * 255 // 221))   # the faint wash of the shadow floor
        im.save(assets / f'{n}.webp', 'WEBP', quality=88, method=6)
names += ['raw', 'bubbles', 'pancake', 'dark', 'burnt',
          'pancake_plate', 'plate_cream', 'glass_empty', 'lemonade', 'cream', 'batter', 'jug', 'griddle', 'bin',
          'coin', 'cushion', 'counter', 'logo']
# days 2 to 6
moods = ('', '_happy', '_perk', '_cover', '_nap')
VISITORS = 'mixup robot turtle pirate dragon popstar astronaut ghost queen magician dino alien snowman hero fairy beekeeper clockman painter mermaid'.split()
names += [p + m for p in VISITORS for m in ('', '_happy', '_impatient', '_angry', '_sad')]
names += ['bed4', 'bed5', 'bed6', 'bed7', 'bed8', 'toy_carrot', 'toy_teddy', 'toy_rope', 'jukebox', 'tipjar', 'aquarium', 'balloons',
          'register', 'clover']
names += [a + t for a in ('art_', 'plant_', 'counter_') for t in ('candy', 'space', 'jungle', 'winter', 'ocean', 'farm', 'castle', 'sakura')]
names += ['bed_pancake', 'bed_teacup', 'toy_waffle', 'toy_penguin', 'shelf_lanterns', 'shelf_whisk', 'shelf_frame', 'shelf_cake']
names += ['pour_juice', 'pour_cocoa', 'pour_milk', 'pour_soda', 'pour_lemonade', 'truck']
if (out / 'dill_bust.png').exists() and not fresh(out / 'dill_bust.png', assets / 'dill_face.webp'):     # his round badge: head and hat
    im = Image.open(out / 'dill_bust.png').convert('RGBA')
    im = im.crop(im.getbbox())
    side = int(im.width * 1.5)
    square = Image.new('RGBA', (side, side))
    square.alpha_composite(im, (side // 2 - im.width // 2, side // 2 - int(im.width * 0.77)))
    square.resize((240, 240), Image.LANCZOS).save(assets / 'dill_face.webp', 'WEBP', quality=90, method=6)
names += ['dill']
for n in 'fur hat glasses bow back apron paws'.split():     # the item alone, for the round buttons in Rosy's shop
    src, made = out / f'kind_{n}.png', assets / f'kind_{n}.webp'
    if src.exists() and not fresh(src, made):
        im = Image.open(src).convert('RGBA')
        im = im.crop(im.getbbox())
        im.thumbnail((160, 160), Image.LANCZOS)
        im.save(made, 'WEBP', quality=90, method=6)
names += ['city_' + n for n in ('lights', 'park', 'library', 'fountain', 'skyline')] + ['jar_%d' % i for i in range(4)]
names += ['piggy', 'goldbell', 'cookbook', 'eggtimer', 'mixer', 'juicer', 'popper', 'trophy']
worn = {'hat': 'taco cupcake surf lantern party chef wizard crown flowers sunhat pirate horn tiara cowboy propeller bunny viking headphones halo strawberry frog winter galaxy phoenix',
        'glasses': 'firework round hearts stars shades flower goggles pixel diamond', 'bow': 'pink daisy rainbow tie bee moon clover comet',
        'back': 'cape wings dragon partycape', 'paws': 'socks boots', 'apron': 'cook'}
names += ['pet_' + f + m for f in ('gold', 'cocoa', 'snow', 'berry', 'lilac', 'mint', 'sky', 'peach', 'midnight', 'cherry', 'teal', 'galaxy') for m in moods]
names += [f'wear_{s}_{k}{m}' for s, ks in worn.items() for k in ks.split() for m in moods]
for old in [*assets.glob('rosy*.webp'), *assets.glob('wear_back_pack*.webp')]:
    old.unlink()
names += ['strawberries', 'waffle', 'iron_open', 'iron_filled', 'iron_closed', 'blue_bowl', 'choc_bowl', 'cocoa', 'mug_empty',
          'cocoa_pot', 'clock', 'warmer', 'fridge', 'sofa', 'seat', 'radio', 'bed1', 'bed2', 'bed3', 'toy_ball', 'toy_bone',
          'toy_duck', 'art_rainbow', 'art_beach', 'plant_rainbow', 'plant_beach',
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

    choice = sys.argv[1] if len(sys.argv) > 1 else 'icon_city'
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

files = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'css/show.css']
files += [f'js/{n}.js' for n in ('config', 'text', 'crowd', 'visitors', 'menu', 'stage', 'trip_art', 'trips', 'logic', 'career', 'audio', 'show', 'view', 'main')]
files += sorted('assets/' + p.name for p in assets.glob('*.webp'))
named = {n for f in (root / 'js').glob('*.js') if f.name != 'stage.js' for n in re.findall(r"'((?:s|p|k|bg|art|toy|plant)_[a-z0-9_]*[a-z0-9])'", f.read_text(encoding='utf-8'))}
gone = sorted(n for n in named if not (assets / f'{n}.webp').exists())
if gone:
    print('pictures named in the code but not in assets:', gone)
frames = re.findall(r'@keyframes ([\w-]+)', (root / 'css' / 'style.css').read_text(encoding='utf-8'))
twice = sorted({n for n in frames if frames.count(n) > 1})
if twice:
    print('animation names used twice (the later one wins):', twice)
files += ['icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png']
files += ['home.js', 'home.css'] + sorted(p.relative_to(root).as_posix() for d in ('home', 'market', 'wars') for p in (root / d).rglob('*') if p.is_file())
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
