"""The long game: eight more upgrades, and a picture and a plant for five more shop styles."""
import math, random
from lib import *

PI = math.pi


def ring(cx, cy, cz, r, thick, m, flat=False, n=28):
    pts = [(cx + math.cos(a) * r, cy, cz + math.sin(a) * r) if not flat else (cx + math.cos(a) * r, cy + math.sin(a) * r, cz)
           for a in [i * 2 * PI / n for i in range(n)]]
    return tube(pts, thick, m, cyclic=True)


def gold():
    return mat('#f6c02c', 0.22, metal=1)


def piggy():
    pink, dark = mat('#f59ab0', 0.25, coat=0.8), mat('#5a2a30', 0.5)
    ball((0, 0, 1.05), (1.15, 0.85, 0.85), pink)
    ball((0, -0.86, 1.02), (0.34, 0.20, 0.26), mat('#ee7f9a', 0.3, coat=0.6))
    for s in (-1, 1):
        ball((s * 0.10, -1.05, 1.02), (0.05, 0.03, 0.08), dark)
        ball((s * 0.36, -0.78, 1.36), 0.09, dark)
        lathe([(0.26, 0), (0.12, 0.30), (0, 0.42)], pink, loc=(s * 0.55, -0.35, 1.70), rot=(0, s * 28, 0))
        for y in (-0.42, 0.45):
            lathe([(0, 0), (0.22, 0), (0.24, 0.42)], pink, loc=(s * 0.62, y, 0))
    box((0, 0, 1.90), (0.55, 0.14, 0.06), dark, 0.02)
    ball((0.05, 0, 2.14), (0.30, 0.06, 0.30), gold())
    tube([(0, 0.82, 1.2), (0.2, 1.05, 1.35), (-0.05, 1.12, 1.45), (0.1, 1.15, 1.25)], 0.06, pink)


def goldbell():
    box((0, 0, 0.12), (2.0, 1.4, 0.24), mat('#8a3b2a', 0.35, coat=0.6), 0.09)
    lathe([(0, 0.24), (0.92, 0.24), (0.94, 0.34), (0.84, 0.38), (0.78, 0.72), (0.56, 1.10), (0.26, 1.30), (0, 1.34)], gold())
    ball((0, 0, 1.46), 0.17, gold())
    for a, z in ((-2.3, 1.0), (-0.9, 1.55)):
        x = math.cos(a) * 1.15
        for dx, dz in ((1, 0), (0, 1)):
            tube([(x - 0.14 * dx, -0.4, z - 0.14 * dz), (x + 0.14 * dx, -0.4, z + 0.14 * dz)], 0.025, mat('#fff3a0', 0.3, emit=0.8))


def cookbook():
    red, page, ink = mat('#c8362f', 0.5, sheen=0.3), mat('#fff6e0', 0.8), mat('#8a5a3a', 0.6)
    for s in (-1, 1):
        box((s * 0.72, 0.04, 0.95), (1.46, 0.12, 1.86), red, 0.05, (0, 0, -s * 9))
        box((s * 0.69, -0.07, 0.97), (1.30, 0.12, 1.68), page, 0.04, (0, 0, -s * 9))
        for i in range(4):
            tube([(s * 0.22, -0.22 + 0.02 * i, 1.55 - i * 0.22), (s * 1.12, -0.22 - 0.10, 1.55 - i * 0.22)], 0.026, ink)
    ball((-0.68, -0.24, 0.52), (0.36, 0.05, 0.14), mat('#e8a03a', 0.6))
    ball((0.68, -0.24, 0.55), (0.18, 0.05, 0.18), mat('#e4574f', 0.4))
    box((0.1, -0.12, 0.2), (0.12, 0.04, 0.55), mat('#3f86d6', 0.5), 0.02)


