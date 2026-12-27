"""Night two: banana and sprinkles, more beds and toys for Rosy, more shop things and picture themes."""
import math, random
from mathutils import Vector
from lib import *
import food, more, settle

RAINBOW = ('#ff4d6d', '#ffb703', '#ffe63b', '#4cd964', '#36c5f0', '#b388ff')


def banana_slice(size=1.0):
    """A coin of banana: creamy face, a darker rim, three soft creases and tiny flecks round the middle. Origin at its middle."""
    o = lathe([(0, -0.065 * size), (0.215 * size, -0.065 * size), (0.248 * size, -0.02 * size), (0.245 * size, 0.035 * size),
               (0.215 * size, 0.065 * size), (0, 0.066 * size)], mat('#fff2bf', 0.4, sss=0.05, coat=0.35), scale=(1.0, 0.92, 1.0))
    bits = [lathe([(0.212 * size, 0.0668 * size), (0.235 * size, 0.0615 * size), (0.249 * size, 0.035 * size)], mat('#f3d377', 0.45))]
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.5
        bits.append(tube([(0, 0, 0.066 * size), (math.cos(a) * 0.14 * size, math.sin(a) * 0.14 * size, 0.064 * size)],
                         [0.014 * size, 0.003 * size], mat('#f7de92', 0.5)))
        for j in (-0.28, 0.28):
            b = a + math.pi / 3 + j
            bits.append(ball((math.cos(b) * 0.062 * size, math.sin(b) * 0.062 * size, 0.064 * size), (0.010 * size, 0.010 * size, 0.006 * size),
                             mat('#b9903f', 0.5), seg=8))
    bpy.context.view_layer.update()
    for x in bits:
        x.parent = o
        x.matrix_parent_inverse = o.matrix_world.inverted()
    return o


def banana_on(rnd, spots, size=1.0, lift=0.0, spread=1.0):
    """Lays slices on whatever is already there, found by looking straight down."""
    out = []
    dg = bpy.context.evaluated_depsgraph_get()
    hits = []
    for x, y in spots:
        x, y = x * spread, y * spread
        hit, loc = bpy.context.scene.ray_cast(dg, Vector((x, y, 6)), Vector((0, 0, -1)))[:2]
        hits.append((x, y, loc.z if hit else 0.3))
    for x, y, z in hits:
        o = banana_slice(size)
        o.location = (x, y, z + 0.085 * size + lift)
        o.rotation_euler = (math.radians(rnd.uniform(-9, 9)), math.radians(rnd.uniform(-9, 9)), rnd.uniform(0, 6.28))
        out.append(o)
    return out


def sprinkles_on(rnd, n, radius, size=1.0, spread=1.0):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    hits = []
    for x, y in more.scatter(rnd, n, radius, 0.10 * size):
        x, y = x * spread, y * spread
        hit, loc = bpy.context.scene.ray_cast(dg, Vector((x, y, 6)), Vector((0, 0, -1)))[:2]
        if hit:
            hits.append(loc.copy())
    for p in hits:
        a = rnd.uniform(0, 6.28)
        d = Vector((math.cos(a), math.sin(a), 0)) * 0.065 * size
        z = Vector((0, 0, 0.022 * size))
        tube([tuple(p - d + z), tuple(p + d + z)], 0.027 * size, mat(rnd.choice(RAINBOW), 0.3, coat=0.6, emit=0.12))


def banana_bowl():
    more.bowl('#7ac6ff')
    rnd = random.Random(21)
    for spots, z in ((more.scatter(rnd, 7, 0.66, 0.40), 0.36), (more.scatter(rnd, 5, 0.48, 0.38), 0.52), (more.scatter(rnd, 3, 0.26, 0.30), 0.68)):
        for x, y in spots:
            o = banana_slice(1.15)
            o.location = (x, y, z)
            o.rotation_euler = (math.radians(rnd.uniform(-22, 22)), math.radians(rnd.uniform(-22, 22)), rnd.uniform(0, 6.28))


