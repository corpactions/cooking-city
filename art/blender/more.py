"""Days 2 to 6: waffles, toppings, cocoa, upgrade shop things, Rosy's things and decorations."""
import math, random
import bpy
from mathutils import Matrix, Vector
from lib import *
import food
import parts
import settle

# ---------- plates ----------


def waffle(z=0.0, s=1.0):
    golden = mat('#dd9530', 0.45, sss=0.03, coat=0.2, mottle='#eeb04a', mottle_scale=2.4, bump=0.3, bump_scale=20)
    ridge = mat('#c9801f', 0.4, coat=0.25, mottle='#dc9835', mottle_scale=3)
    w = 1.7 * s
    box((0, 0, z + 0.11 * s), (w, w, 0.22 * s), golden, 0.16 * s)
    for i in range(5):
        p = (i - 2) * 0.36 * s
        box((p, 0, z + 0.25 * s), (0.10 * s, w * 0.92, 0.11 * s), ridge, 0.045 * s)
        box((0, p, z + 0.25 * s), (w * 0.92, 0.10 * s, 0.11 * s), ridge, 0.045 * s)


# Every topping is a real piece that is dropped where it would be sprinkled and stays where it lands (settle.py).
SLICES, BERRIES, CHIPS = 'slices', 'berries', 'chips'


def scatter(rnd, n, radius, gap, avoid=()):
    """Uneven random spots, never closer than `gap`, keeping off the (x, y, reach) circles in `avoid`."""
    out = []
    for _ in range(6000):
        if len(out) == n:
            break
        a, k = rnd.uniform(0, 2 * math.pi), radius * math.sqrt(rnd.random())
        x, y = math.cos(a) * k, math.sin(a) * k
        if all(math.hypot(x - u, y - v) >= gap for u, v in out) and \
                all(math.hypot(x - u, y - v) >= w for u, v, w in avoid):
            out.append((x, y))
    return out


def slice_piece(variant, size):
    o = food.slice_mesh(variant)
    o.data.transform(Matrix.Scale(size, 4))
    return o


def sprinkle(kind, spots, rnd, size=1.0, spread=1.0):
    """Drops one kind of topping at these spots and returns the pieces."""
    out = []
    for i, spot in enumerate(spots):
        x, y = spot[0] * spread, spot[1] * spread
        if kind == SLICES:                   # (x, y, way the point faces): cut side up
            out.append(settle.drop(slice_piece(i + len(spots), 0.72 * size * rnd.uniform(0.93, 1.07)), x, y,
                                   spot[2], rnd.uniform(-7, 7), roll=0.99))
        elif kind == BERRIES:
            o = parts.blueberry_mesh(rnd.randrange(40), 0.148 * size * rnd.uniform(0.88, 1.08))
            out.append(settle.drop(o, x, y, rnd.uniform(0, 360), rnd.uniform(-45, 65), roll=0.995))
        else:                                # some chips land on their side
            o = parts.chip_mesh(rnd.randrange(40), 0.115 * size * rnd.uniform(0.85, 1.12))
            tilt = rnd.uniform(70, 100) if rnd.random() < 0.3 else rnd.uniform(-20, 20)
            out.append(settle.drop(o, x, y, rnd.uniform(0, 360), tilt, roll=0.9))
    return out


# bottom to top: cream first, then chips, then blueberries, strawberries
LAYERS = ('cream', 'choc', 'blue', 'berry', 'banana', 'sprinkle')


