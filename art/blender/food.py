"""Food, kitchen things and buttons' pictures."""
import math, random
from mathutils import Vector
from lib import *

GOLD_TOP = '#d98a2b'
EDGE = '#f4cd7c'


def pancake(z=0.0, r=1.0, seed=1):
    lathe([(0, z), (r * 0.86, z), (r * 0.97, z + 0.05), (r, z + 0.13), (r * 0.96, z + 0.21)],
          mat(EDGE, 0.6, sss=0.04, bump=0.6, bump_scale=14), wobble=0.035, seed=seed)
    lathe([(r * 0.96, z + 0.21), (r * 0.88, z + 0.265), (r * 0.5, z + 0.28), (0, z + 0.285)],
          mat(GOLD_TOP, 0.38, sss=0.03, coat=0.25, mottle='#f0b14c', mottle_scale=2.6, bump=0.25, bump_scale=20),
          wobble=0.035, seed=seed)


def plate():
    lathe([(0, 0), (1.0, 0), (1.42, 0.14), (1.52, 0.19), (1.48, 0.22), (1.30, 0.17), (1.12, 0.10), (0, 0.10)],
          mat('#fdfaf4', 0.18, coat=0.8), seg=96)
    lathe([(1.25, 0.160), (1.30, 0.180), (1.35, 0.180)], mat('#4a8fd4', 0.2, coat=0.8), seg=96)


def butter(z):
    box((0.02, -0.05, z + 0.10), (0.42, 0.40, 0.17), mat('#ffe46a', 0.3, sss=0.06, coat=0.3), 0.07, (0, 0, 22))


def syrup(z):
    m = mat('#b05a0c', 0.05, coat=1, emit=0.04)
    lathe([(0, z), (0.60, z), (0.70, z + 0.014), (0.60, z + 0.035), (0, z + 0.045)], m, wobble=0.45, seed=5)
    for a, ln, w in ((-112, 0.26, 0.13), (-62, 0.17, 0.11), (-20, 0.21, 0.10)):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        blob([((c * r, s * r, z + 0.015), (w * 1.3, w * 1.3, 0.035)) for r in (0.58, 0.72, 0.84)]
             + [((c * 0.94, s * 0.94, z - 0.02), (w, w, 0.06)), ((c * 0.99, s * 0.99, z - ln * 0.5), (w * 0.7, w * 0.7, ln * 0.45)),
                ((c * 1.0, s * 1.0, z - ln), (w * 0.8, w * 0.8, w * 0.8))], m, voxel=0.02, smooth=4)


def stack():
    plate()
    pancake(0.11, 1.0, 1)
    pancake(0.36, 0.96, 4)
    pancake(0.61, 0.93, 8)
    syrup(0.895)
    butter(0.92)


def pancake_cooked():
    pancake(0, 1.0, 2)


def pancake_plain():
    plate()
    pancake(0.11, 1.05, 1)


def cream_swirl(loc=(0, 0, 0), s=1.0):
    m = mat('#fffaf0', 0.55, sss=0.10)
    x0, y0, z0 = loc
    n = 150
    pts, rad = [], []
    for i in range(n):
        t = i / (n - 1)
        a = t * math.pi * 7
        rr = 0.55 * (1 - t) ** 0.85 * s
        pts.append((x0 + math.cos(a) * rr, y0 + math.sin(a) * rr, z0 + (0.16 + t * 0.86) * s))
        rad.append((0.20 * (1 - t) + 0.035) * s)
    tube(pts, rad, m, res=4)
    lathe([(0, 0), (0.6 * s, 0.02 * s), (0.55 * s, 0.2 * s), (0, 0.35 * s)], m, loc=loc)