def eggtimer():
    wood, glass, sand = mat('#a5602f', 0.4, coat=0.4), mat('#bfe6f4', 0.08, coat=1, alpha=0.35), mat('#f2c23a', 0.7, emit=0.1)
    for z in (0.10, 2.20):
        lathe([(0, -0.10), (0.92, -0.10), (0.96, 0), (0.92, 0.10), (0, 0.10)], wood, loc=(0, 0, z))
    for a in (-2.55, -0.6, 1.57):
        tube([(math.cos(a) * 0.82, math.sin(a) * 0.82, 0.15), (math.cos(a) * 0.82, math.sin(a) * 0.82, 2.15)], 0.07, gold())
    lathe([(0, 0.22), (0.50, 0.24), (0.55, 0.55), (0.36, 0.90), (0.07, 1.15), (0.36, 1.40), (0.55, 1.75), (0.50, 2.06), (0, 2.08)], glass)
    lathe([(0, 0.24), (0.47, 0.26), (0.40, 0.50), (0, 0.78)], sand)
    lathe([(0, 1.16), (0.30, 1.40), (0.40, 1.55), (0, 1.56)], sand)


def mixer():
    body, steel = mat('#2aa39a', 0.2, coat=0.9), mat('#d8dde4', 0.18, metal=1)
    box((0, 0, 0.14), (1.7, 1.2, 0.28), body, 0.12)
    box((0.55, 0.1, 1.0), (0.46, 0.55, 1.5), body, 0.2)
    ball((0.02, 0, 1.95), (1.05, 0.52, 0.42), body)
    ball((-0.98, 0, 1.95), 0.17, steel)
    tube([(-0.38, 0, 1.6), (-0.38, 0, 1.18)], 0.07, steel)
    for a in (0, 1.05, 2.1):
        tube([(-0.38, 0, 1.2), (-0.38 + math.cos(a) * 0.28, math.sin(a) * 0.28, 0.92), (-0.38, 0, 0.66)], 0.025, steel)
    lathe([(0, 0.28), (0.36, 0.30), (0.62, 0.62), (0.68, 0.98), (0.62, 0.98), (0.56, 0.66), (0, 0.42)], steel, loc=(-0.38, 0, 0))


def juicer():
    body, orange, pale = mat('#f4f1ea', 0.3, coat=0.7), mat('#f8941d', 0.45, bump=0.5, bump_scale=30), mat('#ffd9a0', 0.5)
    lathe([(0, 0), (0.92, 0), (0.98, 0.16), (0.72, 0.62), (0.66, 0.96), (0, 0.96)], mat('#e4574f', 0.22, coat=0.8))
    lathe([(0, 0.96), (0.95, 0.96), (1.02, 1.14), (0.90, 1.14), (0.84, 1.04), (0, 1.04)], body)
    lathe([(0, 1.04), (0.40, 1.06), (0.26, 1.42), (0.08, 1.60), (0, 1.62)], body)
    ball((0, 0, 1.92), (0.60, 0.60, 0.40), orange)
    ball((0, 0, 1.66), (0.55, 0.55, 0.08), pale)
    tube([(0.95, 0, 1.08), (1.25, 0, 0.92), (1.30, 0, 0.66)], [0.12, 0.09, 0.07], body)


def popper():
    cone = mat('#7b5cc0', 0.35, coat=0.6)
    tube([(-0.85, 0, 0.18), (0.15, 0, 1.25)], [0.10, 0.62], cone)
    for f, r in ((0.35, 0.27), (0.62, 0.42), (0.88, 0.56)):
        ring_at = (-0.85 + f, 0, 0.18 + f * 1.07)
        pts = [(ring_at[0] + math.cos(a) * r * 0.72, math.sin(a) * r, ring_at[2] - math.cos(a) * r * 0.68) for a in [i * PI / 10 for i in range(20)]]
        tube(pts, 0.045, mat('#ffd23a', 0.35), cyclic=True)
    rnd = random.Random(7)
    for i in range(46):
        x, z = rnd.uniform(-0.1, 1.45), rnd.uniform(1.25, 2.65)
        col = mat(rnd.choice(('#ff4d6d', '#ffb703', '#4cd964', '#36c5f0', '#ffe63b')), 0.4, emit=0.15)
        if i % 3:
            ball((x, rnd.uniform(-0.5, 0.4), z), rnd.uniform(0.05, 0.10), col, seg=10)
        else:
            tube([(x, -0.2, z), (x + rnd.uniform(-0.2, 0.2), -0.2, z + 0.12), (x + rnd.uniform(-0.2, 0.2), -0.2, z + 0.24)], 0.03, col)


