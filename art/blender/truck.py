"""The taco truck and its food. menu_art.py draws the kitchen pieces from here; render.py the truck itself.
On its own it makes rough drafts: blender -b -P truck.py -- <outdir> <part> [part ...]"""
import math, os, random, sys
import bmesh, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from lib import *
from lib import _mats
import more

CREAM, TEAL, CORAL, SUN = '#fff3df', '#27a7a0', '#ee5a4f', '#ffc93c'


def prism(pts, y0, y1, m, bevel=0.0):
    """A side-view outline given depth: points are (x, z), seen from the front."""
    n = len(pts)
    verts = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    faces += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = mesh_obj('prism', verts, faces, m, smooth=False)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    if bevel:
        md = o.modifiers.new('b', 'BEVEL')
        md.width, md.segments, md.limit_method = bevel, 5, 'ANGLE'
        md.angle_limit = math.radians(25)
        for p in o.data.polygons:
            p.use_smooth = True
        md.harden_normals = True
    return o


def wheel(x):
    ball((x, -0.98, 0.62), (0.56, 0.22, 0.56), mat('#2b2a30', 0.7))
    ball((x, -1.19, 0.62), (0.30, 0.06, 0.30), mat('#d7dbe2', 0.25, metal=1))
    ball((x, -1.25, 0.62), (0.10, 0.05, 0.10), mat(CORAL, 0.3, coat=0.6))


def arch(cx, r=0.68, cz=0.62):
    """The bite out of the body over a wheel, from front to back."""
    start = math.asin((0.78 - cz) / r)
    return [(cx - math.cos(a) * r, cz + math.sin(a) * r) for a in [start + (math.pi - 2 * start) * i / 14 for i in range(15)]]


def truck():
    """A step van, nose to the left: short hood, slanted windshield, one long roof."""
    body, trim, glass = mat(TEAL, 0.3, coat=0.7), mat(CORAL, 0.3, coat=0.7), mat('#bfe6ff', 0.05, coat=1)
    cream, dark = mat(CREAM, 0.4, coat=0.4), mat('#2f4650', 0.45)
    side = [(-3.55, 0.78)] + arch(-2.45) + arch(1.95) + [(3.05, 0.78), (3.05, 3.42), (2.88, 3.56), (-1.95, 3.56), (-2.36, 3.40),
            (-2.98, 2.10), (-3.42, 1.86), (-3.60, 1.58), (-3.60, 0.90)]
    prism(side, -0.95, 0.95, body, 0.14)
    for cx in (-2.45, 1.95):                                                                 # dark inside the arches, and their rims
        ball((cx, -0.80, 0.66), (0.66, 0.14, 0.66), mat('#1d1c22', 0.8))
        tube([(x, -0.96, z) for x, z in arch(cx, 0.70)], 0.055, trim)
    prism([(-2.82, 2.14), (-2.33, 3.20), (-2.17, 3.30), (-1.75, 3.30), (-1.75, 2.14)], -1.00, -0.93, glass, 0.04)          # door window
    tube([(x, -1.01, z) for x, z in ((-2.82, 2.14), (-2.33, 3.20), (-2.17, 3.30), (-1.75, 3.30), (-1.75, 2.14))], 0.04, dark, res=1, cyclic=False)
    tube([(-2.82, -1.01, 2.14), (-1.75, -1.01, 2.14)], 0.04, dark)
    prism([(-3.00, 2.18), (-2.42, 3.38), (-2.36, 3.35), (-2.94, 2.15)], -0.82, 0.82, mat('#8fd0f2', 0.04, coat=1), 0.01)   # windshield
    for y in (-0.84, 0.84):
        tube([(-3.00, y, 2.17), (-2.41, y, 3.39)], 0.035, dark)
    for x, z in ((-3.00, 2.17), (-2.41, 3.39)):
        tube([(x, -0.84, z), (x, 0.84, z)], 0.035, dark)
    tube([(-1.62, -0.96, 3.36), (-1.62, -0.96, 0.92)], 0.018, dark)                          # the door seam
    box((-1.86, -0.99, 1.90), (0.22, 0.08, 0.07), cream, 0.025)                              # handle
    tube([(-2.92, -0.98, 2.30), (-3.24, -1.10, 2.36)], 0.035, dark)                          # mirror
    box((-3.28, -1.12, 2.48), (0.16, 0.12, 0.48), trim, 0.06)
    ball((-3.56, -0.80, 1.40), (0.10, 0.18, 0.19), mat('#fff6c0', 0.1, emit=1.0))            # headlight
    ball((-3.57, -0.86, 1.10), (0.06, 0.10, 0.08), mat('#ffa52a', 0.2, coat=0.8))            # indicator
    ball((3.05, -0.86, 1.35), (0.06, 0.10, 0.16), mat('#e8413a', 0.2, coat=0.8))             # tail light
    box((-3.50, -0.02, 0.82), (0.42, 2.02, 0.30), cream, 0.12)                               # bumpers
    box((3.02, -0.02, 0.82), (0.30, 2.02, 0.30), cream, 0.10)
    box((-0.25, -0.02, 0.80), (3.05, 1.96, 0.22), cream, 0.08)                               # running board
    box((0.45, 0, 3.58), (5.05, 2.02, 0.20), trim, 0.09)                                     # roof trim
    box((0.75, -0.95, 2.34), (2.75, 0.10, 1.30), mat('#4a2a17', 0.7), 0.10)                  # serving window
    box((0.75, -1.16, 1.66), (3.05, 0.52, 0.14), mat('#b87b45', 0.45, coat=0.3), 0.05)       # counter
    for i in range(10):                                                                      # striped awning with a scalloped edge
        x, m = -0.60 + i * 0.30, mat(CORAL if i % 2 == 0 else CREAM, 0.6)
        box((x, -1.30, 3.16), (0.30, 0.82, 0.08), m, 0.01, (22, 0, 0))
        ball((x, -1.68, 2.97), (0.15, 0.04, 0.14), m)
    for x, col in ((0.0, '#4caf50'), (0.6, SUN), (1.2, CORAL)):                              # sauce bottles
        lathe([(0, 0), (0.13, 0), (0.13, 0.28), (0.05, 0.40), (0.05, 0.47), (0, 0.48)], mat(col, 0.25, coat=0.6), loc=(x, -1.17, 1.73))
    text('TACOS', (-0.27, -0.99, 1.22), 0.56, mat(SUN, 0.35, coat=0.5, emit=0.15), extrude=0.03, font=r'C:\Windows\Fonts\comicbd.ttf')
    sign_taco((0.45, -0.25, 3.98), 1.12)
    wheel(-2.45); wheel(1.95)


