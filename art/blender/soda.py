"""The taco truck's drink: a curvy fountain glass of cola, the soda fountain on the counter, and the tap that pours.
The glass has the same height and rim as the home glass, so the game's pour and front wall fit it unchanged."""
import math, random
import bmesh, bpy
from mathutils import Vector
from lib import *

COLA, LIGHT = '#2e0b02', '#96420c'
TALL = 1.72                                            # the glass's height
FOAM = '#ecd3a4'
# radius of the glass at each height: narrow foot, waist, a swell near the top
SHAPE = [(0.02, 0.47), (0.20, 0.43), (0.46, 0.43), (0.76, 0.50), (1.04, 0.61), (1.30, 0.69), (1.52, 0.695), (TALL, 0.66)]


def radius(z):
    for (a, r), (b, s) in zip(SHAPE, SHAPE[1:]):
        if z <= b:
            return r + (s - r) * max(0.0, z - a) / (b - a)
    return SHAPE[-1][1]


def wrapped(body, z, size, m):
    """White lettering bent round the front of the glass."""
    cu = bpy.data.curves.new('w', 'FONT')
    cu.body, cu.size, cu.align_x, cu.align_y = body, size, 'CENTER', 'CENTER'
    cu.offset = size * 0.012
    cu.font = bpy.data.fonts.load(r'C:\Windows\Fonts\segoescb.ttf', check_existing=True)
    o = link(bpy.data.objects.new('w', cu))
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    bm = bmesh.new()
    bm.from_mesh(me)
    for _ in range(2):
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1)
    for v in bm.verts:
        h = z + v.co.y + v.co.x * 0.16                      # written on a slight slope
        r = radius(h) + 0.016
        a = v.co.x / r
        v.co = (math.sin(a) * r, -math.cos(a) * r, h)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    me.materials.append(m)
    link(bpy.data.objects.new('letters', me))


FLAVOURS = {'soda': ('#e0353a', '#7a1c20', 'SODA'), 'lemonade': ('#ffd21f', '#8a7216', 'LEMON')}   # lit, resting, label


def glass(level=None, full=False, seed=6, flavour='soda'):
    """The fountain glass. level: how much is in it (0..1); full: heaped with ice."""
    shell = mat('#dff2ff', 0.02, coat=1, alpha=0.17)
    lathe([(0, 0.02)] + [(r, z) for z, r in SHAPE], shell, seg=96)
    lathe([(0, 0.02), (0.47, 0.02), (0.475, 0.11), (0.41, 0.12), (0, 0.12)], mat('#cfe6f2', 0.05, coat=1, alpha=0.55), seg=96)
    tube([(math.cos(i * math.pi / 48) * 0.66, math.sin(i * math.pi / 48) * 0.66, TALL) for i in range(96)], 0.030, mat('#f4fbff', 0.05, coat=1), cyclic=True)
    for dx, lo, hi, thick in ((-0.92, 0.62, 1.42, 0.013),):     # shine lines, so the rim belongs to a glass
        pts = []
        for i in range(9):
            h = lo + (hi - lo) * i / 8
            r = radius(h) + 0.004
            pts.append((math.sin(dx) * r, -math.cos(dx) * r, h))
        tube(pts, thick, mat('#ffffff', 0.2, emit=0.45, alpha=0.35))
    if level is None:
        return
    cola_drink = flavour == 'soda'
    z = TALL * (0.07 + 0.81 * level)
    rnd = random.Random(seed)
    liquid = mat(COLA, 0.06, coat=1, emit=0.10, mottle=LIGHT, mottle_scale=3.2) if cola_drink else mat('#ffd61a', 0.06, coat=1, emit=0.30, mottle='#ffee6e', mottle_scale=3.2, alpha=0.78)
    lathe([(0, 0.12)] + [(radius(h) - 0.02, h) for h in [0.12 + (z - 0.12) * i / 14 for i in range(15)]] + [(0, z)], liquid, seg=96)
    if cola_drink:
        for _ in range(int(3 + 7 * level)):                 # ice glimpsed through the drink
            a, h = rnd.uniform(math.pi * 1.12, math.pi * 1.88), rnd.uniform(0.28, max(0.30, z - 0.14))
            r = radius(h) - 0.075
            box((math.cos(a) * r, math.sin(a) * r, h), (rnd.uniform(0.16, 0.25), 0.11, rnd.uniform(0.12, 0.2)), mat('#c4752c', 0.08, coat=1, emit=0.15, alpha=0.42), 0.04,
                (rnd.uniform(-30, 30), rnd.uniform(-35, 35), math.degrees(a) + 90))
    fizz = mat('#f7dcae' if cola_drink else '#fffdf0', 0.2, coat=1, emit=0.6)
    for stream, lean in enumerate((1.28, 1.52, 1.70)):      # fizz rising in three strings, well inside the drink
        h = 0.22 + 0.07 * stream
        while h < z - 0.10:
            a = math.pi * lean + rnd.uniform(-0.05, 0.05)
            r = radius(h) - 0.10
            ball((math.cos(a) * r, math.sin(a) * r, h), 0.011 + 0.018 * h / TALL, fizz, seg=12)
            h += rnd.uniform(0.13, 0.21)
    top = z + (0.13 if cola_drink else 0.05)
    foam = mat(FOAM, 0.6, bump=0.6, bump_scale=30, sss=0.04) if cola_drink else mat('#fff3a8', 0.3, coat=0.8, emit=0.12)
    lathe([(radius(z) - 0.022, z), (radius(top) - 0.018, top), (0, top + 0.015)], foam, seg=96, wobble=0.006)
    for _ in range(16):
        a, r = rnd.uniform(0, 6.3), rnd.uniform(0.3, 1.0) * (radius(top) - 0.06)
        ball((math.cos(a) * r, math.sin(a) * r, top + 0.005), rnd.uniform(0.018, 0.035), mat('#f8e8c6' if cola_drink else '#fffbe0', 0.3, coat=0.8), seg=10)
    if full:
        ice = mat('#eaf6ff', 0.04, coat=1, alpha=0.62, emit=0.12)
        for x, y, s in ((-0.34, -0.08, 0.34), (0.04, 0.16, 0.38), (0.36, -0.06, 0.32), (-0.04, -0.30, 0.28), (0.24, -0.32, 0.22)):
            box((x, y, top + 0.10), (s, s, s * 0.8), ice, 0.075, (rnd.uniform(-24, 24), rnd.uniform(-24, 24), rnd.uniform(0, 90)))


