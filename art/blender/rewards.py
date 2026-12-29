"""Earned rewards, never for sale: things for Rosy to wear, things for her corner, and things for the shop."""
import math, random
from lib import *
import characters
from characters import pale_star, spark
from more import cushion_ring, bone

PI = math.pi


def gold():
    return mat('#f6c02c', 0.22, metal=1)


# ---------- to wear ----------
def apron():
    white, red = mat('#fffaf0', 0.8, sheen=0.4), mat('#e4574f', 0.5, sheen=0.3)
    nx, nz = 16, 8
    verts, faces = [], []
    for j in range(nz + 1):
        v = j / nz                                     # 0 at the waist, 1 at the hem
        for i in range(nx + 1):
            u = i / nx * 2 - 1
            verts.append((u * (0.50 + 0.16 * v), -0.95 + 0.30 * u * u, 0.72 - 0.56 * v - 0.05 * v * (1 - u * u)))
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i
            faces.append((k, k + 1, k + nx + 2, k + nx + 1))
    mesh_obj('apron', verts, faces, white)
    top = [verts[i] for i in range(nx + 1)]
    tube([(x, y - 0.02, z) for x, y, z in top], 0.055, red)
    tube([(x, y - 0.02, z) for x, y, z in verts[nz * (nx + 1):]], 0.045, red)
    for s in (-1, 1):
        tube([(s * 0.50, -0.65, 0.72), (s * 0.72, -0.20, 0.80), (s * 0.66, 0.30, 0.84)], 0.045, red)
    box((0, -1.01, 0.38), (0.46, 0.04, 0.26), red, 0.04)
    for k, c in enumerate(('#ffd23a', '#4caf50')):
        tube([(-0.10 + k * 0.18, -1.02, 0.46), (-0.14 + k * 0.26, -1.04, 0.66)], 0.028, mat(c, 0.4))


def partycape():
    purple = mat('#7a3fd0', 0.4, coat=0.4, sheen=0.5, emit=0.08)
    nx, nz = 24, 12
    verts, faces = [], []
    for j in range(nz + 1):
        v = j / nz
        for i in range(nx + 1):
            u = i / nx * 2 - 1
            verts.append((u * (0.55 + 1.02 * v), 0.98 + 0.10 * math.sin(u * 9) * v, 1.55 - 1.45 * v - 0.14 * u * u * v))
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i
            faces.append((k, k + 1, k + nx + 2, k + nx + 1))
    mesh_obj('cape', verts, faces, purple)
    hem = [verts[nz * (nx + 1) + i] for i in range(0, nx + 1)]
    for n, p in enumerate(hem[::2]):
        ball((p[0], p[1] - 0.05, p[2]), 0.085, mat(('#ff4d6d', '#ffd23a', '#36c5f0', '#4cd964')[n % 4], 0.3, coat=0.6, emit=0.3))
    rnd = random.Random(4)
    for s in (-1, 1):
        for k, (x, z) in enumerate(((0.98, 1.00), (1.22, 0.62), (0.92, 0.36), (1.34, 0.28))):
            pale_star(s * x, 0.84, z, 0.14 if k % 2 == 0 else 0.10, mat(('#ffe13a', '#ffffff')[k % 2], 0.3, emit=0.9))


def fireglasses():
    y, z = -0.97, 2.17
    for s in (-1, 1):
        x = s * 0.33
        for k in range(12):
            a = 2 * PI * k / 12
            c = mat(('#ff4d6d', '#ffb703', '#ffe63b', '#4cd964', '#36c5f0', '#b388ff')[k % 6], 0.2, coat=0.9, emit=0.5)
            r = 0.40 if k % 2 == 0 else 0.34
            if s * math.cos(a) < -0.7:
                r = 0.27
            tube([(x + math.cos(a) * 0.23, y, z + math.sin(a) * 0.23), (x + math.cos(a) * r, y - 0.01, z + math.sin(a) * r)], [0.035, 0.012], c)
            ball((x + math.cos(a) * r, y - 0.02, z + math.sin(a) * r), 0.032, c, seg=12)
        tube([(x + math.cos(a) * 0.23, y, z + math.sin(a) * 0.23) for a in [i * PI / 12 for i in range(24)]], 0.045, gold(), cyclic=True)
        tube([(x + s * 0.23, y + 0.02, z + 0.04), (s * 0.70, -0.55, z + 0.08), (s * 0.78, -0.2, z + 0.05)], 0.03, gold())
    tube([(-0.10, y, z + 0.05), (0, y - 0.03, z + 0.11), (0.10, y, z + 0.05)], 0.035, gold())