def sign_taco(at, s):
    x, y, z = at
    shell_m = mat('#f2b445', 0.55, coat=0.2, mottle='#e09a30', mottle_scale=2.5)
    ball((x, y + 0.16 * s, z + 0.30 * s), (1.04 * s, 0.14 * s, 0.76 * s), shell_m)            # back of the shell
    rnd = random.Random(3)
    for i in range(22):
        a = math.pi * (i + 0.5) / 22
        ruffle((x - math.cos(a) * 0.90 * s, y, z + 0.30 * s + math.sin(a) * 0.68 * s), 0.20 * s, rnd.choice(('#7ecb4a', '#a3dc62', '#57ad3c')), rnd)
    for i in range(9):
        a = math.pi * (i + 0.5) / 9
        px, pz = x - math.cos(a) * 0.82 * s, z + 0.32 * s + math.sin(a) * 0.62 * s
        box((px, y - 0.10 * s, pz), (0.20 * s,) * 3, mat('#e8413a' if i % 2 == 0 else '#ffd84a', 0.3, coat=0.5), 0.05 * s,
            (rnd.uniform(-30, 30), rnd.uniform(-30, 30), rnd.uniform(0, 90)))
    ball((x, y - 0.18 * s, z + 0.20 * s), (1.00 * s, 0.13 * s, 0.66 * s), shell_m)           # front of the shell
    box((x, y, z - 0.34 * s), (2.3 * s, 0.6 * s, 0.26 * s), mat(CREAM, 0.4, coat=0.4), 0.10)


def plate_():
    lathe([(0, 0), (1.25, 0), (1.55, 0.12), (1.62, 0.18), (1.52, 0.19), (1.22, 0.09), (0, 0.08)], mat('#fdf8ee', 0.15, coat=0.9))
    ring_m = mat('#e8823a', 0.3, coat=0.6)
    tube([(math.cos(a) * 1.44, math.sin(a) * 1.44, 0.165) for a in [i * math.pi / 24 for i in range(48)]], 0.028, ring_m, cyclic=True)


