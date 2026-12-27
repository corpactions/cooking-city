"""The pieces of the centre stage, each cut out with its own real shadow.
  blender -b -P stage_parts.py -- <outdir> [names...]
Every piece is seen by the same camera at the same scale, so they fit together on the counter.
Writes s_<name>.png and s_<name>.json: where the picture sits around the piece's own middle, in game pixels."""
import json, math, os, random, sys
import bpy
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from lib import *
from lib import _mats
import characters, food, more, extra2

E, PX, SHARP = math.radians(50), 48, 2           # camera angle, game pixels per unit, picture pixels per game pixel
FWD = Vector((0, math.cos(E), -math.sin(E)))
UP = Vector((1, 0, 0)).cross(FWD)
RED = '#d94f45'


def plate():
    lathe([(0, 0), (0.95, 0), (1.22, 0.16), (1.16, 0.19), (0.90, 0.08), (0, 0.09)], mat('#fdf8ee', 0.15, coat=0.8))
    lathe([(1.06, 0.135), (1.11, 0.165), (1.08, 0.175)], mat('#5b8fc7', 0.2, coat=0.6))


def pan():
    lathe([(0, 0), (1.28, 0), (1.30, 0.10), (1.20, 0.16), (0, 0.17)], mat(RED, 0.25, coat=0.8))
    lathe([(0, 0.17), (0.96, 0.17), (1.14, 0.46), (1.05, 0.48), (0.90, 0.27), (0, 0.27)], mat('#2f3238', 0.32, metal=0.75, bump=0.12, bump_scale=60))
    tube([(0.70, -0.80, 0.34), (1.12, -1.28, 0.40)], 0.11, mat('#7a4a28', 0.5))
    ball((-0.86, -0.90, 0.12), (0.17, 0.12, 0.12), mat('#fff6e6', 0.25, coat=0.6))


def jar(liquid, lid, fruit, clear):
    def build():
        box((0, 0.35, 0.55), (1.9, 1.5, 1.1), mat('#b9773f', 0.5, bump=0.3, bump_scale=18), 0.12)
        lathe([(0, 1.10), (0.86, 1.10), (0.92, 1.30), (0.92, 2.80), (0.70, 3.05), (0, 3.05)], mat('#e8f5ff', 0.02, coat=1, alpha=0.14), loc=(0, 0.35, 0))
        lathe([(0, 1.14), (0.83, 1.14), (0.87, 1.30), (0.87, 2.55), (0, 2.55)], mat(liquid, 0.12, coat=0.8, emit=0.25 if clear else 0.06, alpha=0.92 if clear else 1.0), loc=(0, 0.35, 0))
        lathe([(0, 3.04), (0.76, 3.04), (0.76, 3.22), (0.2, 3.36), (0, 3.37)], mat(lid, 0.2, metal=0.8), loc=(0, 0.35, 0))
        ball((0, 0.35, 3.46), 0.15, mat(lid, 0.2, metal=0.8))
        chrome = mat('#e4e9f0', 0.12, metal=1)
        tube([(0, -0.55, 1.40), (0, -0.95, 1.40), (0, -1.02, 1.18)], 0.11, chrome)
        ball((0, -0.90, 1.66), (0.30, 0.16, 0.14), mat(RED, 0.25, coat=0.8))
        if fruit:
            for x, z in ((-0.42, 1.75), (0.40, 2.15), (-0.20, 2.35)):
                food.lemon_wheel((x, -0.50, z), 0.27, x)
    return build


LINE = 0.90        # where the green line sits; js/config.js calls this full


def glass(level, ring=True):
    """A wide glass. level 0 to 1.15; the green ring is where to stop."""
    def build():
        r = lambda t: 0.50 + 0.17 * t
        lathe([(0, 0.02), (0.50, 0.02), (0.70, 1.75)], mat('#dff1ff', 0.03, coat=1, alpha=0.16))
        lathe([(0, 0.02), (0.49, 0.02), (0.505, 0.14), (0, 0.14)], mat('#cfe8fb', 0.05, coat=1, alpha=0.6))
        food.ring(0, 0, 1.75, 0.70, 0.032, mat(food.GLASS_RIM[0], food.GLASS_RIM[1], coat=1))
        z = 0.14 + LINE * 1.38
        if ring:
            food.ring(0, 0, z, r(LINE) + 0.045, 0.030, mat('#22b45a', 0.3, emit=0.7))
        if level > 0:
            top = 0.14 + level * 1.38
            lathe([(0, 0.14), (0.47, 0.14), (r(level) - 0.02, top), (0, top)], mat('#ff8a00', 0.08, coat=0.8, emit=0.22, alpha=0.95))
            lathe([(0, top + 0.004), (r(level) - 0.03, top + 0.004)], mat('#ffb340', 0.1, emit=0.3))
        if level == LINE:
            food.ice_cube((-0.16, -0.10, 1.42), 0.30, (18, 24, 30))
            food.ice_cube((0.18, 0.12, 1.40), 0.28, (-12, 14, 50))
    return build


