"""The three treasure chests, shut and open. Uses the camera and lights of stage_parts.
  blender -b -P chests.py -- <outdir> [names...]"""
import math, os, random, sys
import bpy
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
argv, sys.argv = sys.argv, sys.argv[:sys.argv.index('--') + 1] + [sys.argv[sys.argv.index('--') + 1], 'plate_none']
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stage_parts.py'), encoding='utf-8').read()
ns = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stage_parts.py'), '__name__': 'parts'}
src = src.replace("('cake_', 'order_')", "('cake_', 'order_', 'chest_')")    # no floor shadow: they float over the game
src = src.replace("name.startswith('order_'):", "name.startswith(('order_', 'chest_')):")
exec(src.split("args = sys.argv")[0], ns)
sys.argv = argv
from lib import *

W, D, H, R = 2.6, 1.7, 1.05, 0.85        # width, depth, height of the box, radius of the lid


def half_barrel(x0, x1, r, z, m, n=28):
    """The rounded lid: a half cylinder lying along x, flat side down at height z."""
    verts, faces = [], []
    for x in (x0, x1):
        for i in range(n + 1):
            a = math.pi * i / n
            verts.append((x, -math.cos(a) * r, z + math.sin(a) * r * 0.78))
    for i in range(n):
        faces.append((i, i + 1, n + 2 + i, n + 1 + i))
    faces.append(tuple(range(n + 1))[::-1])
    faces.append(tuple(range(n + 1, 2 * n + 2)))
    faces.append((0, n + 1, 2 * n + 1, n))
    return mesh_obj('lid', verts, faces, m, smooth=False)


def coin(loc, gold, rim, tilt):
    o = lathe([(0, 0), (0.24, 0), (0.26, 0.035), (0.24, 0.07), (0.19, 0.07), (0.17, 0.055), (0, 0.055)], gold, seg=28)
    o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(tilt[0], 4, 'X') @ Matrix.Rotation(tilt[1], 4, 'Y')


def gem(loc, colour, r):
    o = ball(loc, (r, r, r * 0.8), mat(colour, 0.04, coat=1, emit=0.35), seg=8)
    for p in o.data.polygons:
        p.use_smooth = False


