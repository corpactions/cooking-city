"""The whole centre stage as one scene, for a mockup: blender -b -P stage.py -- <outdir>
One camera and one light, so everything sits on the same counter with real shadows."""
import math, os, sys
import bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from lib import *
from lib import _mats
import characters, food, more

W, H, E = 16.0, 16.0 * 530 / 768, math.radians(50)


def put(build, x, y, s=1.0, z=0.0, turn=0.0):
    """Builds a prop at the origin, then moves and sizes it as one thing."""
    before = set(bpy.context.scene.collection.objects)
    build()
    hold = link(bpy.data.objects.new('hold', None))
    for o in set(bpy.context.scene.collection.objects) - before:
        if o is not hold and o.parent is None:
            o.parent = hold
    hold.location, hold.scale, hold.rotation_euler = (x, y, z), (s, s, s), (0, 0, turn)


def plate():
    lathe([(0, 0), (0.95, 0), (1.22, 0.16), (1.16, 0.19), (0.90, 0.08), (0, 0.09)], mat('#fdf8ee', 0.15, coat=0.8))


def pan():
    """A round pan on its own burner."""
    lathe([(0, 0), (1.28, 0), (1.30, 0.10), (1.20, 0.16), (0, 0.17)], mat('#d94f45', 0.25, coat=0.8))
    lathe([(0, 0.17), (0.96, 0.17), (1.14, 0.46), (1.05, 0.48), (0.90, 0.27), (0, 0.27)], mat('#2f3238', 0.32, metal=0.75, bump=0.12, bump_scale=60))
    tube([(0.70, -0.80, 0.34), (1.12, -1.28, 0.40)], 0.11, mat('#7a4a28', 0.5))
    ball((-0.86, -0.90, 0.12), (0.17, 0.12, 0.12), mat('#fff6e6', 0.25, coat=0.6))


def dispenser(liquid, lid, fruit):
    """A tall glass drink jar with a tap, on a wooden stand: the player holds the tap to pour."""
    def build():
        wood = mat('#b9773f', 0.5, bump=0.3, bump_scale=18)
        box((0, 0.35, 0.55), (1.9, 1.5, 1.1), wood, 0.12)
        lathe([(0, 1.10), (0.86, 1.10), (0.92, 1.30), (0.92, 2.80), (0.70, 3.05), (0, 3.05)], mat('#e8f5ff', 0.02, coat=1, alpha=0.14), loc=(0, 0.35, 0))
        lathe([(0, 1.14), (0.83, 1.14), (0.87, 1.30), (0.87, 2.55), (0, 2.55)], mat(liquid, 0.08, coat=0.8, emit=0.25, alpha=0.92), loc=(0, 0.35, 0))
        lathe([(0, 3.04), (0.76, 3.04), (0.76, 3.22), (0.2, 3.36), (0, 3.37)], mat(lid, 0.2, metal=0.8), loc=(0, 0.35, 0))
        ball((0, 0.35, 3.46), 0.15, mat(lid, 0.2, metal=0.8))
        chrome = mat('#e4e9f0', 0.12, metal=1)
        tube([(0, -0.55, 1.40), (0, -0.95, 1.40), (0, -1.02, 1.18)], 0.11, chrome)
        ball((0, -0.90, 1.66), (0.30, 0.16, 0.14), mat('#d94f45', 0.25, coat=0.8))
        if fruit:
            for x, z in ((-0.42, 1.75), (0.40, 2.15), (-0.20, 2.35)):
                food.lemon_wheel((x, -0.50, z), 0.27, x)
    return build


def cooktop(w, d):
    box((0, 0, 0.06), (w, d, 0.12), mat('#cdd3da', 0.22, metal=1), 0.10)


def tray(w):
    wood = mat('#a5662f', 0.55, bump=0.3, bump_scale=14)
    box((0, 0, 0.10), (w, 2.35, 0.20), wood, 0.08)
    for y in (-1.22, 1.22):
        box((0, y, 0.26), (w + 0.2, 0.16, 0.50), wood, 0.07)
    for s in (-1, 1):
        box((s * w / 2, 0, 0.26), (0.18, 2.5, 0.50), wood, 0.07)


def scene(full):
    reset(); _mats.clear()
    characters.MOOD, characters.ITEM, characters.FUR = 'idle', '', 'gold'
    studio()
    render_setup(samples=40, transparent=False)
    # the counter: warm planks running across
    for i in range(12):
        box((0, -9 + i * 1.6, -0.25), (22, 1.56, 0.5), mat(('#c98f57', '#c08650', '#d09861')[i % 3], 0.6, bump=0.25, bump_scale=9), 0.05)
    # the toppings first: they check their pieces against what is already in the scene
    bowls = [food.batter, food.cream_bowl, food.strawberries, more.blue_bowl, more.choc_bowl]
    have = bowls if full else bowls[:1]
    xs = [(i - (len(have) - 1) / 2) * 2.45 for i in range(len(have))]
    for b, x in zip(have, xs):
        put(b, x, -5.55, 0.80, z=0.2)
    put(lambda: tray(len(have) * 2.45 + 0.3), 0, -5.55)
    # ready food at the back, Rosy at one end and the bin at the other
    for x in (-2.7, 0, 2.7):
        put(plate, x, 4.55, 0.95)
    put(characters.rosy, -4.95, 4.2, 0.66)
    put(food.bin_, 5.0, 4.4, 0.9)
    # the cooking in the middle
    if full:
        put(lambda: cooktop(5.7, 6.0), 0, -0.35)
        for x in (-1.42, 1.42):
            for y in (1.05, -1.85):
                put(pan, x, y, 1.0, z=0.12)
    else:
        put(lambda: cooktop(3.3, 3.3), 0, -0.6)
        put(pan, 0, -0.6, 1.1, z=0.12)
    # drinks at the sides
    lx = -6.6 if full else -4.4
    put(dispenser('#ffd84a', '#e8b93a', True), lx, 1.9, 0.82)
    put(lambda: food.empty_glass(0, 0, 0.72), lx, 0.65)
    if full:
        put(dispenser('#7a431f', '#c46a3a', False), 6.6, 1.9, 0.82)
        put(more.mug_empty, 6.6, 0.6, 0.72)
        for x in (-5.35, 5.35):
            put(more.iron('open'), x, -2.7, 0.70)
    cam = bpy.data.cameras.new('c')
    cam.type, cam.ortho_scale = 'ORTHO', W
    co = link(bpy.data.objects.new('c', cam))
    fwd = Vector((0, math.cos(E), -math.sin(E)))
    co.location = Vector((0, -0.25, 0.6)) - fwd * 40
    co.rotation_euler = (math.radians(90) - E, 0, 0)
    sc = bpy.context.scene
    sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = 1152, 795


out = sys.argv[sys.argv.index('--') + 1]
for name, full in (('stage_start', False), ('stage_full', True)):
    scene(full)
    bpy.context.scene.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('DONE', name)