def mug(level, ring=True):
    def build():
        m = mat('#e4574f', 0.2, coat=0.8)
        lathe([(0, 0), (0.62, 0), (0.78, 1.2), (0.70, 1.23), (0.55, 0.14), (0, 0.14)], m)
        tube([(0.72, 0, 0.95), (1.16, 0, 0.82), (1.12, 0, 0.45), (0.68, 0, 0.30)], 0.11, m)
        if ring:
            food.ring(0, 0, 0.14 + LINE * 1.0, 0.555 + LINE * 0.13, 0.026, mat('#22e06a', 0.3, emit=1.0))
        if level > 0:
            z = 0.14 + level * 1.0
            lathe([(0, z), (0.555 + level * 0.13, z)], mat('#7a431f', 0.3, coat=0.4))
        if level == LINE:
            for x, y, r in ((-0.22, -0.05, 0.19), (0.20, 0.04, 0.17), (0.0, 0.24, 0.15)):
                box((x, y, 1.12), (r * 1.5, r * 1.5, r), mat('#fff6ea', 0.5, sss=0.06), 0.06, (8, -8, 25))
    return build


def order_lemon():                    # what a customer asks for: the same glass, dressed up
    glass(LINE, ring=False)()
    food.lemon_wheel((-0.66, -0.14, 1.68), 0.36, 0.3)
    a, b = Vector((0.04, 0.0, 0.5)), Vector((0.55, 0.05, 2.35))
    for i in range(8):
        tube([tuple(a.lerp(b, i / 8)), tuple(a.lerp(b, (i + 1) / 8))], 0.065, mat(RED if i % 2 else '#fffaf0', 0.3, coat=0.5))


def order_cocoa():
    mug(LINE, ring=False)()


def cooktop(w, d):
    def build():
        box((0, 0, 0.06), (w, d, 0.12), mat('#cdd3da', 0.22, metal=1), 0.10)
    return build


def tray(n):
    def build():
        w = n * 2.45 + 0.3
        wood = mat('#a5662f', 0.55, bump=0.3, bump_scale=14)
        box((0, 0, 0.10), (w, 2.35, 0.20), wood, 0.08)
        for y in (-1.22, 1.22):
            box((0, y, 0.26), (w + 0.2, 0.16, 0.50), wood, 0.07)
        for s in (-1, 1):
            box((s * w / 2, 0, 0.26), (0.18, 2.5, 0.50), wood, 0.07)
    return build


S = food.SPRITES
FILLS = [0, 0.15, 0.30, 0.45, 0.60, 0.75, LINE, 1.05]
# name: (builder, scale, or a width in units to fit)
PARTS = {'plate': (plate, 0.80), 'pan': (pan, 1.0), 'jar_lemon': (jar('#ff8a00', '#3f9e58', True, True), 0.82),
         'jar_cocoa': (jar('#6b3a1c', '#c46a3a', False, False), 0.82),
         'cook_1': (cooktop(3.0, 3.0), 1), 'cook_2': (cooktop(5.7, 3.0), 1), 'cook_4': (cooktop(5.7, 5.9), 1),
         'bin': (food.bin_, 0.9), 'batter': (food.batter, 0.80), 'cream': (food.cream_bowl, 0.80), 'berry': (food.strawberries, 0.80),
         'blue': (more.blue_bowl, 0.80), 'choc': (more.choc_bowl, 0.80)}
PARTS['order_lemon'] = (order_lemon, 1.0)
PARTS['order_cocoa'] = (order_cocoa, 1.0)
for k in ('open', 'filled', 'closed'):
    PARTS['iron_' + k] = (more.iron(k), 0.62)
for i, lv in enumerate(FILLS):
    PARTS['glass_%d' % i] = (glass(lv), 0.72)
    PARTS['mug_%d' % i] = (mug(lv), 0.72)
for i in range(1, 6):
    PARTS['tray_%d' % i] = (tray(i), 1)
PARTS['tray_7'] = (tray(6.1), 1)
PARTS['banana'] = (extra2.banana_bowl, 0.80)
PARTS['sprinkle'] = (extra2.sprinkle_bowl, 0.80)
for k in ('raw', 'bubbles', 'pancake', 'dark', 'burnt'):
    PARTS['cake_' + k] = (S[k][0], 'fit', 1.62)


# Mixed drinks: what the professor orders. A tinted lower layer, the topping itself on top, and a straw.
TINT = {'cream': '#ffd9a8', 'berry': '#e8324a', 'blue': '#6a3fb0', 'choc': '#6b3a1c', 'banana': '#ffe27a', 'sprinkle': '#ff7ab8'}