def strawberry(loc=(0, 0, 0), s=1.0, tilt=0):
    x0, y0, z0 = loc
    prof = [(0, 0), (0.12, 0.02), (0.30, 0.20), (0.46, 0.46), (0.52, 0.72), (0.46, 0.92), (0.28, 1.02), (0, 1.0)]
    lathe([(r * s, z * s) for r, z in prof], mat('#e0202c', 0.28, sss=0.05, coat=0.5), loc=loc, rot=(0, tilt, 0))
    seed_m = mat('#ffd966', 0.4)
    rnd = random.Random(4)
    for zz, rr, k in ((0.24, 0.33, 7), (0.46, 0.46, 9), (0.68, 0.515, 11), (0.87, 0.48, 10)):
        for i in range(k):
            a = 2 * math.pi * (i + rnd.random() * 0.4) / k
            ball((x0 + math.cos(a) * rr * s, y0 + math.sin(a) * rr * s, z0 + zz * s), 0.028 * s, seed_m, seg=10)
    leaf = mat('#3f9a3a', 0.6)
    for i in range(6):
        a = 2 * math.pi * i / 6
        tube([(x0, y0, z0 + 1.02 * s), (x0 + math.cos(a) * 0.24 * s, y0 + math.sin(a) * 0.24 * s, z0 + 1.08 * s),
              (x0 + math.cos(a) * 0.44 * s, y0 + math.sin(a) * 0.44 * s, z0 + 0.98 * s)],
             [0.07 * s, 0.065 * s, 0.01 * s], leaf)
    tube([(x0, y0, z0 + s), (x0 + 0.05 * s, y0, z0 + 1.22 * s)], 0.035 * s, leaf)


def strawberries():
    lathe([(0, 0), (0.75, 0), (1.05, 0.25), (1.18, 0.55), (1.10, 0.57), (0.95, 0.32), (0, 0.18)],
          mat('#5aa9d6', 0.2, coat=0.8))
    for loc, s, t in (((-0.50, 0.25, 0.28), 0.85, -18), ((0.52, 0.28, 0.30), 0.82, 20), ((0.02, -0.28, 0.36), 0.98, 4)):
        strawberry(loc, s, t)


def cream_bowl():
    lathe([(0, 0), (0.70, 0), (1.02, 0.28), (1.10, 0.55), (1.02, 0.56), (0.90, 0.36), (0, 0.22)],
          mat('#e8718d', 0.2, coat=0.8))
    cream_swirl((0, 0, 0.30), 1.35)


def cream_top():
    cream_swirl()


def batter():
    bowl = mat('#3f8fd2', 0.18, coat=0.9)
    lathe([(0, 0), (0.62, 0), (0.95, 0.22), (1.18, 0.62), (1.24, 0.98), (1.15, 1.0), (1.05, 0.72), (0, 0.55)], bowl)
    lathe([(0, 0.90), (0.7, 0.88), (1.10, 0.82)], mat('#ffe2a0', 0.25, sss=0.08, coat=0.4), wobble=0.02)
    tube([(0, -0.02, 0.89), (0.28, -0.12, 0.93), (0.20, 0.22, 0.93), (-0.30, 0.16, 0.92)], [0.02, 0.05, 0.05, 0.015],
         mat('#ffd47e', 0.25, sss=0.05))
    wood = mat('#c98a4b', 0.45, mottle='#a96f36', mottle_scale=5)
    tube([(0.35, 0.05, 0.90), (1.05, 0.25, 1.55), (1.45, 0.36, 1.95)], [0.085, 0.09, 0.11], wood)
    for i in range(3):
        ball((-0.45 + i * 0.45, -1.02 - (0.08 if i == 1 else 0), 0.55), (0.12, 0.05, 0.09), mat('#fdf6e6', 0.3, coat=0.5))