def topped(base, tops):
    def build():
        food.plate()
        if base == 'waffle':
            waffle(0.11)
        else:
            food.pancake(0.11, 1.05, 1)
        stack = [t for t in LAYERS if t in tops]
        key = base + ''.join(stack)
        rnd = random.Random(sum(map(ord, key)))
        swirl = None
        if 'cream' in stack:                 # piped on; lower and wider when something goes on top
            shape = (0.90, 0.95) if len(stack) == 1 else (1.05, 0.55)
            at = (-0.04, -0.12, food.surface(0, 0) - 0.012)
            if len(stack) > 1:               # pieces drop onto a simple stand-in: the detailed one is far too slow
                swirl = parts.cream_mesh(*shape, seg=64, rows=48)
                swirl.location = at
                bpy.context.view_layer.update()
        ground = [o for o in bpy.context.scene.objects if o.type == 'MESH']
        pieces = []
        new = [t for t in stack if t in ('banana', 'sprinkle')]
        stack, everything = [t for t in stack if t not in new], stack
        over = [t for t in stack if t != 'cream']
        spread = 0.86 if base == 'waffle' else 1.0
        if stack == ['berry']:
            pieces += sprinkle(SLICES, ((-0.34, -0.14, -55), (0.36, -0.04, 75), (-0.02, 0.36, 188), (0.06, -0.40, 8)), rnd, 0.95, spread=spread)
        elif stack == ['blue']:
            pieces += sprinkle(BERRIES, scatter(rnd, 12, 0.68, 0.30), rnd, spread=spread)
            pieces += sprinkle(BERRIES, ((0.05, 0.02), (-0.22, 0.12)), rnd, spread=spread)
        elif stack == ['choc']:
            pieces += sprinkle(CHIPS, scatter(rnd, 22, 0.70, 0.19), rnd, spread=spread)
            pieces += sprinkle(CHIPS, scatter(rnd, 4, 0.30, 0.15), rnd, spread=spread)
        elif stack == ['cream', 'berry']:    # pressed into the cream, gathered near the top
            for i, (x, y, turn) in enumerate(((-0.39, -0.24, -55), (0.33, -0.22, 58), (-0.03, 0.27, 182))):
                pieces.append(settle.sit(slice_piece(i + 1, 0.58), x, y, turn, lean=0.5, sink=0.035))
        elif stack == ['cream', 'blue']:
            for x, y in scatter(rnd, 9, 0.46, 0.29):
                o = parts.blueberry_mesh(rnd.randrange(40), 0.140)
                pieces.append(settle.sit(o, x - 0.04, y - 0.12, rnd.uniform(0, 360), lean=0.3, sink=0.04))
        elif stack == ['cream', 'choc']:
            for x, y in scatter(rnd, 18, 0.50, 0.17):
                o = parts.chip_mesh(rnd.randrange(40), 0.105)
                pieces.append(settle.sit(o, x - 0.04, y - 0.12, rnd.uniform(0, 360), lean=0.8, sink=0.015))
        elif over == ['blue', 'berry']:
            slices = ((-0.34, -0.10, -40), (0.36, 0.20, 100))
            pieces += sprinkle(SLICES, slices, rnd, spread=spread)
            pieces += sprinkle(BERRIES, scatter(rnd, 9, 0.70, 0.29, [(x, y, 0.40) for x, y, _ in slices]), rnd, spread=spread)
        elif over == ['choc', 'berry']:
            slices = ((-0.30, -0.08, -30), (0.34, 0.12, 110))
            pieces += sprinkle(SLICES, slices, rnd, spread=spread)
            pieces += sprinkle(CHIPS, scatter(rnd, 14, 0.74, 0.19, [(x, y, 0.38) for x, y, _ in slices]), rnd, spread=spread)
        elif over == ['choc', 'blue']:
            pieces += sprinkle(BERRIES, scatter(rnd, 7, 0.62, 0.33), rnd, spread=spread)
            pieces += sprinkle(CHIPS, scatter(rnd, 13, 0.72, 0.19), rnd, spread=spread)
        stack = everything
        if pieces:
            settle.check(pieces, ground, key)
        if 'banana' in stack or 'sprinkle' in stack:    # laid on last, over whatever is there
            import extra2
            bpy.context.view_layer.update()
            if 'banana' in stack:
                if len(stack) == 1:
                    extra2.banana_on(rnd, ((-0.42, -0.20), (0.40, -0.16), (-0.02, 0.36), (0.05, -0.42), (-0.02, -0.02)), 1.0, spread=spread)
                else:
                    extra2.banana_on(rnd, ((-0.52, 0.22), (0.50, -0.32), (0.10, 0.50)), 0.92, spread=spread)
            if 'sprinkle' in stack:
                extra2.sprinkles_on(rnd, 70 if len(stack) == 1 else 44, 0.80, 1.05, spread=spread)
        if 'cream' in stack:
            if swirl:
                bpy.data.objects.remove(swirl)
            parts.cream_mesh(*shape).location = at
    return build


def waffle_alone():
    waffle()