def fold(x, s, rb=0.30):
    """Where a point of the flat tortilla goes once it is folded into a U: x runs along the fold, s across it."""
    half = rb * math.pi / 2
    if abs(s) <= half:
        return (x, rb * math.sin(s / rb), rb * (1 - math.cos(s / rb)))
    k, side = abs(s) - half, math.copysign(1, s)
    return (x, side * (rb + k * 0.22), rb + k * 0.97)


def shell(z=0.12, R=1.28):
    rings, seg, verts, faces = 14, 64, [(0, 0, z)], []
    for r in range(1, rings + 1):
        for i in range(seg):
            a = 2 * math.pi * i / seg
            rr = R * r / rings
            x, y, h = fold(math.cos(a) * rr, math.sin(a) * rr)
            verts.append((x, y, z + h))
    for i in range(seg):
        faces.append((0, 1 + i, 1 + (i + 1) % seg))
    for r in range(rings - 1):
        a, b = 1 + r * seg, 1 + (r + 1) * seg
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((a + i, b + i, b + j, a + j))
    o = mesh_obj('shell', verts, faces, mat('#f0bc58', 0.6, mottle='#d18b30', mottle_scale=2.6, bump=0.25, bump_scale=26))
    md = o.modifiers.new('t', 'SOLIDIFY'); md.thickness = 0.075; md.offset = 0
    return o


def mound(z, x):
    return z - HEAP[0] * (x / 1.1) ** 2


def along(rnd, n, width=0.86):
    for i in range(n):
        yield -width + 2 * width * (i + 0.5) / n + rnd.uniform(-0.05, 0.05)


def cheese(z, rnd, spread=1.0):
    top = z
    for x in along(rnd, 34, 0.84 * spread):
        z = mound(top, x)
        y, a = rnd.uniform(-0.24, 0.24), rnd.uniform(0, math.pi)
        dx, dy = math.cos(a) * 0.17, math.sin(a) * 0.12
        tube([(x - dx, y - dy, z + rnd.uniform(-0.05, 0.02)), (x, y, z + rnd.uniform(0.04, 0.11)), (x + dx, y + dy, z + rnd.uniform(-0.05, 0.02))], 0.028,
             mat(rnd.choice(('#ffd23f', '#ffb52e')), 0.4, coat=0.2))


def ruffle(at, r, col, rnd):
    """One torn piece of lettuce: a thin leaf with a wavy, crinkled edge."""
    seg, verts, waves, turn = 28, [(0, 0, 0)], rnd.randint(5, 7), rnd.uniform(0, 6.3)
    for ring, lift in ((0.55, 0.3), (1.0, 1.0)):
        for i in range(seg):
            a = 2 * math.pi * i / seg
            rr = r * ring * (1 + 0.14 * math.sin(a * 3 + turn) * ring)
            verts.append((math.cos(a) * rr, math.sin(a) * rr * 0.8, r * 0.30 * lift * math.sin(a * waves + turn)))
    faces = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
    faces += [(1 + i, 1 + seg + i, 1 + seg + (i + 1) % seg, 1 + (i + 1) % seg) for i in range(seg)]
    o = mesh_obj('leaf', verts, faces, mat(col, 0.55, sss=0.02))
    o.modifiers.new('t', 'SOLIDIFY').thickness = 0.022
    place(o, at, (rnd.uniform(-45, 45), rnd.uniform(-35, 35), rnd.uniform(0, 180)))


def lettuce(z, rnd, spread=1.0):
    for x in along(rnd, 15, 0.82 * spread):
        for y in (-0.14, 0.12):
            ruffle((x + rnd.uniform(-0.05, 0.05), y, mound(z, x) + rnd.uniform(-0.03, 0.06)), rnd.uniform(0.16, 0.21), rnd.choice(('#7ecb4a', '#a3dc62', '#57ad3c')), rnd)


def tomato(z, rnd, spread=1.0):
    for x in along(rnd, 11, 0.76 * spread):
        box((x, rnd.uniform(-0.16, 0.16), mound(z, x) + rnd.uniform(-0.02, 0.06)), (0.17, 0.17, 0.15), mat('#e8413a', 0.25, coat=0.6), 0.045,
            (rnd.uniform(-30, 30), rnd.uniform(-30, 30), rnd.uniform(0, 90)))