def cupcakehat():
    paper, icing = mat('#59b8e8', 0.6), mat('#ff8fc0', 0.45, coat=0.5, sheen=0.3)
    y = -0.12
    lathe([(0, 2.66), (0.30, 2.66), (0.46, 3.00), (0, 3.00)], paper, loc=(0, y, 0))
    for i in range(16):
        a = 2 * PI * i / 16
        tube([(math.cos(a) * 0.31, y + math.sin(a) * 0.31, 2.68), (math.cos(a) * 0.47, y + math.sin(a) * 0.47, 2.99)], 0.022, mat('#8fd0f5', 0.6))
    for z, r, t in ((3.06, 0.40, 0.14), (3.24, 0.29, 0.13), (3.40, 0.17, 0.11)):
        tube([(math.cos(a) * r, y + math.sin(a) * r, z) for a in [i * PI / 12 for i in range(24)]], t, icing, cyclic=True)
    ball((0, y, 3.46), 0.14, icing)
    ball((0, y, 3.64), 0.14, mat('#d9302f', 0.15, coat=1))
    tube([(0, y, 3.74), (0.06, y, 3.88), (0.16, y, 3.94)], 0.020, mat('#4c8a35', 0.5))
    rnd = random.Random(5)
    for i in range(26):
        a, z, r = rnd.uniform(-PI, 0), *rnd.choice(((3.14, 0.46), (3.30, 0.36)))
        tube([(math.cos(a) * r, y + math.sin(a) * r, z), (math.cos(a) * r + 0.07, y + math.sin(a) * r, z + 0.03)], 0.022,
             mat(rnd.choice(('#ffd23a', '#4cd964', '#36c5f0', '#ffffff', '#7a3fd0')), 0.4))


# ---------- for the player's corner ----------
def bed_pancake():
    cake, edge = mat('#e8a54a', 0.7, mottle='#c47a2a', mottle_scale=2.2), mat('#f6cd84', 0.7)
    for n, (z, r) in enumerate(((0.0, 1.55), (0.30, 1.48))):
        lathe([(0, z), (r - 0.14, z), (r, z + 0.15), (r - 0.12, z + 0.30), (0, z + 0.30)], cake if n else edge)
    lathe([(0, 0.60), (0.80, 0.60), (0.98, 0.66), (1.16, 0.62), (1.22, 0.69), (1.10, 0.74), (0, 0.76)],
          mat('#a4561a', 0.12, coat=1), wobble=0.07)
    for a in (-2.5, -1.9, -0.9):
        x, y = math.cos(a) * 1.30, math.sin(a) * 1.30
        tube([(x * 0.82, y * 0.82, 0.70), (x, y, 0.62), (x * 1.08, y * 1.08, 0.36)], [0.09, 0.09, 0.07], mat('#a4561a', 0.12, coat=1))
    box((0.15, 0.55, 0.92), (0.62, 0.55, 0.30), mat('#ffd94a', 0.35, coat=0.4), 0.09, (0, 0, 18))
    bone(0, -1.55, 0.26, 0.55)


def bed_teacup():
    china, rim = mat('#f7fbff', 0.18, coat=0.9), mat('#3f86d6', 0.25, coat=0.8)
    lathe([(0, 0), (1.70, 0), (1.95, 0.14), (1.82, 0.18), (0, 0.10)], china)
    lathe([(0, 0.10), (0.85, 0.14), (1.30, 0.45), (1.50, 0.95), (1.55, 1.10), (1.40, 1.10), (1.28, 0.70), (0, 0.55)], china)
    for z, r, t in ((1.10, 1.48, 0.075), (0.62, 1.40, 0.05)):
        tube([(math.cos(a) * r, math.sin(a) * r, z) for a in [i * PI / 24 for i in range(48)]], t, rim, cyclic=True)
    tube([(1.45, 0, 0.98), (2.00, 0, 0.92), (2.02, 0, 0.52), (1.30, 0, 0.40)], 0.11, china)
    lathe([(0, 0.55), (1.18, 0.62), (1.30, 0.86), (0, 0.98)], mat('#ffb8d0', 0.85, sheen=0.5, bump=0.4, bump_scale=40))
    for x in (-0.85, 0, 0.85):
        y = -math.sqrt(1.45 ** 2 - x * x) - 0.05
        for k in range(5):
            a = 2 * PI * k / 5
            ball((x + math.cos(a) * 0.11, y, 0.85 + math.sin(a) * 0.11), (0.09, 0.04, 0.09), mat('#ff6f9f', 0.35, coat=0.5), seg=14)
        ball((x, y - 0.04, 0.85), 0.06, mat('#ffd23a', 0.3), seg=14)


