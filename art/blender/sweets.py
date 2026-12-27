"""The Sweets counter: ice cream tubs, the muffin oven, the blender, and what they put on a plate."""
import math, random
from lib import *
import food, more, extra2
from mathutils import Matrix

CREAM = {'vanilla': '#ffe9a8', 'pink': '#ff8fb0'}


def cone_on_plate(flavor):
    def build():
        food.plate()
        waffle = mat('#d9962e', 0.5, coat=0.2, bump=0.5, bump_scale=18)
        lathe([(0, 0.34), (0.40, 0.30), (0.50, 0.52), (0.46, 0.55), (0.38, 0.38), (0, 0.40)], waffle, loc=(0, 0, -0.14))   # a waffle cup
        m = mat(CREAM[flavor], 0.55, sss=0.05)
        blob([((0, 0, 0.66), (0.46, 0.46, 0.34)), ((0.02, -0.02, 0.96), (0.34, 0.34, 0.28)),
              ((-0.3, -0.18, 0.50), 0.15), ((0.3, -0.14, 0.50), 0.14), ((0.04, -0.34, 0.50), 0.14)], m, voxel=0.03, smooth=6)
        ball((0.04, -0.02, 1.27), 0.11, mat('#d9243c', 0.2, coat=0.9))
        tube([(0.04, -0.02, 1.36), (0.09, -0.02, 1.48), (0.17, -0.02, 1.52)], 0.018, mat('#3f7a30', 0.5))
    return build


def melted():
    food.plate()
    for c, x in (('vanilla', -0.22), ('pink', 0.24)):
        blob([((x, 0, 0.13), (0.42, 0.36, 0.07)), ((x * 1.9, -0.2, 0.12), (0.18, 0.16, 0.05)), ((x * 0.6, 0.24, 0.12), (0.2, 0.18, 0.05))],
             mat(CREAM[c], 0.2, coat=0.6, sss=0.04), voxel=0.02, smooth=8)
    ball((0.0, -0.1, 0.24), 0.11, mat('#d9243c', 0.2, coat=0.9))


def muffin(x, y, z, s=1.0, burnt=False):
    case = mat('#3a2418' if burnt else '#4aa3d8', 0.5, coat=0.3)
    lathe([(0, 0), (0.34 * s, 0), (0.46 * s, 0.38 * s), (0, 0.38 * s)], case, loc=(x, y, z))
    for i in range(14):
        a = i * math.pi / 7
        tube([(x + math.cos(a) * 0.34 * s, y + math.sin(a) * 0.34 * s, z), (x + math.cos(a) * 0.46 * s, y + math.sin(a) * 0.46 * s, z + 0.38 * s)], 0.022 * s, case)
    top = mat('#3a2012' if burnt else '#e3a23c', 0.55, bump=0.5, bump_scale=14, mottle='#24140c' if burnt else '#c9801f', mottle_scale=3)
    blob([((x, y, z + 0.45 * s), (0.54 * s, 0.54 * s, 0.24 * s)), ((x, y, z + 0.58 * s), (0.34 * s, 0.34 * s, 0.2 * s))], top, voxel=0.028 * s, smooth=4)
    rnd = random.Random(5)
    if not burnt:
        for i in range(11):
            a, rr = i * 2.4, 0.40 * s * math.sqrt((i + 0.6) / 11)
            ball((x + math.cos(a) * rr, y + math.sin(a) * rr, z + (0.76 - rr / s * 0.42) * s), 0.062 * s, mat('#3a3f8f', 0.3, coat=0.6))


def muffin_plate():
    food.plate()
    muffin(0, 0, 0.10, 1.25)


def smoothie_cup(level, cx=0.0, cy=0.0, z=0.0, s=1.0):
    lathe([(0, 0.02 * s), (0.34 * s, 0.02 * s), (0.50 * s, 1.20 * s)], mat('#dff1ff', 0.03, coat=1, alpha=0.18), loc=(cx, cy, z))
    food.ring(cx, cy, z + 1.20 * s, 0.50 * s, 0.028 * s, mat('#e8f6ff', 0.05, coat=1))
    if level > 0:
        h = 0.06 + 1.05 * level
        r = 0.34 + 0.16 * h / 1.2
        lathe([(0, 0.05 * s), (0.33 * s, 0.05 * s), ((r - 0.02) * s, h * s), (0, h * s)], mat('#ff5f87', 0.25, coat=0.6, emit=0.12), loc=(cx, cy, z))


def smoothie_plate():
    food.plate()
    smoothie_cup(1.0, 0, 0, 0.10, 1.1)
    for i in range(8):
        a, b = 0.5 + i * 0.13, 0.5 + (i + 1) * 0.13
        tube([(0.05 + (a - 0.5) * 0.36, 0, a + 0.3), (0.05 + (b - 0.5) * 0.36, 0, b + 0.3)], 0.055, mat('#4dabf7' if i % 2 else '#ffffff', 0.3, coat=0.5))
    for x, y in ((-0.66, -0.3), (0.68, -0.22)):
        food.strawberry((x, y, 0.14), 0.5, 0.35)