def sprinkle_bowl():
    more.bowl('#ff8ac4')
    blob([((0, 0, 0.30), (0.86, 0.86, 0.30))], mat('#fff0f6', 0.6), voxel=0.04, smooth=3)
    rnd = random.Random(33)
    for i in range(260):
        a, r = rnd.uniform(0, 6.28), 0.80 * math.sqrt(rnd.random())
        x, y = math.cos(a) * r, math.sin(a) * r
        z = 0.34 + 0.28 * (1 - (r / 0.86) ** 2) + rnd.uniform(0, 0.05)
        b = rnd.uniform(0, 6.28)
        d = Vector((math.cos(b), math.sin(b), rnd.uniform(-0.3, 0.3))) * 0.085
        p = Vector((x, y, z))
        tube([tuple(p - d), tuple(p + d)], 0.033, mat(RAINBOW[i % 6], 0.3, coat=0.6, emit=0.1))


# ---------- Rosy's beds ----------
def bed4():                                                    # a cloud
    m = mat('#f4f8ff', 0.8, sheen=0.6, emit=0.08)
    for i in range(16):
        a = i * 2 * math.pi / 16
        ball((math.cos(a) * 1.25, math.sin(a) * 1.0, 0.30), 0.34 + 0.06 * (i % 3), m, seg=24)
    blob([((0, 0, 0.20), (1.2, 0.95, 0.24))], mat('#cfe4ff', 0.8, sheen=0.5), voxel=0.05, smooth=4)
    for x, z in ((-1.55, 1.05), (1.45, 1.25), (0.1, 1.55)):
        star3(x, 0.6, z, 0.20)


def star3(x, y, z, r, col='#ffe13a'):
    pts = [(x + math.sin(i * math.pi / 5) * (r if i % 2 == 0 else r * 0.46), y, z + math.cos(i * math.pi / 5) * (r if i % 2 == 0 else r * 0.46)) for i in range(10)]
    mesh_obj('star', pts, [tuple(range(10))], mat(col, 0.3, emit=0.9), False)


def bed5():                                                    # a donut
    dough, icing = mat('#e0a458', 0.55, sss=0.03), mat('#ff7ab8', 0.25, coat=0.8)
    lathe([(0.75, 0.05), (1.45, 0.05), (1.65, 0.34), (1.40, 0.56), (0.80, 0.56), (0.62, 0.32), (0.75, 0.05)], dough)
    lathe([(0.66, 0.40), (0.82, 0.60), (1.38, 0.62), (1.62, 0.40), (1.66, 0.34)], icing, wobble=0.04, seed=8)
    lathe([(0, 0.20), (0.75, 0.22), (0, 0.34)], mat('#fff0d2', 0.85, sheen=0.5))
    rnd = random.Random(2)
    for i in range(46):
        a, r = rnd.uniform(0, 6.28), rnd.uniform(0.86, 1.36)
        p = Vector((math.cos(a) * r, math.sin(a) * r, 0.66))
        b = rnd.uniform(0, 6.28)
        d = Vector((math.cos(b), math.sin(b), 0)) * 0.08
        tube([tuple(p - d), tuple(p + d)], 0.035, mat(RAINBOW[i % 6], 0.3, coat=0.6))


def bed6():                                                    # a racing car
    red, black, white = mat('#e8303a', 0.2, coat=0.9), mat('#26282e', 0.6), mat('#fffaf4', 0.4)
    box((0, 0, 0.45), (3.3, 1.8, 0.55), red, 0.26)
    box((0, 0.78, 0.95), (2.9, 0.28, 0.75), red, 0.13)
    lathe([(0, 0.70), (1.05, 0.70), (1.12, 0.78), (0.95, 0.86), (0, 0.88)], mat('#ffd23a', 0.85, sheen=0.5), scale=(1.15, 0.65, 1))
    for x in (-1.3, 1.3):
        ball((x, -0.93, 0.30), (0.42, 0.20, 0.42), black)
        ball((x, -1.12, 0.30), (0.17, 0.05, 0.17), mat('#d8dce6', 0.2, metal=1))
    ball((0, -0.94, 0.52), (0.30, 0.05, 0.30), white)
    text('1', (0, -1.01, 0.52), 0.42, mat('#26282e', 0.5))
    for x in (-1.0, 1.0):
        ball((x, -0.90, 0.62), (0.13, 0.08, 0.11), mat('#fff6c0', 0.2, emit=1.2))