def toy_waffle():
    cake, deep = mat('#eaa640', 0.55, coat=0.3), mat('#bd7422', 0.55)
    box((0, 0, 1.0), (1.8, 0.42, 1.8), cake, 0.28)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            box((i * 0.50, -0.215, 1.0 + j * 0.50), (0.34, 0.05, 0.34), deep, 0.06)
    for s in (-1, 1):
        ball((s * 0.34, -0.30, 1.22), (0.14, 0.06, 0.16), mat('#ffffff', 0.3))
        ball((s * 0.34, -0.36, 1.21), (0.075, 0.03, 0.09), mat('#2a1a10', 0.15, coat=1))
        ball((s * 0.56, -0.30, 0.86), (0.13, 0.04, 0.08), mat('#ff7f8f', 0.5))
    tube([(-0.26, -0.33, 0.80), (0, -0.36, 0.66), (0.26, -0.33, 0.80)], 0.045, mat('#5a2a12', 0.5))
    box((0.55, -0.10, 1.92), (0.44, 0.34, 0.24), mat('#ffd94a', 0.3, coat=0.5), 0.09, (0, 18, 0))


def toy_penguin():
    ink, white, orange = mat('#2b3450', 0.8, sheen=0.5), mat('#fdfdfd', 0.8, sheen=0.4), mat('#f79a1f', 0.5)
    blob([((0, 0, 0.75), (0.68, 0.55, 0.72)), ((0, 0, 1.55), (0.52, 0.48, 0.48))], ink, voxel=0.03)
    ball((0, -0.34, 0.78), (0.48, 0.28, 0.56), white)
    for s in (-1, 1):
        ball((s * 0.17, -0.40, 1.62), (0.19, 0.12, 0.21), white)
        ball((s * 0.16, -0.52, 1.62), (0.07, 0.03, 0.09), mat('#141018', 0.15, coat=1))
        ball((s * 0.30, -0.30, 0.08), (0.24, 0.34, 0.09), orange)
        ball((s * 0.72, -0.05, 0.82), (0.14, 0.20, 0.42), ink, rot=(0, -s * 24, 0))
    ball((0, -0.55, 1.42), (0.14, 0.18, 0.08), orange)
    lathe([(0, 1.92), (0.32, 1.92), (0.30, 2.16), (0, 2.16)], white)
    blob([((0, 0, 2.30), (0.40, 0.34, 0.22)), ((-0.24, 0, 2.24), 0.17), ((0.24, 0, 2.24), 0.17)], white, voxel=0.03, smooth=5)


# ---------- for the shop ----------
def lanterns():
    tube([(-2.2, 0, 2.0), (-1.1, 0, 1.55), (0, 0, 1.75), (1.1, 0, 1.55), (2.2, 0, 2.0)], 0.03, mat('#5a3a2a', 0.7))
    for x, z, c in ((-1.75, 1.78, '#ff4d6d'), (-0.90, 1.56, '#ffb703'), (0.0, 1.72, '#4cd964'), (0.90, 1.56, '#36c5f0'), (1.75, 1.78, '#b388ff')):
        ball((x, 0, z - 0.55), (0.34, 0.30, 0.40), mat(c, 0.55, emit=0.55))
        for r, dz in ((0.17, -0.16), (0.17, -0.94)):
            lathe([(0, 0), (r, 0), (r * 0.9, 0.09), (0, 0.09)], gold(), loc=(x, 0, z + dz))
        tube([(x, 0, z), (x, 0, z - 0.10)], 0.02, gold())
        tube([(x, 0, z - 0.94), (x, 0, z - 1.22)], [0.03, 0.09], mat(c, 0.6))