def tub(flavor):
    def build():
        shell = mat('#7ec8e8' if flavor == 'vanilla' else '#f06fa0', 0.3, coat=0.7)
        lathe([(0, 0), (0.80, 0), (0.95, 0.80), (0.88, 0.80), (0.84, 0.66), (0, 0.66)], shell)
        food.ring(0, 0, 0.80, 0.92, 0.06, mat('#ffffff', 0.3, coat=0.5))
        lathe([(0, 0.36), (0.80, 0.36), (0.88, 0.42), (0, 0.42)], mat('#ffffff', 0.4))
        m = mat(CREAM[flavor], 0.6, sss=0.05, bump=0.5, bump_scale=9)
        blob([((0, 0, 0.70), (0.80, 0.80, 0.22)), ((-0.25, 0.14, 0.92), (0.34, 0.34, 0.28)), ((0.28, -0.06, 0.90), (0.32, 0.32, 0.26))], m, voxel=0.035, smooth=5)
        steel = mat('#d9dee6', 0.18, metal=1)        # the scoop, stood in it
        tube([(0.34, -0.1, 1.05), (0.72, -0.2, 1.62)], 0.075, steel)
        ball((0.74, -0.2, 1.66), 0.13, mat('#c0392b', 0.3, coat=0.6))
        ball((0.30, -0.09, 1.02), 0.22, steel)
    return build


def oven(n, baking=False, burnt=False):
    """n muffins waiting on top of the oven; the window glows while it bakes."""
    def build():
        red = mat('#d8503f', 0.3, coat=0.6)
        box((0, 0, 0.72), (2.5, 1.5, 1.44), red, 0.18)
        box((0, -0.78, 0.66), (1.9, 0.10, 0.92), mat('#e8ecf2', 0.25, metal=0.8), 0.08)
        glass = mat('#ffb347', 0.3, emit=2.2) if baking else mat('#2b1c16' if not burnt else '#171010', 0.15, coat=0.8)
        box((0, -0.85, 0.64), (1.55, 0.04, 0.66), glass, 0.04)
        if baking:
            for x in (-0.45, 0.0, 0.45):
                lathe([(0, 0), (0.12, 0), (0.19, 0.18), (0.13, 0.28), (0, 0.32)], mat('#8a4a1c', 0.6), loc=(x, -0.9, 0.40))
        tube([(-0.7, -0.92, 1.18), (0.7, -0.92, 1.18)], 0.065, mat('#f4bb35', 0.25, metal=1))
        for i, x in enumerate((-0.6, 0.0, 0.6)):
            ball((x, -0.78, 0.14), 0.085, mat('#fff6e0', 0.3, coat=0.5))
        box((0, 0, 1.47), (2.3, 1.3, 0.07), mat('#4a4f58', 0.35, metal=0.7), 0.03)
        for x in (-0.76, 0.0, 0.76)[:n]:
            muffin(x, -0.05, 1.50, 0.70, burnt)
        if burnt:
            for i, (x, z) in enumerate(((-0.3, 2.2), (0.15, 2.45), (0.5, 2.15))):
                ball((x, -0.1, z), 0.20 - i * 0.02, mat('#8d8a88', 0.9, alpha=0.7))
    return build


def blender(level):
    def build():
        base = mat('#3fae9a', 0.3, coat=0.7)
        lathe([(0, 0), (0.74, 0), (0.62, 0.62), (0.48, 0.70), (0, 0.70)], base)
        ball((0, -0.66, 0.30), 0.13, mat('#f4bb35', 0.25, metal=1))
        lathe([(0, 0.70), (0.44, 0.70), (0.66, 2.0)], mat('#dff1ff', 0.03, coat=1, alpha=0.2))
        food.ring(0, 0, 2.0, 0.66, 0.035, mat('#cfe8fb', 0.05, coat=1))
        if level <= 0:                               # whole fruit waiting to be blended
            food.strawberry((-0.16, -0.08, 0.74), 0.62, 0.3)
            food.strawberry((0.18, 0.04, 0.84), 0.55, -0.4)
        else:
            h = 0.72 + 1.15 * level
            r = 0.44 + 0.22 * (h - 0.7) / 1.3
            lathe([(0, 0.72), (0.42, 0.72), (r - 0.03, h), (0, h - 0.06)], mat('#ff5f87', 0.25, coat=0.6, emit=0.12))
            for i in range(int(14 * level)):
                a = i * 2.4
                ball((math.cos(a) * r * 0.55, math.sin(a) * r * 0.55, h - 0.02), 0.07, mat('#ffd9e4', 0.3, coat=0.5))
        lathe([(0, 2.02), (0.68, 2.02), (0.62, 2.18), (0.22, 2.22), (0.20, 2.38), (0, 2.40)], base)
        tube([(0.62, 0, 1.85), (0.95, 0, 1.72), (0.92, 0, 1.20), (0.56, 0, 1.05)], 0.08, base)
    return build