def bed7():                                                    # a princess bed
    pink, gold = mat('#ff9ac8', 0.85, sheen=0.5, bump=0.4, bump_scale=40), mat('#ffd34d', 0.25, metal=0.8)
    more.cushion_ring('#ff9ac8', '#fff0f8', 1.5)
    for s in (-1, 1):
        tube([(s * 1.35, 0.6, 0.2), (s * 1.35, 0.6, 2.35)], 0.09, gold)
        ball((s * 1.35, 0.6, 2.46), 0.15, gold)
        tube([(s * 1.25, 0.55, 2.25), (s * 1.02, 0.50, 1.55), (s * 1.32, 0.48, 0.85)], [0.20, 0.13, 0.22], pink)
    tube([(-1.35, 0.6, 2.35), (-0.65, 0.55, 2.10), (0, 0.6, 2.45), (0.65, 0.55, 2.10), (1.35, 0.6, 2.35)], 0.15, pink)
    star3(0, 0.45, 2.66, 0.30)


def bed8():                                                    # a space pod
    white, blue = mat('#eef2fa', 0.3, coat=0.7), mat('#3f6fe0', 0.25, coat=0.8)
    lathe([(0, 0), (1.3, 0), (1.62, 0.30), (1.50, 0.60), (1.14, 0.58), (0.95, 0.34), (0, 0.30)], white)
    tube([(math.cos(a) * 1.58, math.sin(a) * 1.58, 0.36) for a in [i * math.pi / 18 for i in range(36)]], 0.09, blue, cyclic=True)
    lathe([(0, 0.34), (0.95, 0.38), (0.80, 0.48), (0, 0.50)], mat('#7b5cc0', 0.85, sheen=0.5))
    for i in range(8):
        a = i * math.pi / 4 + 0.2
        ball((math.cos(a) * 1.62, math.sin(a) * 1.62, 0.36), 0.11, mat(RAINBOW[i % 6], 0.2, emit=1.0), seg=16)
    lathe([(0.40, 0), (0.36, 0.9), (0.16, 1.35), (0, 1.45)], white, loc=(1.05, 0.95, 0.35))
    lathe([(0.17, 1.33), (0.10, 1.45), (0, 1.55)], mat('#e8303a', 0.3, coat=0.6), loc=(1.05, 0.95, 0.35))
    ball((1.05, 0.58, 1.10), (0.15, 0.05, 0.15), mat('#7ff0ff', 0.05, coat=1, emit=0.6))
    star3(-1.3, 0.7, 1.5, 0.22)


# ---------- toys ----------
def toy_carrot():
    tube([(-0.9, 0, 0.35), (0.6, 0, 0.55)], [0.05, 0.38], mat('#ff8a2a', 0.5))
    for a in (-0.5, 0, 0.5):
        tube([(0.75, 0, 0.60), (1.25, a * 0.5, 0.95 + a * 0.35)], [0.12, 0.03], mat('#3f9a3a', 0.5))


def toy_teddy():
    m, p = mat('#b9783f', 0.85, sheen=0.6, bump=0.7, bump_scale=30), mat('#f2d2a0', 0.8)
    ball((0, 0, 0.55), (0.62, 0.50, 0.60), m)
    ball((0, 0, 1.45), 0.52, m)
    for s in (-1, 1):
        ball((s * 0.40, 0, 1.88), 0.22, m)
        ball((s * 0.58, -0.20, 0.72), (0.24, 0.24, 0.34), m, rot=(0, s * 35, 0))
        ball((s * 0.40, -0.40, 0.18), (0.28, 0.30, 0.22), m)
        ball((s * 0.18, -0.47, 1.58), 0.065, mat('#1b1310', 0.2, coat=1))
    ball((0, -0.44, 1.32), (0.23, 0.16, 0.18), p)
    ball((0, -0.60, 1.38), 0.075, mat('#3a241c', 0.3, coat=0.8))
    ball((0, -0.45, 0.55), (0.36, 0.14, 0.38), p)


def toy_rope():
    for k, c in enumerate(('#e8455c', '#3f86d6', '#fffaf4')):
        pts = [(-1.0 + i * 0.125, math.cos(i * 1.1 + k * 2.1) * 0.11, 0.35 + math.sin(i * 1.1 + k * 2.1) * 0.11) for i in range(17)]
        tube(pts, 0.085, mat(c, 0.8, sheen=0.4))
    for x in (-1.12, 1.12):
        ball((x, 0, 0.35), 0.27, mat('#ffd23a', 0.8, sheen=0.4))