# ---------- waffle iron ----------
def iron(state):
    def build():
        body = mat('#3f8f8a', 0.25, coat=0.8)
        plate = mat('#50545c', 0.3, metal=0.75)
        chrome = mat('#c9ced6', 0.2, metal=1)
        lathe([(0, 0), (1.30, 0), (1.42, 0.12), (1.38, 0.46), (1.18, 0.52), (0, 0.52)], body)

        ridge = mat('#6b7079', 0.35, metal=0.7)

        def ridges(at, lean):
            """Waffle pockets: ridges cut to fit inside the round plate, lying flat on it."""
            turn = Matrix.Translation(at) @ Matrix.Rotation(math.radians(lean), 4, 'X')
            for i in range(5):
                p = (i - 2) * 0.38
                half = math.sqrt(1.02 ** 2 - p * p)
                for size, spot in (((0.09, half * 2, 0.08), (p, 0, 0.03)), ((half * 2, 0.09, 0.08), (0, p, 0.03))):
                    o = box((0, 0, 0), size, ridge, 0.03)
                    o.matrix_world = turn @ Matrix.Translation(spot)
        lathe([(0, 0.52), (1.14, 0.52), (1.14, 0.57), (0, 0.575)], plate)
        tube([(0, -1.40, 0.30), (0, -1.72, 0.28)], 0.13, mat('#2f3238', 0.5))
        if state == 'closed':
            lathe([(0, 0.60), (1.30, 0.60), (1.38, 0.74), (1.16, 1.06), (0.5, 1.22), (0, 1.24)], body)
            lathe([(1.34, 0.62), (1.42, 0.68), (1.34, 0.74)], chrome)
            tube([(-0.34, -1.20, 0.90), (-0.34, -1.55, 0.95), (0.34, -1.55, 0.95), (0.34, -1.20, 0.90)], 0.10, mat('#2f3238', 0.5))
            ball((0, -0.62, 1.20), (0.17, 0.17, 0.09), mat('#fdf6e6', 0.3, coat=0.6))
        else:
            if state == 'filled':
                lathe([(0, 0.57), (1.02, 0.57), (1.05, 0.64), (0.92, 0.72), (0, 0.74)],
                      mat('#eeb76a', 0.3, sss=0.05, coat=0.3), wobble=0.07, seed=6)
            else:
                ridges((0, 0, 0.575), 0)
            # lid standing open at the back, on its hinge
            lathe([(0, 0), (1.30, 0), (1.38, 0.12), (1.16, 0.40), (0, 0.52)], body, loc=(0, 1.55, 1.62), rot=(-80, 0, 0))
            lathe([(0, -0.05), (1.14, -0.05), (1.14, 0), (0, 0)], plate, loc=(0, 1.55, 1.62), rot=(-80, 0, 0))
            ridges((0, 1.55 - 0.05, 1.61), 100)
            tube([(-0.5, 1.33, 0.42), (0.5, 1.33, 0.42)], 0.11, chrome)
    return build


# ---------- toppings and cocoa ----------
def bowl(col):
    lathe([(0, 0), (0.70, 0), (1.02, 0.28), (1.10, 0.55), (1.02, 0.56), (0.90, 0.36), (0, 0.22)], mat(col, 0.2, coat=0.8))


def bowlful(kind, col, spots_by_layer, size, seed, name):
    """A bowl with real pieces tipped into it, layer on layer."""
    bowl(col)
    ground = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    rnd = random.Random(seed)
    pieces = []
    for spots in spots_by_layer(rnd):
        pieces += sprinkle(kind, spots, rnd, size)
    settle.check(pieces, ground, name)


def blue_bowl():
    bowlful(BERRIES, '#f2c94c', lambda r: (scatter(r, 14, 0.72, 0.30), scatter(r, 10, 0.60, 0.30), scatter(r, 6, 0.40, 0.30)),
            1.15, 5, 'blue_bowl')


def choc_bowl():
    bowlful(CHIPS, '#6fbf8b', lambda r: (scatter(r, 30, 0.74, 0.20), scatter(r, 24, 0.62, 0.20), scatter(r, 14, 0.45, 0.20),
                                        scatter(r, 6, 0.25, 0.18)), 1.2, 9, 'choc_bowl')



def stove_base():
    """The griddle's red body and knobs, so every station is part of the same stove."""
    box((0, 0, 0.30), (4.6, 3.1, 0.60), mat('#d94f45', 0.25, coat=0.8), 0.22)
    for x in (-1.5, 1.5):
        ball((x, -1.57, 0.28), (0.23, 0.13, 0.23), mat('#f5f0e8', 0.25, coat=0.6))
        box((x, -1.70, 0.34), (0.06, 0.04, 0.18), mat('#44464d', 0.4), 0.015)
    ball((0, -1.56, 0.30), (0.10, 0.05, 0.10), mat('#7dff8a', 0.3, emit=2.5))


def stand_drink():
    stove_base()
    box((0, 0.02, 0.62), (4.34, 2.80, 0.10), mat('#c9ced6', 0.2, metal=1), 0.05)
    for i in range(9):   # a drip grate where the glass stands
        box((-1.6 + i * 0.4, 0.02, 0.68), (0.14, 2.3, 0.06), mat('#8d949e', 0.3, metal=1), 0.02)