def goldwhisk():
    box((0, 0, 0.16), (1.3, 0.9, 0.32), mat('#6f3f22', 0.35, coat=0.6), 0.09)
    g = gold()
    tube([(0, 0, 0.30), (0, 0, 1.15)], 0.14, g)
    for z in (0.55, 0.75, 0.95):
        tube([(math.cos(a) * 0.15, math.sin(a) * 0.15, z) for a in [i * PI / 10 for i in range(20)]], 0.028, g, cyclic=True)
    for k in range(4):
        a = k * PI / 4
        rad = lambda t: math.sin(t) * (0.20 + 0.46 * (1 - math.cos(t)) / 2) * 1.05     # narrow at the handle, full at the top
        pts = [(rad(t) * math.cos(a), rad(t) * math.sin(a), 1.10 + (1 - math.cos(t)) * 0.88) for t in [i * PI / 16 for i in range(17)]]
        pts += [(-x, -y, z) for x, y, z in reversed(pts[:-1])]
        tube(pts, 0.04, g)
    for x, z, r in ((-0.85, 2.3, 0.14), (0.82, 2.55, 0.18), (0.95, 1.2, 0.11)):
        spark(x, -0.4, z, r)


def dishframe():
    edge = mat('#f4bb35', 0.25, metal=1)
    box((0, 0.06, 1.1), (2.3, 0.12, 2.0), mat('#fff4dc', 0.8, emit=0.3), 0.03)
    for x, z, w, h in ((0, 2.14, 2.56, 0.24), (0, 0.06, 2.56, 0.24), (-1.16, 1.1, 0.24, 2.2), (1.16, 1.1, 0.24, 2.2)):
        box((x, -0.04, z), (w, 0.26, h), edge, 0.09)
    for x in (-1.16, 1.16):
        for z in (0.06, 2.14):
            ball((x, -0.20, z), 0.15, mat('#e4574f', 0.2, coat=0.9))
    pale_star(0, -0.22, 2.30, 0.30, mat('#ffe13a', 0.3, emit=0.6))


def partycake():
    sponge, pink, white = mat('#f3c67a', 0.7), mat('#ff8fc0', 0.4, coat=0.5), mat('#fffdf8', 0.5, coat=0.3)
    lathe([(0, 0), (1.15, 0), (1.22, 0.10), (0, 0.12)], mat('#59b8e8', 0.2, coat=0.9))
    for z, r, h, m in ((0.12, 0.98, 0.56, pink), (0.68, 0.72, 0.50, white), (1.18, 0.46, 0.44, pink)):
        lathe([(0, z), (r, z), (r, z + h), (0, z + h)], m)
        tube([(math.cos(a) * r, math.sin(a) * r, z + h) for a in [i * PI / 18 for i in range(36)]], 0.07, white if m is pink else pink, cyclic=True)
        for i in range(9):
            a = 2 * PI * i / 9
            ball((math.cos(a) * r, math.sin(a) * r, z + h * 0.45), 0.075, mat(('#ffd23a', '#4cd964', '#36c5f0')[i % 3], 0.3, coat=0.6), seg=14)
    for x, c in ((-0.22, '#36c5f0'), (0, '#ffd23a'), (0.22, '#4cd964')):
        tube([(x, 0, 1.62), (x, 0, 1.98)], 0.045, mat(c, 0.4))
        ball((x, 0, 2.09), (0.06, 0.06, 0.11), mat('#ffb703', 0.4, emit=2.0))


def tacohat():
    """Only the taco truck gives this one: a little taco worn as a cap."""
    import truck
    before = set(bpy.data.objects)
    truck.sign_taco((0, 0, 0), 1.0)
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        if o.parent is None:
            o.location = (o.location.x * 0.62, o.location.y * 0.62 - 0.12, o.location.z * 0.62 + 2.90)
            o.scale = [v * 0.62 for v in o.scale]


WEARS = {'hat.taco': tacohat, 'hat.cupcake': cupcakehat, 'glasses.firework': fireglasses, 'back.partycape': partycape, 'apron.cook': apron}
SPRITES = {n: (f, 24, 400) for n, f in (('bed_pancake', bed_pancake), ('bed_teacup', bed_teacup), ('toy_waffle', toy_waffle),
    ('toy_penguin', toy_penguin), ('shelf_lanterns', lanterns), ('shelf_whisk', goldwhisk), ('shelf_frame', dishframe), ('shelf_cake', partycake))}