# ---------- shop things ----------
def jukebox():
    body = mat('#c23a86', 0.25, coat=0.9)
    box((0, 0, 0.95), (1.7, 0.8, 1.9), body, 0.16)
    lathe([(0, 0), (0.85, 0), (0.85, 0.8), (0, 0.8)], body, loc=(0, 0.40, 1.90), rot=(90, 0, 0))
    for r, c in ((0.74, '#ffe13a'), (0.60, '#36c5f0')):
        tube([(math.cos(a) * r, -0.45, 1.90 + math.sin(a) * r) for a in [i * math.pi / 14 for i in range(15)]], 0.065, mat(c, 0.3, emit=1.2))
    ball((0, -0.44, 1.90), (0.40, 0.06, 0.40), mat('#26222e', 0.3, coat=0.8))
    ball((0, -0.50, 1.90), (0.13, 0.04, 0.13), mat('#ffd34d', 0.3, metal=0.8))
    for i in range(5):
        box((-0.52 + i * 0.26, -0.44, 0.80), (0.12, 0.05, 0.95), mat(RAINBOW[i], 0.3, emit=0.8), 0.04)


def tipjar():
    glass = mat('#dff4ff', 0.03, coat=1, alpha=0.22)
    lathe([(0, 0), (0.75, 0), (0.86, 0.18), (0.86, 1.35), (0.62, 1.58), (0.62, 1.75)], glass)
    lathe([(0.62, 1.73), (0.66, 1.80), (0.58, 1.84)], mat('#ffd34d', 0.25, metal=0.8))
    rnd = random.Random(6)
    coin = mat('#ffc927', 0.25, metal=0.75)
    for i in range(46):
        a, r = rnd.uniform(0, 6.28), 0.62 * math.sqrt(rnd.random())
        o = lathe([(0, 0), (0.17, 0), (0.17, 0.06), (0, 0.07)], coin, loc=(math.cos(a) * r, math.sin(a) * r, 0.06 + i * 0.016))
        o.rotation_euler = (math.radians(rnd.uniform(-25, 25)), math.radians(rnd.uniform(-25, 25)), 0)
    text('TIPS', (0, -0.90, 0.80), 0.42, mat('#e8455c', 0.5))


def aquarium():
    box((0, 0, 0.18), (2.5, 1.0, 0.36), mat('#7a4526', 0.45), 0.08)
    box((0, 0.05, 1.20), (2.3, 0.80, 1.70), mat('#66d0f4', 0.05, coat=1, alpha=0.55, emit=0.35), 0.10)
    box((0, 0.05, 2.10), (2.4, 0.90, 0.14), mat('#26303c', 0.4), 0.05)
    for x, z, c in ((-0.55, 1.45, '#ff8a2a'), (0.50, 0.95, '#ffd23a'), (0.25, 1.65, '#ff5fb0')):
        ball((x, -0.45, z), (0.27, 0.08, 0.17), mat(c, 0.3, coat=0.8, emit=0.25))
        mesh_obj('fin', [(x - 0.22, -0.46, z), (x - 0.48, -0.46, z + 0.18), (x - 0.48, -0.46, z - 0.18)], [(0, 1, 2)], mat(c, 0.3, emit=0.25), False)
        ball((x + 0.12, -0.53, z + 0.04), 0.038, mat('#1b1310', 0.2))
    for x in (-0.95, -0.80, 0.95):
        tube([(x, -0.38, 0.40), (x + 0.10, -0.40, 0.75), (x - 0.04, -0.40, 1.05)], [0.07, 0.06, 0.02], mat('#3f9a3a', 0.5))
    for x, z in ((0.85, 1.35), (0.92, 1.62), (0.80, 1.86)):
        ball((x, -0.46, z), 0.06, mat('#e8fbff', 0.02, coat=1, emit=0.5, alpha=0.6))