def stand_iron(state):
    def build():
        stove_base()
        red = mat('#d94f45', 0.25, coat=0.8)
        iron_m = mat('#2f3238', 0.30, metal=0.75, bump=0.12, bump_scale=60)
        chrome = mat('#c9ced6', 0.2, metal=1)
        ridge = mat('#6b7079', 0.35, metal=0.7)
        box((0, 0.02, 0.62), (4.34, 2.80, 0.10), chrome, 0.05)
        if state == 'closed':
            box((0, 0.02, 0.95), (4.15, 2.62, 0.62), red, 0.25)
            tube([(-0.6, -1.25, 1.0), (-0.6, -1.65, 1.05), (0.6, -1.65, 1.05), (0.6, -1.25, 1.0)], 0.13, mat('#2f3238', 0.5))
            return
        box((0, 0.02, 0.68), (4.0, 2.5, 0.10), iron_m, 0.04)
        for i in range(8):
            box((-1.75 + i * 0.5, 0.02, 0.77), (0.11, 2.3, 0.10), ridge, 0.03)
        for j in range(5):
            box((0, -1.08 + j * 0.55, 0.77), (3.8, 0.11, 0.10), ridge, 0.03)
        if state == 'filled':
            blob([((x * 0.75, y * 0.55, 0.80), (0.55, 0.45, 0.10)) for x in (-1.4, 0, 1.4) for y in (-1, 0, 1)],
                 mat('#f7d77a', 0.35, coat=0.3), voxel=0.04, smooth=8)
        box((0, 1.62, 1.55), (4.15, 0.34, 1.75), red, 0.16)      # the lid, standing open at the back
        box((0, 1.43, 1.55), (3.7, 0.06, 1.35), iron_m, 0.03)
    return build


def mug_shape(full):
    m = mat('#e4574f', 0.2, coat=0.8)
    lathe([(0, 0), (0.62, 0), (0.74, 1.2), (0.66, 1.22), (0.55, 0.14), (0, 0.14)], m)
    tube([(0.68, 0, 0.95), (1.14, 0, 0.82), (1.10, 0, 0.45), (0.66, 0, 0.30)], 0.11, m)
    if full:
        lathe([(0, 1.12), (0.66, 1.12)], mat('#7a431f', 0.3, coat=0.4))
        for x, y, r in ((-0.22, -0.05, 0.21), (0.20, 0.04, 0.19), (0.0, 0.22, 0.17)):
            box((x, y, 1.20), (r * 1.5, r * 1.5, r), mat('#fff6ea', 0.5, sss=0.06), 0.07, (8, -8, 25))


def cocoa():
    mug_shape(True)


def mug_empty():
    mug_shape(False)


def cocoa_pot():
    body = mat('#c9702f', 0.22, metal=0.85)
    lathe([(0, 0), (0.80, 0), (0.98, 0.35), (0.92, 1.25), (0.66, 1.55), (0, 1.58)], body)
    lathe([(0.68, 1.55), (0.50, 1.76), (0, 1.84)], mat('#d98240', 0.22, metal=0.85))
    ball((0, 0, 1.95), 0.17, mat('#3d2418', 0.35, coat=0.6))
    tube([(-0.85, 0, 0.75), (-1.30, 0, 1.05), (-1.45, 0, 1.55)], [0.19, 0.12, 0.09], body)
    tube([(0.86, 0, 1.30), (1.38, 0, 1.18), (1.34, 0, 0.55), (0.92, 0, 0.40)], 0.11, mat('#3d2418', 0.35, coat=0.6))
    for dx in (-0.25, 0.28):
        ball((dx, -0.93, 0.75), (0.17, 0.06, 0.14), mat('#fff6ea', 0.4, coat=0.5))