def beans(z, rnd, spread=1.0):
    for x in along(rnd, 22, 0.80 * spread):
        ball((x, rnd.uniform(-0.2, 0.2), mound(z, x) + rnd.uniform(-0.03, 0.05)), (0.12, 0.085, 0.075), mat('#7a3b2a', 0.3, coat=0.5), rot=(0, 0, rnd.uniform(0, 180)), seg=16)


HEAP = [0.0]      # how much a filling dips toward the ends: set for a taco, flat in a bowl


FILL = {'beans': beans, 'lettuce': lettuce, 'tomato': tomato, 'cheese': cheese}


def taco(*names, plate=None):
    (plate or plate_)()
    rnd = random.Random(11)
    under = set(bpy.data.objects)
    shell(0.20)
    HEAP[0] = 0.55
    for i, n in enumerate(names):          # layered from the bottom up, like the toppings on a pancake
        FILL[n](1.18 + i * 0.13 if len(names) > 1 else 1.26, rnd, 1.14 - i * 0.04)
    HEAP[0] = 0.0
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - under:      # forward, so it sits in the middle of the plate as the player sees it
        o.location.y -= 0.42


def tortilla(cooked=True):
    look = mat('#f6d991', 0.6, mottle='#e3ac5c', mottle_scale=2.6, bump=0.3, bump_scale=14) if cooked else mat('#fbeec6', 0.2, coat=0.5)
    lathe([(0, 0.10), (1.05, 0.10), (1.12, 0.14), (1.05, 0.18), (0, 0.19)], look, wobble=0.045)


def plate_tortilla():
    plate_(); tortilla()


def bowl_of(name, col, z=0.40):
    def build():
        more.bowl(col)
        rnd = random.Random(21)
        base = {'cheese': '#f5b52c', 'lettuce': '#4fa83c', 'tomato': '#c93830', 'beans': '#63301f'}[name]
        lathe([(0, z + 0.14), (0.55, z + 0.08), (0.95, z)], mat(base, 0.5))
        for dy in (-0.45, -0.1, 0.25, 0.5):
            before = set(bpy.data.objects)
            FILL[name](z + 0.20 - abs(dy) * 0.12, rnd, 0.92 - abs(dy) * 0.55)
            bpy.context.view_layer.update()
            for o in set(bpy.data.objects) - before:
                o.location.y += dy
    return build


def mix_tortilla():
    lathe([(0, 0), (0.62, 0), (0.95, 0.20), (1.16, 0.52), (1.22, 0.80), (1.13, 0.82), (1.05, 0.6), (0, 0.5)], mat('#5cb844', 0.18, coat=0.9))
    lathe([(0, 0.72), (0.7, 0.71), (1.10, 0.67)], mat('#fbe7b0', 0.3, sss=0.06, coat=0.4), wobble=0.02)
    for o in [tortilla]:
        before = set(bpy.data.objects)
        o()
        bpy.context.view_layer.update()
        for n in set(bpy.data.objects) - before:
            n.location = (n.location.x * 0.6 + 0.02, n.location.y * 0.6, n.location.z * 0.6 + 0.74)
            n.scale = [v * 0.6 for v in n.scale]


PARTS = {
    'truck': (truck, 10, 1100),
    'mix_tortilla': (mix_tortilla, 34, 320),
    'raw_tortilla': (lambda: tortilla(False), 40, 320),
    'tortilla': (plate_tortilla, 40, 320),
    'taco_plain': (lambda: taco(), 34, 400),
    'taco_cheese': (lambda: taco('cheese'), 34, 400),
    'taco_two': (lambda: taco('lettuce', 'tomato'), 34, 400),
    'taco_all': (lambda: taco('beans', 'lettuce', 'tomato', 'cheese'), 34, 400),
}
for n, c in (('cheese', '#3f8fd2'), ('lettuce', '#f2a63b'), ('tomato', '#3fae9a'), ('beans', '#e8707c')):
    PARTS['bowl_' + n] = (bowl_of(n, c), 38, 320)

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    out, names = args[0], args[1:] or list(PARTS)
    for name in names:
        build, elev, width = PARTS[name]
        _mats.clear()
        reset(); render_setup(samples=32); studio()
        build()
        frame(elev, width, out=os.path.join(out, name + '.png'))