def trophy():
    box((0, 0, 0.18), (1.25, 0.9, 0.36), mat('#6f3f22', 0.35, coat=0.6), 0.08)
    lathe([(0, 0.36), (0.45, 0.36), (0.40, 0.48), (0.16, 0.58), (0.13, 0.95), (0.30, 1.08), (0.70, 1.28), (0.86, 1.95), (0.90, 2.05), (0.80, 2.05), (0, 1.55)], gold())
    for s in (-1, 1):
        tube([(s * 0.76, 0, 1.90), (s * 1.18, 0, 1.82), (s * 1.12, 0, 1.45), (s * 0.66, 0, 1.30)], 0.08, gold())
    white = mat('#fffdf8', 0.7, sheen=0.4)
    lathe([(0, 2.0), (0.40, 2.0), (0.42, 2.25), (0, 2.27)], white)
    blob([((0, 0, 2.55), (0.44, 0.40, 0.28)), ((-0.32, 0, 2.48), 0.26), ((0.32, 0, 2.48), 0.26)], white, voxel=0.035, smooth=5)


# ---------- pictures for the wall, one for each new style ----------
def frame(edge, sky):
    box((0, 0.06, 1.1), (2.5, 0.12, 2.0), mat(sky, 0.8, emit=0.25), 0.03)
    m = mat(edge, 0.35, coat=0.5)
    for x, z, w, h in ((0, 2.14, 2.74, 0.22), (0, 0.06, 2.74, 0.22), (-1.26, 1.1, 0.22, 2.2), (1.26, 1.1, 0.22, 2.2)):
        box((x, -0.02, z), (w, 0.24, h), m, 0.07)


def flat(x, z, w, h, col, y=-0.02):
    ball((x, y, z), (w, 0.03, h), mat(col, 0.6, emit=0.2))


def tri(a, b, c, col, y=-0.03):
    mesh_obj('tri', [(a[0], y, a[1]), (b[0], y, b[1]), (c[0], y, c[1])], [(0, 1, 2)], mat(col, 0.6, emit=0.2), False)


def art_winter():
    frame('#dceefc', '#8fc4f0')
    flat(0, 0.45, 1.1, 0.30, '#ffffff')
    flat(-0.25, 0.85, 0.42, 0.40, '#ffffff', -0.05)
    flat(-0.25, 1.40, 0.28, 0.27, '#ffffff', -0.08)
    for dx in (-0.1, 0.1):
        flat(-0.25 + dx, 1.47, 0.04, 0.045, '#2a2628', -0.14)
    tri((-0.25, 1.36), (-0.25, 1.28), (0.05, 1.32), '#f28c28', -0.15)
    for z, w in ((0.75, 0.42), (1.05, 0.34), (1.32, 0.24)):
        tri((0.65 - w, z - 0.18), (0.65 + w, z - 0.18), (0.65, z + 0.32), '#3f8a5a')
    for x, z in ((-0.9, 1.7), (-0.55, 1.95), (0.15, 1.8), (0.95, 1.85), (0.35, 1.45), (-0.95, 1.15)):
        flat(x, z, 0.05, 0.05, '#ffffff')


def art_ocean():
    frame('#2a9d9b', '#57b7d6')
    flat(0, 0.35, 1.1, 0.18, '#f6e2a8')
    for x, z, c, s in ((-0.35, 1.35, '#f28c28', 1), (0.50, 0.90, '#ef7fa0', -1)):
        flat(x, z, 0.36, 0.23, c, -0.05)
        tri((x - 0.30 * s, z), (x - 0.62 * s, z + 0.22), (x - 0.62 * s, z - 0.22), c, -0.05)
        flat(x + 0.18 * s, z + 0.05, 0.045, 0.045, '#1a1a22', -0.10)
    for x in (-0.95, 0.95):
        tube([(x, -0.04, 0.35), (x + 0.12, -0.04, 0.7), (x - 0.08, -0.04, 1.0), (x + 0.06, -0.04, 1.3)], 0.05, mat('#3f9e5a', 0.6))
    for x, z, r in ((0.2, 1.65, 0.07), (0.38, 1.85, 0.05), (-0.75, 1.8, 0.04)):
        ring(x, -0.04, z, r, 0.012, mat('#ffffff', 0.5, emit=0.5))