# ---------- upgrade shop ----------
def clock():
    lathe([(0, 0), (1.0, 0), (1.05, 0.22), (0.90, 0.34), (0, 0.34)], mat('#4a8fd4', 0.2, coat=0.8), loc=(0, 0.2, 1.1), rot=(90, 0, 0))
    ball((0, -0.16, 1.1), (0.82, 0.05, 0.82), mat('#fffaf0', 0.3, coat=0.6))
    ink = mat('#4a2a1e', 0.5)
    tube([(0, -0.23, 1.1), (0, -0.23, 1.65)], 0.055, ink)
    tube([(0, -0.23, 1.1), (0.38, -0.23, 0.92)], 0.065, mat('#e4574f', 0.3, coat=0.6))
    ball((0, -0.26, 1.1), 0.10, ink)
    for a in range(12):
        c, s = math.cos(a * math.pi / 6), math.sin(a * math.pi / 6)
        ball((c * 0.68, -0.21, 1.1 + s * 0.68), 0.04, ink, seg=10)
    for s in (-1, 1):
        ball((s * 0.68, 0.05, 2.02), (0.30, 0.22, 0.24), mat('#ffc53d', 0.25, metal=0.8), rot=(0, s * 35, 0))
        tube([(s * 0.55, 0.05, 0.35), (s * 0.72, 0.0, 0.05)], 0.09, mat('#ffc53d', 0.25, metal=0.8))


def warmer():
    """A counter heat lamp: every part is joined to the next, from tray to post to arm to lamp."""
    steel = mat('#c9ced6', 0.2, metal=1)
    red = mat('#d94f45', 0.25, coat=0.8)
    shade = mat('#2f8f8a', 0.3, coat=0.6)
    box((0, 0, 0.12), (2.6, 1.6, 0.24), red, 0.09)
    lathe([(0, 0.24), (0.86, 0.24), (0.94, 0.31), (0.86, 0.32), (0, 0.29)], mat('#fffaf0', 0.2, coat=0.7))
    for i in range(3):
        food.pancake(0.29 + i * 0.19, 0.60, i + 2)
    for s in (-1, 1):
        tube([(s * 1.14, 0.30, 0.2), (s * 1.14, 0.30, 2.05)], 0.09, steel)
        ball((s * 1.14, 0.30, 2.07), 0.12, steel)
    tube([(-1.14, 0.30, 2.05), (1.14, 0.30, 2.05)], 0.09, steel)
    tube([(0, 0.30, 2.05), (0, 0.10, 1.98), (0, 0.02, 1.80)], 0.08, steel)        # arm down to the lamp
    lathe([(0.82, 1.32), (0.74, 1.52), (0.46, 1.72), (0.16, 1.84), (0, 1.86)], shade)
    lathe([(0.82, 1.32), (0.76, 1.30), (0, 1.36)], mat('#ffc861', 0.4, emit=5))    # glowing underside


def fridge():
    body = mat('#8fd0c8', 0.22, coat=0.8)
    box((0, 0, 1.25), (1.7, 1.1, 2.5), body, 0.30)
    box((0, -0.56, 1.72), (1.52, 0.06, 1.28), mat('#a5ddd6', 0.22, coat=0.8), 0.08)
    box((0, -0.56, 0.52), (1.52, 0.06, 0.82), mat('#a5ddd6', 0.22, coat=0.8), 0.08)
    steel = mat('#dfe4ea', 0.2, metal=1)
    for z0, z1 in ((1.35, 1.95), (0.45, 0.75)):
        tube([(-0.56, -0.57, z0), (-0.56, -0.68, z0 + 0.06), (-0.56, -0.68, z1 - 0.06), (-0.56, -0.57, z1)], 0.06, steel)
    magnet = food.slice_mesh(2)                    # a cut strawberry magnet, flat against the door
    magnet.scale = (0.52, 0.52, 0.52)
    magnet.rotation_euler = (math.radians(90), 0, math.radians(0))
    magnet.location = (0.30, -0.69, 1.82)
    for s in (-1, 1):
        ball((s * 0.6, -0.2, 0.0), 0.12, mat('#3d4c5c', 0.5))


def sofa():
    cloth = mat('#e8718d', 0.85, sheen=0.5, bump=0.5, bump_scale=40)
    dark = mat('#d85a78', 0.85, sheen=0.5, bump=0.5, bump_scale=40)
    box((0, 0.1, 0.45), (2.9, 1.2, 0.55), dark, 0.22)
    box((0, 0.55, 1.15), (2.9, 0.42, 1.25), cloth, 0.21)
    for s in (-1, 1):
        box((s * 0.66, -0.05, 0.80), (1.22, 0.95, 0.34), cloth, 0.16)
        box((s * 1.55, 0.05, 0.75), (0.42, 1.25, 0.95), dark, 0.20)
        tube([(s * 1.4, -0.4, 0.2), (s * 1.45, -0.42, 0.0)], 0.09, mat('#7a4526', 0.45))
    box((-0.62, 0.20, 1.22), (0.66, 0.24, 0.62), mat('#ffd35c', 0.85, sheen=0.5), 0.13, (0, 14, 0))