def balloons():
    box((0, 0, 0.12), (0.5, 0.5, 0.24), mat('#7b5cc0', 0.3, coat=0.6), 0.07)
    for i, (x, z, c) in enumerate(((-0.75, 2.45, '#ff4d6d'), (0.05, 2.95, '#ffd23a'), (0.80, 2.35, '#36c5f0'), (-0.28, 2.0, '#4cd964'))):
        y = -0.1 if i == 3 else 0.1
        tube([(0, 0, 0.22), (x * 0.45, y, z * 0.55), (x, y, z - 0.50)], 0.014, mat('#fffaf4', 0.5))
        ball((x, y, z), (0.45, 0.40, 0.52), mat(c, 0.15, coat=1))
        lathe([(0.09, 0), (0, 0.10)], mat(c, 0.2, coat=1), loc=(x, y, z - 0.60))


def register():
    body = mat('#2f8f8a', 0.25, coat=0.8)
    box((0, 0, 0.35), (1.9, 1.2, 0.70), body, 0.14)
    box((0, 0.10, 0.95), (1.6, 0.80, 0.55), body, 0.16)
    box((0, 0.38, 1.55), (1.0, 0.16, 0.62), mat('#26303c', 0.3, coat=0.7), 0.06)
    text('$', (0, 0.28, 1.55), 0.46, mat('#6bff9a', 0.3, emit=1.6))
    for r in range(3):
        for c in range(4):
            ball((-0.52 + c * 0.35, -0.36 + r * 0.02, 0.86 + r * 0.14), (0.11, 0.09, 0.08), mat(RAINBOW[(r + c) % 6], 0.25, coat=0.7), seg=14)
    box((0, -0.62, 0.30), (1.3, 0.06, 0.22), mat('#d8dce6', 0.25, metal=0.9), 0.03)


def clover():
    pot = mat('#e8a35c', 0.4, coat=0.5)
    lathe([(0, 0), (0.55, 0), (0.74, 0.80), (0.80, 0.98), (0.62, 0.98), (0, 0.86)], pot)
    leaf = mat('#3fbf4a', 0.4, coat=0.4, emit=0.08)
    tube([(0, 0, 0.9), (0.06, 0, 1.60)], 0.07, mat('#2f8a3a', 0.5))
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        for d in (-0.16, 0.16):
            ball((0.06 + math.cos(a + d) * 0.42, -0.05, 1.85 + math.sin(a + d) * 0.42), (0.28, 0.08, 0.28), leaf)
    ball((0.06, -0.14, 1.85), 0.11, mat('#ffe13a', 0.3, emit=0.6))


# ---------- pictures and plants for the new themes ----------
def art_candy():
    more.frame_picture('#ff7ab8')
    for x, z, r, c in ((-0.55, 1.20, 0.42, '#ff4d6d'), (0.42, 0.95, 0.36, '#36c5f0'), (0.10, 1.45, 0.26, '#4cd964')):
        tube([(x, -0.14, z), (x, -0.14, 0.35)], 0.045, mat('#fffaf4', 0.4))
        ball((x, -0.16, z), (r, 0.07, r), mat(c, 0.2, coat=0.9, emit=0.2))
        tube([(x + math.cos(i * 0.55) * r * i / 22, -0.25, z + math.sin(i * 0.55) * r * i / 22) for i in range(22)], 0.032, mat('#fffaf4', 0.4, emit=0.2))


def art_space():
    more.frame_picture('#7b5cc0')
    box((0, -0.13, 1.0), (2.06, 0.04, 1.56), mat('#1c1c4a', 0.8, emit=0.25), 0.01)
    ball((0.45, -0.17, 1.15), (0.38, 0.06, 0.38), mat('#ffab5e', 0.5, emit=0.3))
    tube([(0.45 + math.cos(a) * 0.66, -0.22, 1.15 + math.sin(a) * 0.17) for a in [i * math.pi / 14 for i in range(28)]], 0.035, mat('#ffe36b', 0.4, emit=0.5), cyclic=True)
    ball((-0.62, -0.17, 0.66), (0.22, 0.05, 0.22), mat('#36c5f0', 0.5, emit=0.4))
    rnd = random.Random(3)
    for i in range(14):
        ball((rnd.uniform(-0.95, 0.95), -0.18, rnd.uniform(0.35, 1.68)), 0.022, mat('#ffffff', 0.3, emit=2), seg=8)