def art_farm():
    frame('#a9713d', '#9fd6fb')
    flat(0, 0.30, 1.15, 0.34, '#7fc46a')
    box((-0.25, -0.04, 0.85), (0.85, 0.05, 0.70), mat('#d9453f', 0.6, emit=0.15), 0.02)
    tri((-0.78, 1.20), (0.28, 1.20), (-0.25, 1.68), '#8a2a20', -0.08)
    box((-0.25, -0.08, 0.72), (0.30, 0.03, 0.42), mat('#fff6e0', 0.6, emit=0.2), 0.02)
    flat(0.82, 1.72, 0.22, 0.22, '#ffd23a')
    for x in (0.45, 0.68, 0.91):
        box((x, -0.05, 0.62), (0.07, 0.04, 0.36), mat('#fff6e0', 0.6, emit=0.2), 0.02)
    box((0.68, -0.07, 0.68), (0.62, 0.03, 0.07), mat('#fff6e0', 0.6, emit=0.2), 0.02)


def art_castle():
    frame('#f4bb35', '#b9a0e0')
    flat(0, 0.28, 1.15, 0.30, '#7fc46a')
    stone = mat('#dcd8e4', 0.7, emit=0.15)
    box((0, -0.04, 0.80), (1.0, 0.05, 0.62), stone, 0.02)
    for x, h in ((-0.62, 1.05), (0.62, 1.05), (0, 1.30)):
        box((x, -0.06, 0.45 + h / 2), (0.34, 0.05, h), stone, 0.02)
        tri((x - 0.24, 0.45 + h), (x + 0.24, 0.45 + h), (x, 0.90 + h), '#d9453f', -0.10)
    box((0, -0.09, 0.68), (0.28, 0.03, 0.40), mat('#8a5230', 0.6), 0.10)


def art_sakura():
    frame('#e88aa8', '#ffe4ee')
    tube([(-1.1, -0.03, 0.3), (-0.4, -0.03, 0.9), (0.1, -0.03, 1.15), (0.9, -0.03, 1.75)], [0.10, 0.07, 0.05, 0.02], mat('#6f4530', 0.7))
    tube([(-0.2, -0.03, 1.0), (0.25, -0.03, 0.75), (0.75, -0.03, 0.8)], [0.05, 0.03, 0.015], mat('#6f4530', 0.7))
    rnd = random.Random(3)
    for cx, cz in ((-0.55, 0.95), (0.05, 1.35), (0.55, 1.55), (0.85, 1.80), (0.75, 0.80), (0.25, 0.70), (-0.15, 1.05)):
        col = rnd.choice(('#ff9fc0', '#ffb8d0', '#f77fa8'))
        for k in range(5):
            a = 2 * PI * k / 5
            flat(cx + math.cos(a) * 0.11, cz + math.sin(a) * 0.11, 0.095, 0.095, col, -0.07)
        flat(cx, cz, 0.05, 0.05, '#ffe36b', -0.11)


# ---------- plants ----------
def pot(col, band):
    lathe([(0, 0), (0.58, 0), (0.80, 0.82), (0.88, 0.86), (0.86, 1.02), (0, 1.0)], mat(col, 0.3, coat=0.7))
    ring(0, 0, 0.60, 0.74, 0.045, mat(band, 0.4), flat=True)


def plant_winter():
    pot('#3f86d6', '#ffffff')
    green, snow = mat('#2f7a50', 0.8), mat('#ffffff', 0.6, sheen=0.4)
    for z, r in ((1.0, 0.95), (1.5, 0.75), (2.0, 0.55)):
        lathe([(0, z), (r, z + 0.05), (0, z + 0.85)], green)
        ring(0, 0, z + 0.10, r * 0.92, 0.07, snow, flat=True)
    ball((0, 0, 2.92), 0.17, gold())