def straw(x0, z0, x1, z1):
    a, b = Vector((x0, 0.0, z0)), Vector((x1, 0.05, z1))
    for i in range(8):
        tube([tuple(a.lerp(b, i / 8)), tuple(a.lerp(b, (i + 1) / 8))], 0.07, mat(RED if i % 2 else '#fffaf0', 0.3, coat=0.5))


def dressing(top, z, r, rim):
    """What sits on the drink. z: the surface, r: its radius, rim: the height of the cup's edge."""
    rnd = random.Random(7)
    if top in ('cream', 'sprinkle'):
        food.cream_swirl((0, 0, z - 0.06), r * 1.25)
        if top == 'sprinkle':
            for i in range(90):
                t, a = rnd.random(), rnd.uniform(0, 6.28)
                rr, zz = r * 1.25 * 0.70 * (1 - t) ** 0.85 + 0.06, z - 0.06 + r * 1.25 * (0.24 + t * 0.84)
                p = Vector((math.cos(a) * rr, math.sin(a) * rr, zz))
                d = Vector((math.cos(a + 1.6), math.sin(a + 1.6), rnd.uniform(-0.4, 0.4))) * 0.07
                tube([tuple(p - d), tuple(p + d)], 0.032, mat(extra2.RAINBOW[i % 6], 0.3, coat=0.6, emit=0.15))
    elif top == 'berry':
        for x, y, turn in ((-0.20, 0.10, 40), (0.22, -0.08, -110), (0.02, -0.24, 170)):
            o = food.slice_mesh(int(abs(turn)) % 7)    # laid flat, half sunk in the drink
            o.matrix_world = Matrix.Translation((x, y, z + 0.09)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(16), 4, 'X') @ Matrix.Scale(r * 1.0, 4)
        food.strawberry((r * 0.92, -0.18, rim - 0.20), 0.56, 0.35)
    elif top == 'blue':
        for i in range(13):
            a, rr = i * 2.4, r * 0.78 * math.sqrt((i + 0.5) / 13)
            ball((math.cos(a) * rr, math.sin(a) * rr, z + 0.10 + (0.12 if i < 5 else 0)), 0.14, mat('#39479c', 0.35, coat=0.6))
        tube([(-r * 0.55, -0.1, z - 0.3), (-r * 1.05, -0.15, rim + 0.62)], 0.03, mat('#c99a5b', 0.6))
        for t in (0.55, 0.75, 0.95):
            p = Vector((-r * 0.55, -0.1, z - 0.3)).lerp(Vector((-r * 1.05, -0.15, rim + 0.62)), t)
            ball(tuple(p), 0.16, mat('#4453b4', 0.3, coat=0.7))
    elif top == 'choc':
        lathe([(0, z + 0.02), (r * 0.96, z + 0.02), (r * 0.9, z + 0.14), (0, z + 0.2)], mat('#fff6e8', 0.55, sss=0.06))
        for i in range(34):
            a, rr = i * 2.4, r * 0.82 * math.sqrt((i + 0.5) / 34)
            lathe([(0, 0), (0.10, 0), (0.05, 0.09), (0, 0.13)], mat('#4a2412', 0.35, coat=0.5),
                  loc=(math.cos(a) * rr, math.sin(a) * rr, z + 0.19 - 0.08 * (rr / r)),
                  rot=(rnd.uniform(-0.5, 0.5), rnd.uniform(-0.5, 0.5), rnd.uniform(0, 6)))
    elif top == 'banana':
        for x, y, zz, rx in ((-0.18, 0.12, z + 0.07, 0.15), (0.20, -0.06, z + 0.10, -0.2), (-0.04, -0.22, z + 0.13, 0.25)):
            o = extra2.banana_slice(1.15)
            o.location, o.rotation_euler = (x, y, zz), (rx, 0.2, x * 5)
        o = extra2.banana_slice(1.75)                    # one perched on the edge
        o.location, o.rotation_euler = (r * 1.02, -0.20, rim + 0.10), (math.radians(78), 0.2, 0.3)


def mixed_glass(top, dressed=False):
    def build():
        r = lambda z: 0.50 + 0.20 * z / 1.75
        lathe([(0, 0.02), (0.50, 0.02), (0.70, 1.75)], mat('#dff1ff', 0.03, coat=1, alpha=0.16))
        lathe([(0, 0.02), (0.49, 0.02), (0.505, 0.14), (0, 0.14)], mat('#cfe8fb', 0.05, coat=1, alpha=0.6))
        food.ring(0, 0, 1.75, 0.70, 0.032, mat(food.GLASS_RIM[0], food.GLASS_RIM[1], coat=1))
        lathe([(0, 0.14), (0.47, 0.14), (r(0.82) - 0.02, 0.82), (0, 0.82)], mat(TINT[top], 0.1, coat=0.8, emit=0.18, alpha=0.96))
        lathe([(0, 0.82), (r(0.82) - 0.02, 0.82), (r(1.60) - 0.02, 1.60), (0, 1.60)], mat('#ff8a00', 0.08, coat=0.8, emit=0.22, alpha=0.95))
        straw(0.0, 0.5, -0.50 if top == 'banana' or top == 'berry' else 0.50, 2.55)
        dressing(top, 1.60, r(1.60) - 0.04, 1.75)
    return build