def glass_of_lemonade(x=0.0, y=0.0, s=1.0):
    lathe([(0, 0.0), (0.46 * s, 0.0), (0.60 * s, 1.35 * s)],
          mat('#ffd21f', 0.12, coat=0.8, emit=0.12), loc=(x, y, 0.04))
    lathe([(0.60 * s, 1.35 * s), (0.40 * s, 1.36 * s), (0, 1.37 * s)], mat('#ffe766', 0.15, emit=0.2), loc=(x, y, 0.04))
    rim = mat('#eaf6ff', 0.05, coat=1)
    for zz, rr in ((1.37, 0.60), (0.02, 0.47)):
        tube([(x + math.cos(a) * rr * s, y + math.sin(a) * rr * s, zz * s + 0.02)
              for a in [i * math.pi / 12 for i in range(24)]], 0.028 * s, rim, cyclic=True)
    tube([(x + 0.12 * s, y - 0.05, 0.3 * s), (x + 0.45 * s, y - 0.15, 1.9 * s), (x + 0.72 * s, y - 0.2, 2.1 * s)],
         0.06 * s, mat('#ec4f63', 0.35))
    cx, cz = x - 0.55 * s, 1.50 * s
    ball((cx, y - 0.25, cz), (0.40 * s, 0.09 * s, 0.40 * s), mat('#ffce12', 0.35))
    ball((cx, y - 0.32, cz), (0.33 * s, 0.05 * s, 0.33 * s), mat('#fff3b0', 0.3, emit=0.1))
    for i in range(7):
        a = 2 * math.pi * i / 7
        tube([(cx, y - 0.38, cz), (cx + math.cos(a) * 0.27 * s, y - 0.38, cz + math.sin(a) * 0.27 * s)],
             0.018 * s, mat('#ffd93b', 0.3))


def lemonade():
    glass_of_lemonade()


def jug():
    body = mat('#ffd21f', 0.1, coat=0.9, emit=0.10)
    lathe([(0, 0), (0.72, 0), (0.92, 0.4), (0.90, 1.0), (0.70, 1.55)], body)
    glass = mat('#e6f4ff', 0.04, coat=1)
    lathe([(0.70, 1.55), (0.66, 1.75), (0.76, 2.05), (0.72, 2.07), (0.62, 1.9)], glass)
    lathe([(0, 1.56), (0.69, 1.55)], mat('#ffe766', 0.15, emit=0.2))
    tube([(0.72, 0, 1.80), (1.30, 0, 1.65), (1.28, 0, 0.85), (0.90, 0, 0.60)], 0.11, glass)
    tube([(-0.68, 0, 1.92), (-0.98, 0, 2.08)], [0.17, 0.07], glass)
    for dx, dz, rr in ((-0.30, 0.95, 0.30), (0.30, 0.55, 0.24)):
        ball((dx, -0.87, dz), (rr, 0.07, rr), mat('#fff3b0', 0.3, emit=0.1))
        for i in range(7):
            a = 2 * math.pi * i / 7
            tube([(dx, -0.95, dz), (dx + math.cos(a) * rr * 0.8, -0.945, dz + math.sin(a) * rr * 0.8)], 0.016,
                 mat('#f5bd00', 0.3))


def griddle():
    body = mat('#d94f45', 0.25, coat=0.8)
    box((0, 0, 0.30), (4.6, 3.1, 0.60), body, 0.22)
    box((0, 0.02, 0.66), (4.15, 2.62, 0.16), mat('#2f3238', 0.30, metal=0.75, bump=0.12, bump_scale=60), 0.07)
    box((0, 0.02, 0.62), (4.34, 2.80, 0.10), mat('#c9ced6', 0.2, metal=1), 0.05)
    for x in (-1.5, 1.5):
        ball((x, -1.57, 0.28), (0.23, 0.13, 0.23), mat('#f5f0e8', 0.25, coat=0.6))
        box((x, -1.70, 0.34), (0.06, 0.04, 0.18), mat('#44464d', 0.4), 0.015)
    ball((0, -1.56, 0.30), (0.10, 0.05, 0.10), mat('#7dff8a', 0.3, emit=2.5))


def bin_():
    body = mat('#7d93a8', 0.3, metal=0.7)
    lathe([(0, 0), (0.62, 0), (0.80, 1.45), (0.73, 1.46), (0.56, 0.1), (0, 0.1)], body)
    lathe([(0.86, 1.40), (0.90, 1.52), (0.82, 1.60), (0.72, 1.52)], mat('#c9d6e3', 0.2, metal=0.9))
    lathe([(0.82, 1.56), (0.45, 1.80), (0, 1.86)], body)
    ball((0, 0, 1.92), (0.17, 0.17, 0.11), mat('#3d4c5c', 0.4))
    for a in (-115, -90, -65):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        tube([(c * 0.66, s * 0.66, 0.2), (c * 0.79, s * 0.79, 1.28)], 0.035, mat('#5b7084', 0.35, metal=0.6))