def art_jungle():
    more.frame_picture('#3f8a4a')
    leaf = [mat(c, 0.6, emit=0.2) for c in ('#3f9a3a', '#5fbf4a', '#2f7a44')]
    for i in range(9):
        x, z = -0.85 + i * 0.21, 0.40 + (i % 3) * 0.14
        ball((x, -0.17, z + 0.14), (0.14, 0.04, 0.34), leaf[i % 3], rot=(0, (i % 5 - 2) * 18, 0))
    ball((0, -0.20, 1.10), (0.46, 0.08, 0.42), mat('#e8a03a', 0.6, emit=0.2))
    ball((0, -0.28, 1.10), (0.30, 0.06, 0.28), mat('#f6cf7a', 0.6, emit=0.2))
    for s in (-1, 1):
        ball((s * 0.12, -0.36, 1.17), 0.045, mat('#2a1c18', 0.4))
        ball((s * 0.30, -0.24, 1.45), (0.13, 0.05, 0.13), mat('#e8a03a', 0.6, emit=0.2))
    ball((0, -0.38, 1.03), (0.07, 0.04, 0.05), mat('#8a3a2c', 0.4))


def plant_candy():
    more.pot('#ff7ab8')
    for x, z, c in ((-0.55, 2.0, '#36c5f0'), (0.05, 2.55, '#ff4d6d'), (0.60, 1.9, '#ffd23a')):
        tube([(x * 0.2, 0, 0.9), (x, 0, z)], 0.055, mat('#fffaf4', 0.4))
        ball((x, -0.02, z), (0.36, 0.14, 0.36), mat(c, 0.15, coat=1))
        tube([(x + math.cos(i * 0.55) * 0.36 * i / 24, -0.17, z + math.sin(i * 0.55) * 0.36 * i / 24) for i in range(24)], 0.035, mat('#fffaf4', 0.4))


def plant_space():
    more.pot('#3f6fe0')
    for i, (x, z, r, c) in enumerate(((-0.5, 1.9, 0.30, '#b388ff'), (0.1, 2.6, 0.40, '#36e0b0'), (0.6, 1.75, 0.24, '#ff7ab8'))):
        tube([(x * 0.2, 0, 0.9), (x * 1.2, 0, (z + 0.9) / 2), (x, 0, z)], [0.09, 0.07, 0.05], mat('#5a4ab0', 0.5))
        ball((x, 0, z), r, mat(c, 0.2, emit=0.8))
        for k in range(5):
            a = k * 1.26
            ball((x + math.cos(a) * r * 0.9, -r * 0.6, z + math.sin(a) * r * 0.9), r * 0.16, mat('#fffaf4', 0.3, emit=1.0), seg=10)


def plant_jungle():
    more.pot('#a9713d')
    greens = [mat(c, 0.45, sss=0.03) for c in ('#3f9a3a', '#5fbf4a', '#2f7a44')]
    for i in range(11):
        a = -1.35 + i * 0.27
        tip = (math.sin(a) * 1.35, -0.25 + (i % 3) * 0.2, 1.0 + math.cos(a) * 1.75)
        mid = (math.sin(a) * 0.65, -0.1, 0.95 + math.cos(a) * 1.15)
        tube([(0, 0, 0.9), mid, tip], [0.06, 0.17, 0.02], greens[i % 3])
    ball((0.45, -0.45, 1.85), 0.16, mat('#ff4d6d', 0.4, emit=0.15))


SPRITES = {'bed4': (bed4, 24, 420), 'bed5': (bed5, 30, 420), 'bed6': (bed6, 24, 420), 'bed7': (bed7, 20, 420), 'bed8': (bed8, 26, 420),
           'toy_carrot': (toy_carrot, 16, 220), 'toy_teddy': (toy_teddy, 12, 200), 'toy_rope': (toy_rope, 24, 220),
           'jukebox': (jukebox, 12, 300), 'tipjar': (tipjar, 16, 260), 'aquarium': (aquarium, 12, 360), 'balloons': (balloons, 8, 300),
           'register': (register, 22, 320), 'clover': (clover, 14, 260),
           'art_candy': (art_candy, 0, 320), 'art_space': (art_space, 0, 320), 'art_jungle': (art_jungle, 0, 320),
           'plant_candy': (plant_candy, 10, 300), 'plant_space': (plant_space, 10, 300), 'plant_jungle': (plant_jungle, 10, 340)}