def lettering():
    wrapped('Soda', 0.98, 0.50, mat('#ffffff', 0.3, emit=0.55))


def head(x, y, z, flavour, lit=True):
    """One tap: the black box, its coloured face with the flavour's name, the nozzle under it."""
    on, off, word = FLAVOURS[flavour]
    dark = mat('#34363d', 0.45)
    box((x, y, z), (0.66, 0.54, 0.46), dark, 0.09)
    box((x, y - 0.28, z + 0.01), (0.58, 0.05, 0.38), mat(on if lit else off, 0.25, coat=0.8, emit=0.35 if lit else 0.0), 0.05)
    text(word, (x, y - 0.315, z + 0.01), 0.17 if flavour == 'soda' else 0.15, mat('#3a2a00' if flavour == 'lemonade' and lit else '#ffffff', 0.4, emit=0.25 if lit else 0.0),
         extrude=0.004, font=r'C:\Windows\Fonts\arialbd.ttf')
    lathe([(0, -0.18), (0.10, -0.18), (0.14, -0.08), (0.17, 0)], dark, loc=(x, y - 0.05, z - 0.23))


def fountain(flavour='soda'):
    """The dispenser on the counter, low and wide: two taps with levers over a drip tray. The chosen tap is lit."""
    white, grey = mat('#eef0f4', 0.3, coat=0.6), mat('#565a63', 0.45)
    box((0, 0.30, 0.78), (1.72, 0.40, 1.46), white, 0.08)                      # tower
    box((0, -0.10, 0.11), (1.76, 0.86, 0.22), white, 0.06)                     # base
    box((0, -0.12, 0.235), (1.80, 0.84, 0.07), grey, 0.03)                     # tray rim
    box((0, -0.12, 0.262), (1.58, 0.66, 0.04), mat('#d9dee6', 0.25, metal=1), 0.01)
    for i in range(10):
        for j in range(3):
            box((-0.68 + i * 0.151, -0.34 + j * 0.22, 0.29), (0.05, 0.13, 0.012), grey, 0.004)
    for x, f in ((-0.42, 'soda'), (0.42, 'lemonade')):
        head(x, -0.04, 1.28, f, f == flavour)
        tube([(x, -0.20, 0.90), (x, -0.20, 0.68), (x, -0.27, 0.56)], 0.04, mat('#f4f6fa', 0.2, coat=1))


def tap(flavour='soda'):
    """The one that comes over the glass while it pours."""
    head(0, 0, 0.60, flavour)
    box((0, 0.27, 0.66), (0.44, 0.18, 0.28), mat('#eef0f4', 0.3, coat=0.6), 0.05)
    tube([(0.22, 0.08, 0.38), (0.24, 0.08, 0.06), (0.24, -0.02, -0.06)], 0.035, mat('#f4f6fa', 0.2, coat=1))


def switch():
    """The flip button: a round blue pad with two arrows chasing each other."""
    lathe([(0, 0), (0.72, 0), (0.74, 0.16), (0.66, 0.28), (0, 0.30)], mat('#2f6fd6', 0.25, coat=0.8), seg=96)
    lathe([(0.74, 0.02), (0.84, 0.04), (0.82, 0.14), (0.74, 0.16)], mat('#eef0f4', 0.25, coat=0.6), seg=96)
    white = mat('#ffffff', 0.3, emit=0.45)
    for turn in (0.0, math.pi):
        arc = [turn + math.radians(25 + 125 * i / 20) for i in range(21)]
        tube([(math.cos(a) * 0.40, math.sin(a) * 0.40, 0.33) for a in arc], 0.075, white)
        a = arc[-1]
        tip = Vector((math.cos(a) * 0.40, math.sin(a) * 0.40, 0.33))
        along, out = Vector((-math.sin(a), math.cos(a), 0)), Vector((math.cos(a), math.sin(a), 0))
        for side in (1, -1):
            tube([tip + along * 0.17, tip - along * 0.02 + out * side * 0.17], 0.065, white)