def coin():
    g = mat('#f6b918', 0.24, metal=1)
    ball((0, 0, 0), (1.0, 0.18, 1.0), g)
    tube([(math.cos(a) * 0.80, -0.14, math.sin(a) * 0.80) for a in [i * math.pi / 16 for i in range(32)]],
         0.075, mat('#ffd75a', 0.2, metal=1), cyclic=True)
    for p, rr in (((0, -0.17, -0.14), (0.34, 0.07, 0.27)), ((-0.36, -0.16, 0.20), (0.13, 0.06, 0.15)),
                  ((-0.13, -0.17, 0.40), (0.13, 0.06, 0.15)), ((0.13, -0.17, 0.40), (0.13, 0.06, 0.15)),
                  ((0.36, -0.16, 0.20), (0.13, 0.06, 0.15))):
        ball(p, rr, mat('#ffe08a', 0.25, metal=1))


def raw_pancake(bubbles):
    lathe([(0, 0), (0.93, 0), (1.0, 0.05), (0.92, 0.12), (0.5, 0.14), (0, 0.145)],
          mat('#fbe5ac', 0.3, sss=0.06, coat=0.35), wobble=0.07, seed=3)
    if bubbles:
        rnd = random.Random(9)
        for _ in range(34):
            a, k = rnd.uniform(0, 6.283), math.sqrt(rnd.random()) * 0.80
            r = rnd.uniform(0.035, 0.085)
            x, y = math.cos(a) * k, math.sin(a) * k
            tube([(x + math.cos(t) * r, y + math.sin(t) * r, 0.143) for t in [i * math.pi / 5 for i in range(10)]],
                 0.018, mat('#f2cf80', 0.3, coat=0.4), cyclic=True, res=4)


def toned(top, patch, edge, rough=0.5):
    lathe([(0, 0), (0.86, 0), (0.97, 0.05), (1.0, 0.13), (0.96, 0.21)], mat(edge, 0.6, bump=0.6, bump_scale=14), wobble=0.035, seed=2)
    lathe([(0.96, 0.21), (0.88, 0.265), (0.5, 0.28), (0, 0.285)], mat(top, rough, mottle=patch, mottle_scale=2.6, bump=0.3, bump_scale=20),
          wobble=0.035, seed=2)


def cream_plate():
    plate()
    pancake(0.11, 1.05, 1)
    cream_swirl((0, 0, 0.38), 0.95)


def glass_empty():
    rim = mat('#eaf6ff', 0.05, coat=1)
    lathe([(0, 0.02), (0.46, 0.02), (0.60, 1.35)], mat('#dcefff', 0.05, coat=1, alpha=0.35))
    for zz, rr in ((1.37, 0.60), (0.04, 0.47)):
        tube([(math.cos(a) * rr, math.sin(a) * rr, zz) for a in [i * math.pi / 12 for i in range(24)]], 0.028, rim, cyclic=True)


SPRITES = {
    'raw': (lambda: raw_pancake(False), 34, 360),
    'bubbles': (lambda: raw_pancake(True), 34, 360),
    'dark': (lambda: toned('#a8601c', '#7c3f10', '#c98d45'), 34, 360),
    'burnt': (lambda: toned('#231a16', '#0f0b09', '#3a2a20', 0.7), 34, 360),
    'plate_cream': (cream_plate, 32, 320),
    'glass_empty': (glass_empty, 14, 150),
    'stack': (stack, 32, 560),
    'pancake': (pancake_cooked, 34, 480),
    'pancake_plate': (pancake_plain, 32, 440),
    'strawberries': (strawberries, 24, 360),
    'cream': (cream_bowl, 22, 360),
    'batter': (batter, 30, 400),
    'lemonade': (lemonade, 14, 260),
    'jug': (jug, 14, 360),
    'griddle': (griddle, 40, 1100),
    'bin': (bin_, 20, 280),
    'coin': (coin, 4, 160),
}