def plant_ocean():
    pot('#f6e2a8', '#2a9d9b')
    for i, (x, col) in enumerate(((-0.45, '#f2708a'), (0.0, '#f28c28'), (0.45, '#8a5cc0'))):
        m = mat(col, 0.6, bump=0.4, bump_scale=22)
        top = 2.3 - abs(x) + (0.15 if i == 1 else 0)
        tube([(x * 0.4, 0, 0.95), (x, 0, 1.5), (x * 1.1, 0, top)], [0.20, 0.16, 0.13], m)
        ball((x * 1.1, 0, top), 0.14, m)
        for s in (-1, 1):
            tube([(x, 0, 1.45), (x + s * 0.3, 0, 1.75), (x + s * 0.32, 0, 2.0)], [0.11, 0.09, 0.08], m)
            ball((x + s * 0.32, 0, 2.0), 0.09, m)


def plant_farm():
    pot('#c9702f', '#fff6e0')
    green = mat('#4f9e45', 0.7)
    for x, h, lean in ((-0.40, 2.3, -0.2), (0.05, 2.75, 0.05), (0.45, 2.1, 0.25)):
        tube([(x * 0.5, 0, 0.95), (x, 0, h * 0.6), (x + lean, 0, h)], 0.05, green)
        ball((x - 0.15, 0, h * 0.55), (0.24, 0.05, 0.11), green, rot=(0, 35, 0))
        for k in range(11):
            a = 2 * PI * k / 11
            ball((x + lean + math.cos(a) * 0.29, -0.04, h + math.sin(a) * 0.29), (0.15, 0.05, 0.085), mat('#ffc21f', 0.5), rot=(0, -math.degrees(a), 0))
        ball((x + lean, -0.10, h), (0.20, 0.09, 0.20), mat('#6f4524', 0.8, bump=0.8, bump_scale=18))


def plant_castle():
    pot('#8a6fd0', '#f4bb35')
    green, rnd = mat('#3f7a40', 0.8, bump=0.6, bump_scale=16), random.Random(11)
    ball((0, 0, 1.75), (0.85, 0.80, 0.82), green)
    for i in range(13):
        a, z = rnd.uniform(-2.75, -0.4), rnd.uniform(1.25, 2.35)
        r = 0.86 * math.sqrt(max(0.15, 1 - ((z - 1.75) / 0.84) ** 2))
        x, y = math.cos(a) * r, math.sin(a) * r * 0.95
        col = mat(rnd.choice(('#e4304f', '#f2547a', '#d91f45')), 0.45)
        ball((x, y, z), 0.14, col)
        ring(x, y - 0.12, z, 0.07, 0.022, col)


def plant_sakura():
    pot('#fff6fb', '#ff6fae')
    wood, rnd = mat('#6f4530', 0.7), random.Random(5)
    tube([(0, 0, 0.95), (-0.1, 0, 1.5), (0.08, 0, 1.95)], [0.14, 0.11, 0.09], wood)
    for x, z, r in ((-0.55, 2.15, 0.46), (0.45, 2.30, 0.50), (-0.02, 2.62, 0.50)):
        tube([(0.02, 0, 1.75), (x, 0, z)], 0.05, wood)
        for i in range(34):
            d = (rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))
            n = math.sqrt(sum(v * v for v in d))
            ball((x + d[0] / n * r, d[1] / n * r * 0.8, z + d[2] / n * r * 0.75), rnd.uniform(0.11, 0.16), mat(rnd.choice(('#ff9fc0', '#ffc4d8', '#f77fa8')), 0.7), seg=12)


SPRITES = {
    'piggy': (piggy, 14, 300), 'goldbell': (goldbell, 20, 300), 'cookbook': (cookbook, 12, 300), 'eggtimer': (eggtimer, 16, 260),
    'mixer': (mixer, 14, 300), 'juicer': (juicer, 22, 300), 'popper': (popper, 8, 300), 'trophy': (trophy, 14, 280),
}
for _t in ('winter', 'ocean', 'farm', 'castle', 'sakura'):
    SPRITES['art_' + _t] = (globals()['art_' + _t], 0, 320)
    SPRITES['plant_' + _t] = (globals()['plant_' + _t], 10, 300)