def mixed_mug(top):
    def build():
        mug(LINE, ring=False)()
        straw(0.0, 0.5, -0.45, 2.05)
        dressing(top, 1.14, 0.62, 1.20)
    return build


for t in TINT:
    for kind, make in (('lemon', mixed_glass), ('cocoa', mixed_mug)):
        PARTS['mix_%s_%s' % (kind, t)] = (make(t), 0.72)
        PARTS['order_%s_%s' % (kind, t)] = (make(t), 1.0)


def points():
    bpy.context.view_layer.update()
    out = []
    for inst in bpy.context.evaluated_depsgraph_get().object_instances:
        o = inst.object
        if o.type not in {'MESH', 'CURVE'}:
            continue
        me = o.to_mesh()
        if me:
            out += [inst.matrix_world @ v.co for v in me.vertices]
        o.to_mesh_clear()
    return out


def render(name, out):
    build, size = PARTS[name][0], PARTS[name][1]
    reset(); _mats.clear()
    characters.MOOD = 'idle'
    studio()
    draft = os.environ.get('DRAFT') == '1'
    render_setup(samples=24 if draft else 80)
    build()
    pts = points()
    if size == 'fit':
        size = PARTS[name][2] / (max(p.x for p in pts) - min(p.x for p in pts))
    hold = link(bpy.data.objects.new('hold', None))
    for o in bpy.context.scene.collection.objects:
        if o is not hold and o.parent is None and o.type in {'MESH', 'CURVE'}:
            o.parent = hold
    hold.scale = (size,) * 3
    pts = [p * size for p in pts]
    us, vs = [p.x for p in pts], [p.dot(UP) for p in pts]
    lone = not name.startswith(('cake_', 'tray_', 'cook_', 'order_'))
    tall = max(p.z for p in pts)
    # room for the shadow, which falls to the lower left
    x0, x1 = min(us) - (0.25 + 0.45 * tall if lone else 0.35), max(us) + 0.25
    y0, y1 = min(vs) - (0.25 + 0.55 * tall if lone else 0.35), max(vs) + 0.15
    if not name.startswith(('cake_', 'order_')):
        floor = box((0, 0, -0.01), (60, 60, 0.02), mat('#d0985f', 0.7), 0)
        floor.is_shadow_catcher = True
    if name.startswith('order_'):                    # no shadow, just a little air all round
        x0, x1, y0, y1 = min(us) - 0.1, max(us) + 0.1, min(vs) - 0.1, max(vs) + 0.1
    w, h = x1 - x0, y1 - y0
    cam = bpy.data.cameras.new('c')
    cam.type, cam.ortho_scale = 'ORTHO', max(w, h)
    co = link(bpy.data.objects.new('c', cam))
    co.location = Vector(((x0 + x1) / 2, 0, 0)) + UP * ((y0 + y1) / 2) - FWD * 40
    co.rotation_euler = (math.radians(90) - E, 0, 0)
    sc = bpy.context.scene
    sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = round(w * PX * SHARP), round(h * PX * SHARP)
    sc.render.filepath = os.path.join(out, 's_' + name + '.png')
    bpy.ops.render.render(write_still=True)
    with open(os.path.join(out, 's_' + name + '.json'), 'w') as f:
        json.dump([round(x0 * PX, 1), round(-y1 * PX, 1), round(w * PX, 1), round(h * PX, 1)], f)
    print('DONE', name)


import sweets
PARTS['tub_vanilla'] = (sweets.tub('vanilla'), 0.95)
PARTS['tub_pink'] = (sweets.tub('pink'), 0.95)
PARTS['freezer'] = (sweets.freezer, 1.0)
PARTS['slab'] = (sweets.slab, 1.0)
PARTS['sweettray'] = (sweets.sweettray, 1.0)
for n in range(4):
    PARTS['oven_%d' % n] = (sweets.oven(n), 1.15)
PARTS['oven_bake'] = (sweets.oven(0, baking=True), 1.15)
PARTS['oven_burnt'] = (sweets.oven(3, burnt=True), 1.15)
for i, lv in enumerate((0, 0.25, 0.5, 0.75, 1.0)):
    PARTS['blender_%d' % i] = (sweets.blender(lv), 1.12)

args = sys.argv[sys.argv.index('--') + 1:]
for n in args[1:] or PARTS:
    render(n, args[0])