def chest(tier, opened):
    def build():
        random.seed(7)
        body, band, dark = {
            'light': ('#b06a33', '#7d8896', '#6a3a18'),
            'medium': ('#2f79c4', '#e3eaf4', '#1c4f86'),
            'big': ('#8a3fc0', '#ffc22e', '#57217f'), 'secret': ('#161033', '#ffd23a', '#0c0820')}[tier]
        wood = mat(body, 0.42, coat=0.35, bump=0.25, bump_scale=14)
        metal = mat(band, 0.24, metal=1.0)
        gold = mat('#ffc22e', 0.22, metal=1.0, emit=0.12)
        seam = mat(dark, 0.6)
        inside = mat('#4a2410', 0.8)

        # the box: four walls and a floor, so it can hold treasure
        t = 0.14
        box((0, -D / 2 + t / 2, H / 2), (W, t, H), wood, 0.05)
        box((0, D / 2 - t / 2, H / 2), (W, t, H), wood, 0.05)
        for s in (-1, 1):
            box((s * (W / 2 - t / 2), 0, H / 2), (t, D - 2 * t, H), wood, 0.05)
        box((0, 0, 0.08), (W - t, D - t, 0.16), inside, 0.02)
        for z in (0.37, 0.70):                                      # plank seams
            box((0, -D / 2 - 0.004, z), (W - 0.1, 0.02, 0.035), seam, 0.008)
        for x in (-0.78, 0.78):                                     # bands up the front
            box((x, -D / 2 - 0.03, H / 2), (0.26, 0.10, H + 0.02), metal, 0.035)
            for z in (0.16, H - 0.16):
                ball((x, -D / 2 - 0.09, z), 0.055, gold, seg=16)
        for s in (-1, 1):                                           # corner caps and feet
            for y in (-1, 1):
                box((s * (W / 2 - 0.07), y * (D / 2 - 0.07), H / 2), (0.20, 0.20, H + 0.06), metal, 0.05)
                ball((s * (W / 2 - 0.1), y * (D / 2 - 0.1), 0.02), (0.20, 0.20, 0.12), metal if tier != 'light' else seam)
        box((0, -D / 2 - 0.02, H - 0.02), (W + 0.08, 0.12, 0.13), metal, 0.04)

        # the lid, built shut and swung back about its far edge
        before = set(bpy.context.scene.collection.objects)
        half_barrel(-W / 2, W / 2, R, H, wood)
        for x, w in ((-0.78, 0.26), (0.78, 0.26), (-W / 2 + 0.08, 0.18), (W / 2 - 0.08, 0.18)):
            half_barrel(x - w / 2, x + w / 2, R + 0.045, H, metal)
        box((0, -R - 0.01, H + 0.04), (W + 0.08, 0.10, 0.12), metal, 0.04)
        box((0, -R - 0.07, H - 0.06), (0.52, 0.12, 0.56), gold, 0.11)      # the lock
        ball((0, -R - 0.14, H - 0.02), (0.075, 0.05, 0.075), seam, seg=16)
        box((0, -R - 0.14, H - 0.14), (0.06, 0.05, 0.18), seam, 0.015)
        if tier != 'light':
            gem((0, -R * 0.66, H + R * 0.60), '#ff3d6e' if tier == 'big' else '#49e0ff', 0.17)
        if tier == 'big':
            for x, c in ((-0.40, '#49e0ff'), (0.40, '#3fe06a')):
                gem((x, -R * 0.66, H + R * 0.58), c, 0.13)
            for x in (-W / 2 + 0.08, 0, W / 2 - 0.08):                      # little gold crown along the top
                ball((x, 0, H + R * 0.78 + 0.10), 0.11, gold)
        if opened:
            bpy.context.view_layer.update()
            hinge = Vector((0, R, H))
            swing = Matrix.Translation(hinge) @ Matrix.Rotation(math.radians(-98), 4, 'X') @ Matrix.Translation(-hinge)
            for o in set(bpy.context.scene.collection.objects) - before:
                o.matrix_world = swing @ o.matrix_world
            heap = {'light': 40, 'medium': 75, 'big': 130, 'secret': 130}[tier]
            rim = mat('#d9930f', 0.3, metal=1)
            box((0, 0, H * 0.34), (W - 2 * t, D - 2 * t, H * 0.55), mat('#e0a21c', 0.35, metal=1, emit=0.15), 0.05)
            for i in range(heap):
                x, y = random.uniform(-0.98, 0.98), random.uniform(-0.55, 0.50)
                top = {'light': 0.02, 'medium': 0.22, 'big': 0.45, 'secret': 0.45}[tier]
                z = H * 0.60 + random.uniform(0, 0.16) + top * max(0, 1 - (x / 1.1) ** 2 - (y / 0.75) ** 2) * random.uniform(0.6, 1.2)
                coin((x, y, z), gold, rim, (random.uniform(-0.5, 0.7), random.uniform(-0.5, 0.5)))
            if tier != 'light':
                for i in range(5 if tier == 'medium' else 11):
                    x, y = random.uniform(-0.85, 0.85), random.uniform(-0.45, 0.3)
                    gem((x, y, H * 0.95 + (0.34 if tier == 'big' else 0.18) * max(0, 1 - (x / 1.1) ** 2)),
                        random.choice(['#ff3d6e', '#49e0ff', '#3fe06a', '#c65cff']), 0.14)
        if tier == 'secret':                                        # rainbow crystals, a big star lock and light leaking out
            cols = ('#ff3d6e', '#ff9a14', '#ffe84a', '#3fe06a', '#49e0ff', '#c65cff')
            if not opened:
                for i, c in enumerate(cols):
                    x = -0.95 + i * 0.38
                    tube([(x, 0, H + R * 0.76), (x * 1.08, 0, H + R * 0.76 + 0.55 - abs(i - 2.5) * 0.09)], [0.13, 0.008], mat(c, 0.05, coat=1, emit=0.9))
                for x, z in ((-1.55, 1.9), (1.6, 1.6), (-1.5, 0.5), (1.55, 0.4), (0.3, 2.45)):
                    m = mat('#fff6a0', 0.3, emit=2.5)
                    tube([(x - 0.18, -1.0, z), (x, -1.0, z), (x + 0.18, -1.0, z)], [0.004, 0.05, 0.004], m)
                    tube([(x, -1.0, z - 0.24), (x, -1.0, z), (x, -1.0, z + 0.24)], [0.004, 0.05, 0.004], m)
                pts = [(math.cos(math.pi / 2 + i * math.pi / 5) * (0.42 if i % 2 == 0 else 0.19), -R - 0.20,
                        H - 0.04 + math.sin(math.pi / 2 + i * math.pi / 5) * (0.42 if i % 2 == 0 else 0.19)) for i in range(10)]
                mesh_obj('star', pts + [(0, -R - 0.34, H - 0.04)], [(i, (i + 1) % 10, 10) for i in range(10)], mat('#ffd23a', 0.15, metal=0.7, emit=1.0), smooth=False)
            for i in range(14):
                c = cols[i % 6]
                gem((random.uniform(-0.9, 0.9), -D / 2 - 0.06, random.uniform(0.18, H - 0.2)) if i < 8 else
                    (random.uniform(-0.85, 0.85), random.uniform(-0.4, 0.3), H * 1.1 if opened else 0.3), c, 0.09 if i < 8 else 0.17)
        bpy.context.view_layer.update()
        turn = Matrix.Rotation(math.radians(-16), 4, 'Z')           # a little turned, so it reads as solid
        for o in bpy.context.scene.collection.objects:
            if o.type in {'MESH', 'CURVE'}:
                o.matrix_world = turn @ o.matrix_world
    return build


for tier, size in (('light', 0.82), ('medium', 0.94), ('big', 1.08), ('secret', 1.08)):
    ns['PARTS']['chest_%s' % tier] = (chest(tier, False), size)
    ns['PARTS']['chest_%s_open' % tier] = (chest(tier, True), size)
args = argv[argv.index('--') + 1:]
for n in args[1:] or [k for k in ns['PARTS'] if k.startswith('chest_')]:
    ns['render'](n, args[0])