def seat():
    wood = mat('#fdf1da', 0.45)
    box((0, 0.45, 1.55), (2.9, 0.12, 1.9), mat('#a9dcf8', 1.0, emit=0.55), 0.02)
    for x in (-1.45, 0, 1.45):
        box((x, 0.36, 1.55), (0.14, 0.14, 2.0), wood, 0.04)
    for z in (0.60, 2.52):
        box((0, 0.36, z), (3.05, 0.14, 0.14), wood, 0.04)
    ball((0.62, 0.34, 2.02), (0.30, 0.04, 0.30), mat('#ffd84d', 0.8, emit=0.6))
    box((0, 0.0, 0.34), (3.1, 0.95, 0.55), mat('#a5602f', 0.45), 0.08)
    box((0, -0.02, 0.72), (2.95, 0.88, 0.24), mat('#4a8fd4', 0.85, sheen=0.5, bump=0.5, bump_scale=40), 0.11)
    for x, c in ((-1.05, '#ffd35c'), (1.05, '#e8718d')):
        box((x, 0.14, 1.12), (0.62, 0.26, 0.58), mat(c, 0.85, sheen=0.5), 0.13, (0, x * 9, 0))


def radio():
    box((0, 0, 0.75), (2.3, 0.85, 1.4), mat('#f08c2e', 0.25, coat=0.8), 0.30)
    ball((-0.55, -0.42, 0.72), (0.50, 0.10, 0.50), mat('#5c3018', 0.6))
    for r in (0.36, 0.22, 0.09):
        tube([(-0.55 + math.cos(a) * r, -0.53, 0.72 + math.sin(a) * r) for a in [i * math.pi / 10 for i in range(20)]],
             0.028, mat('#ffe3b5', 0.4), cyclic=True)
    box((0.55, -0.44, 0.98), (0.78, 0.04, 0.30), mat('#fff3d0', 0.3, emit=0.3), 0.04)
    for x in (0.34, 0.78):
        ball((x, -0.45, 0.46), (0.15, 0.10, 0.15), mat('#fdf6e6', 0.3, coat=0.6))
    tube([(0.8, 0.1, 1.4), (1.35, 0.1, 2.35)], 0.03, mat('#c9ced6', 0.2, metal=1))
    note = mat('#4a8fd4', 0.3, coat=0.6, emit=0.2)
    for x, z in ((-1.05, 1.85), (-0.35, 2.15)):
        ball((x, -0.2, z), (0.17, 0.08, 0.13), note, rot=(0, -20, 0))
        tube([(x + 0.14, -0.2, z), (x + 0.14, -0.2, z + 0.55), (x + 0.36, -0.2, z + 0.38)], 0.04, note)


# ---------- Rosy's things ----------
def cushion_ring(rim, pad, r=1.55):
    k = r / 1.55
    lathe([(0, 0), (1.25 * k, 0), (1.55 * k, 0.22), (1.45 * k, 0.50), (1.12 * k, 0.56), (0.95 * k, 0.36), (0, 0.32)],
          mat(rim, 0.85, sheen=0.5, bump=0.5, bump_scale=40))
    lathe([(0, 0.34), (0.85 * k, 0.34), (0.96 * k, 0.40), (0.8 * k, 0.46), (0, 0.48)], mat(pad, 0.85, sheen=0.5, bump=0.4, bump_scale=40))


def bone(x, y, z, s, col='#fdf4e0'):
    m = mat(col, 0.45, coat=0.3)
    tube([(x - 0.36 * s, y, z), (x + 0.36 * s, y, z)], 0.11 * s, m)
    for a in (-1, 1):
        for b in (-1, 1):
            ball((x + a * 0.40 * s, y, z + b * 0.11 * s), 0.15 * s, m, seg=20)


def bed1():
    cushion_ring('#e8718d', '#fff0d2')
    bone(0, -1.42, 0.30, 0.55)


def bed2():
    cushion_ring('#7b5cc0', '#ffe3a1')
    for i in range(12):
        a = 2 * math.pi * i / 12
        ball((math.cos(a) * 1.38, math.sin(a) * 1.38, 0.57), 0.11, mat('#ffd34d', 0.4, coat=0.4), seg=16)
    box((0, 0.85, 0.72), (1.25, 0.42, 0.48), mat('#8fd0c8', 0.85, sheen=0.5), 0.20)
    bone(0, -1.46, 0.30, 0.6)