def freezer():
    """The ice cream case: a chilly steel well for each tub, one behind the other."""
    white = mat('#fdf4f8', 0.25, coat=0.7)
    pink = mat('#e8558f', 0.3, coat=0.6)
    steel = mat('#cfe4f2', 0.18, metal=0.9)
    box((0, 0, 0.16), (3.7, 6.5, 0.32), white, 0.14)
    box((0, 0, 0.33), (3.35, 6.15, 0.05), pink, 0.03)
    box((0, 0, 0.36), (3.05, 5.85, 0.04), steel, 0.03)
    for y in (1.75, -1.95):
        food.ring(0, y, 0.40, 1.22, 0.09, mat('#ffffff', 0.2, coat=0.8))
        lathe([(0, 0.385), (1.15, 0.385), (1.15, 0.39), (0, 0.39)], mat('#9fc4dd', 0.25, metal=0.8), loc=(0, y, 0))
    for i in range(26):                                      # frost
        x, y = math.sin(i * 7.3) * 1.45, math.cos(i * 3.1) * 2.8
        ball((x, y, 0.385), 0.035, mat('#ffffff', 0.1, emit=0.5))


def slab():
    """A marble baking board with a mat for the oven and one for the blender."""
    wood = mat('#c98a4b', 0.5, bump=0.25, bump_scale=14)
    marble = mat('#f4eee8', 0.12, coat=1, mottle='#d9d0cc', mottle_scale=1.3)
    box((0, 0, 0.10), (9.3, 6.5, 0.20), wood, 0.10)
    box((0, 0, 0.22), (8.85, 6.05, 0.08), marble, 0.05)
    box((-1.9, -0.35, 0.275), (4.1, 3.7, 0.04), mat('#7fd0c0', 0.7), 0.03)
    box((2.55, -0.35, 0.275), (3.0, 3.7, 0.04), mat('#f7a8c4', 0.7), 0.03)


def _at(build, x, y, z, s):
    before = set(bpy.context.scene.collection.objects)
    build()
    bpy.context.view_layer.update()
    move = Matrix.Translation((x, y, z)) @ Matrix.Scale(s, 4)
    for o in set(bpy.context.scene.collection.objects) - before:
        if o.parent is None:
            o.matrix_world = move @ o.matrix_world


def _cones():
    waffle = mat('#d9a05b', 0.6, bump=0.8, bump_scale=18)
    for x, turn in ((-0.55, -0.25), (0.05, 0.0), (0.62, 0.28)):
        tube([(x, -0.55, 0.30), (x - turn, 0.75, 0.42)], [0.04, 0.34], waffle)
        food.ring(x - turn, 0.75, 0.42, 0.34, 0.05, waffle)


def _sugar():
    lathe([(0, 0), (0.62, 0), (0.70, 0.9), (0.55, 1.05), (0, 1.05)], mat('#fff3df', 0.65))
    lathe([(0, 1.05), (0.50, 1.05), (0.30, 1.25), (0, 1.28)], mat('#ffffff', 0.9))
    box((0, -0.68, 0.45), (0.7, 0.06, 0.45), mat('#e8558f', 0.4), 0.03)


def _eggs():
    box((0, 0, 0.14), (1.6, 1.2, 0.28), mat('#b9b0a2', 0.8), 0.10)
    for x in (-0.45, 0.0, 0.45):
        for y in (-0.25, 0.28):
            ball((x, y, 0.40), (0.20, 0.20, 0.26), mat('#f6dcc0' if (x + y) > 0 else '#fdf3e6', 0.35, coat=0.4))


def sweettray():
    """The wooden tray along the bottom, filled with baking things."""
    wood = mat('#a5662f', 0.55, bump=0.3, bump_scale=14)
    box((0, 0, 0.10), (15.3, 2.35, 0.20), wood, 0.08)
    for y in (-1.22, 1.22):
        box((0, y, 0.26), (15.5, 0.16, 0.50), wood, 0.07)
    for s in (-1, 1):
        box((s * 7.65, 0, 0.26), (0.18, 2.5, 0.50), wood, 0.07)
    things = [(_cones, 1.0), (food.strawberries, 0.8), (_eggs, 1.0), (extra2.banana_bowl, 0.8), (_sugar, 1.0), (more.blue_bowl, 0.8), (extra2.sprinkle_bowl, 0.8)]
    for i, (make, s) in enumerate(things):
        _at(make, -6.5 + i * 2.17, 0, 0.2, s)


PLATES = {'p_vanilla': (cone_on_plate('vanilla'), 34, 320), 'p_pinkice': (cone_on_plate('pink'), 34, 320), 'p_melt': (melted, 34, 320),
          'p_muffin': (muffin_plate, 34, 320), 'p_smoothie': (smoothie_plate, 30, 320)}
