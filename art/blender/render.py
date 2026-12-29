"""Render sprites:  blender -b -P render.py -- <outdir> <name[@mood]> ..."""
import math, os, sys
import bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from lib import reset, studio, render_setup, frame, link, _mats
import characters, food, extras, more, crowd, visitors, extra2

FONT = r'C:\Windows\Fonts\comicbd.ttf'
# name: (builder, camera elevation in degrees, width in pixels)
SPRITES = {n: (getattr(characters, n), 6, 400) for n in ('grandma', 'boy', 'man', 'woman', 'girl', 'cat', 'banker', 'unicorn') + characters.NEIGHBORS}
SPRITES.update({n: (f, 6, 400) for n, f in crowd.CROWD.items()})
SPRITES.update({n: (f, 6, 400) for n, f in visitors.VISITORS.items()})
SPRITES['rosy'] = (characters.rosy, 8, 420)
SPRITES.update(food.SPRITES)
SPRITES.update(extras.SPRITES)
SPRITES.update(more.SPRITES)
SPRITES.update(extra2.SPRITES)
import goods, sweets
SPRITES.update(sweets.PLATES)
SPRITES['boss'] = (characters.boss, 6, 400)
import rivals
SPRITES.update(rivals.RIVALS)
SPRITES.update(goods.SPRITES)
import rewards
SPRITES.update(rewards.SPRITES)
import truck
SPRITES['truck'] = (truck.truck, 10, 640)
import city
SPRITES.update(city.SPRITES)
# Rosy is drawn in layers: 'pet-<fur>' is the puppy, 'wear-<slot>.<thing>' is one thing she can wear.
# Every layer uses the same camera, so they line up when stacked.
WEAR = ['hat.' + k for k in ('party', 'chef', 'crown', 'wizard', 'flowers', 'sunhat', 'pirate', 'horn', 'tiara', 'cowboy', 'propeller')] + \
    ['glasses.' + k for k in ('round', 'hearts', 'stars', 'shades')] + ['bow.pink', 'bow.daisy', 'bow.rainbow', 'bow.tie'] + \
    ['back.' + k for k in ('cape', 'wings')] + ['paws.socks', 'paws.boots'] + \
    ['hat.' + k for k in ('bunny', 'viking', 'headphones', 'halo', 'strawberry', 'frog', 'winter', 'surf', 'lantern')] + \
    ['glasses.' + k for k in ('flower', 'goggles', 'pixel')] + ['bow.' + k for k in ('bee', 'moon', 'clover', 'comet')] + ['hat.galaxy', 'hat.phoenix', 'glasses.diamond', 'back.dragon']
for f in characters.FURS:
    SPRITES['pet-' + f] = SPRITES['rosy']
for w in WEAR + list(rewards.WEARS):
    SPRITES['wear-' + w] = SPRITES['rosy']


def pet_frame(out, width=442, wide=3.5, tall=3.9):
    """One fixed camera for every layer of the puppy."""
    e = math.radians(8)
    fwd = Vector((0, math.cos(e), -math.sin(e)))
    up = Vector((1, 0, 0)).cross(fwd)
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(wide, tall)
    co = link(bpy.data.objects.new('c', cam))
    co.location = up * Vector((0, -0.2, 1.8)).dot(up) - fwd * 40
    co.rotation_euler = (math.radians(90) - e, 0, 0)
    sc = bpy.context.scene
    sc.camera = co
    sc.render.resolution_x = width
    sc.render.resolution_y = round(width * tall / wide)
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)


args = sys.argv[sys.argv.index('--') + 1:]
outdir, names = args[0], args[1:]
if os.environ.get('DRAFT') == '1':
    outdir = os.path.join(os.path.dirname(os.path.abspath(outdir)), 'draft')    # never over the finished pictures
for entry in names:
    name, _, mood = entry.partition('@')
    characters.MOOD = mood or 'idle'
    kind, _, what = name.partition('-')
    characters.ITEM = what if kind == 'wear' else ''
    characters.FUR = what if kind == 'pet' else 'gold'
    reset()
    _mats.clear()
    build, elev, width = SPRITES[name]
    studio()
    draft = os.environ.get('DRAFT') == '1'          # rough and small, to approve before the full render
    render_setup(samples=32 if draft else int(os.environ.get('SAMPLES', '64')))
    if draft:
        bpy.context.scene.render.resolution_percentage = 75
    build()
    out = os.path.join(outdir, name.replace('-', '_').replace('.', '_') + (('_' + mood) if mood else '') + '.png')
    if name.startswith('icon_'):
        extras.square(out, width)
    elif kind in ('pet', 'wear'):
        pet_frame(out)
    else:
        frame(elev, width, out=out)
    print('DONE', entry)