def bed3():
    wood = mat('#e4574f', 0.45)
    cream = mat('#fff0d2', 0.6)
    box((0, 0.75, 0.95), (2.7, 0.25, 1.9), cream, 0.06)
    mesh_obj('gable', [(-1.35, 0.62, 1.88), (1.35, 0.62, 1.88), (0, 0.62, 2.85)], [(0, 1, 2)], cream, False)
    for s in (-1, 1):
        box((s * 0.74, 0.35, 2.42), (1.85, 1.25, 0.16), wood, 0.05, (0, s * 35, 0))
        box((s * 1.35, 0.55, 0.95), (0.20, 0.55, 1.9), cream, 0.05)
    cushion_ring('#4a8fd4', '#fff0d2', 1.42)
    bone(0, 0.56, 2.22, 0.85, '#ffd35c')


def toy_ball():
    """A smooth beach ball: the stripes are painted on, so nothing cuts through anything."""
    o = ball((0, 0, 0.95), 0.97, mat('#e4574f', 0.25, coat=0.8), seg=96)
    for col in ('#fff6ea', '#3f86d6', '#ffd23a', '#fff6ea', '#4caf50'):
        o.data.materials.append(mat(col, 0.25, coat=0.8))
    for f in o.data.polygons:
        a = math.atan2(f.center.y, f.center.x) % (2 * math.pi)
        f.material_index = int(a / (2 * math.pi) * 6) % 6
    o.rotation_euler = (math.radians(32), math.radians(-18), math.radians(12))
    cap = ball((0, 0, 0.955), (0.17, 0.17, 0.035), mat('#fff6ea', 0.25, coat=0.8))
    cap.parent = o


def toy_bone():
    bone(0, 0, 0.4, 2.2, '#8fd0f5')


def toy_duck():
    y = mat('#ffd23a', 0.3, coat=0.7)
    blob([((0, 0.1, 0.55), (0.85, 0.72, 0.55)), ((0.60, 0.25, 0.85), (0.30, 0.30, 0.30))], y, voxel=0.03)
    ball((-0.35, -0.12, 1.30), 0.50, y)
    ball((-0.55, -0.58, 1.18), (0.26, 0.22, 0.11), mat('#f57f17', 0.3, coat=0.6))
    for x in (-0.52, -0.18):
        ball((x, -0.56, 1.45), 0.075, mat('#1b1310', 0.2, coat=1))
        ball((x - 0.025, -0.63, 1.48), 0.024, mat('#ffffff', 0.3, emit=1.2))
    ball((0.22, -0.60, 0.62), (0.45, 0.14, 0.26), mat('#ffbf1f', 0.3, coat=0.6), rot=(0, -12, 0))


# ---------- decorations ----------
def frame_picture(edge):
    box((0, 0, 1.0), (2.4, 0.16, 1.9), mat(edge, 0.4, coat=0.5), 0.09)
    box((0, -0.09, 1.0), (2.08, 0.05, 1.58), mat('#bfe6fa', 0.8, emit=0.3), 0.02)


def art_rainbow():
    frame_picture('#f4bb35')
    for i, c in enumerate(('#e4574f', '#f08c2e', '#ffd23a', '#4caf50', '#4a8fd4', '#7b5cc0')):
        r = 0.86 - i * 0.10
        tube([(math.cos(a) * r, -0.14, 0.42 + math.sin(a) * r) for a in [j * math.pi / 14 for j in range(15)]],
             0.055, mat(c, 0.6, emit=0.25))
    for x in (-0.72, 0.72):
        for dx, r in ((0, 0.20), (-0.18, 0.14), (0.18, 0.14)):
            ball((x + dx, -0.2, 0.46), (r, 0.05, r * 0.75), mat('#ffffff', 0.8, emit=0.4))


def art_beach():
    frame_picture('#c9874a')
    box((0, -0.13, 0.52), (2.06, 0.04, 0.60), mat('#f2d290', 0.9, emit=0.2), 0.01)
    box((0, -0.135, 0.92), (2.06, 0.04, 0.30), mat('#2fa3c9', 0.6, emit=0.2), 0.01)
    ball((0.55, -0.15, 1.45), (0.24, 0.04, 0.24), mat('#ffd23a', 0.7, emit=0.7))
    for dx in (-0.55, -0.15):
        mesh_obj('sail', [(dx, -0.17, 1.02), (dx + 0.26, -0.17, 1.02), (dx + 0.10, -0.17, 1.48)], [(0, 1, 2)],
                 mat('#fffaf0', 0.6, emit=0.3), False)


def pot(col):
    lathe([(0, 0), (0.55, 0), (0.74, 0.82), (0.80, 1.0), (0.62, 1.0), (0, 0.88)], mat(col, 0.3, coat=0.6))


def plant_rainbow():
    pot('#7b5cc0')
    leaf = mat('#3f9a3a', 0.5)
    for i, (c, x, z, y) in enumerate((('#e4574f', -0.62, 2.05, 0.0), ('#f08c2e', 0.0, 2.55, 0.1), ('#ffd23a', 0.62, 2.05, 0.0),
                                      ('#4a8fd4', -0.32, 1.62, -0.45), ('#e0589a', 0.34, 1.66, -0.45))):
        tube([(x * 0.2, y * 0.4, 0.9), (x, y, z)], 0.045, leaf)
        ball((x * 0.7, y - 0.05, z * 0.62), (0.26, 0.06, 0.13), leaf, rot=(0, x * 50, 0))
        for k in range(6):
            a = k * math.pi / 3
            ball((x + math.cos(a) * 0.22, y - 0.06, z + math.sin(a) * 0.22), (0.17, 0.08, 0.17), mat(c, 0.45), seg=20)
        ball((x, y - 0.14, z), 0.14, mat('#fff3b0', 0.4), seg=20)


def plant_beach():
    pot('#e8a35c')
    trunk = mat('#a9713d', 0.7, bump=0.5, bump_scale=18)
    tube([(0, 0, 0.9), (0.10, 0, 1.6), (0.30, 0, 2.35)], [0.17, 0.13, 0.11], trunk)
    greens = [mat(c, 0.45, sss=0.03) for c in ('#3f9a3a', '#5fae46')]
    for i in range(7):
        a = 2 * math.pi * i / 7
        tube([(0.30, 0, 2.38), (0.30 + math.cos(a) * 0.62, math.sin(a) * 0.4, 2.72),
              (0.30 + math.cos(a) * 1.22, math.sin(a) * 0.8, 2.18)], [0.09, 0.17, 0.02], greens[i % 2])
    for x in (0.18, 0.46):
        ball((x, -0.14, 2.22), 0.17, mat('#7a4a24', 0.5))


SPRITES = {
    'waffle': (waffle_alone, 40, 360),
    'iron_open': (iron('open'), 32, 440),
    'iron_filled': (iron('filled'), 32, 440),
    'iron_closed': (iron('closed'), 32, 440),
    'blue_bowl': (blue_bowl, 26, 320),
    'choc_bowl': (choc_bowl, 26, 320),
    'stand_drink': (stand_drink, 40, 600),
    'stand_iron_open': (stand_iron('open'), 40, 600),
    'stand_iron_filled': (stand_iron('filled'), 40, 600),
    'stand_iron_closed': (stand_iron('closed'), 40, 600),
    'cocoa': (cocoa, 20, 260),
    'mug_empty': (mug_empty, 20, 200),
    'cocoa_pot': (cocoa_pot, 14, 340),
    'clock': (clock, 8, 320),
    'warmer': (warmer, 24, 360),
    'fridge': (fridge, 10, 300),
    'sofa': (sofa, 20, 420),
    'seat': (seat, 14, 420),
    'radio': (radio, 14, 360),
    'bed1': (bed1, 28, 420),
    'bed2': (bed2, 28, 420),
    'bed3': (bed3, 22, 420),
    'toy_ball': (toy_ball, 16, 180),
    'toy_bone': (toy_bone, 24, 220),
    'toy_duck': (toy_duck, 14, 220),
    'art_rainbow': (art_rainbow, 0, 320),
    'art_beach': (art_beach, 0, 320),
    'plant_rainbow': (plant_rainbow, 10, 300),
    'plant_beach': (plant_beach, 10, 340),
}

PAIRS = [(), ('cream',), ('berry',), ('blue',), ('choc',), ('cream', 'berry'), ('cream', 'blue'), ('cream', 'choc'),
         ('berry', 'blue'), ('berry', 'choc'), ('blue', 'choc'), ('banana',), ('sprinkle',),
         ('cream', 'banana'), ('cream', 'sprinkle'), ('berry', 'banana'), ('berry', 'sprinkle'), ('blue', 'banana'),
         ('blue', 'sprinkle'), ('choc', 'banana'), ('choc', 'sprinkle'), ('banana', 'sprinkle')]
for _base in ('pancake', 'waffle'):
    for _tops in PAIRS:
        SPRITES['_'.join(('p', _base) + _tops)] = (topped(_base, _tops), 34, 320)

# the empty plate on the counter, drawn exactly as the full ones are, so food lands on the same plate
SPRITES['p_empty'] = (food.plate, 34, 320)
