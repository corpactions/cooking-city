"""Food, kitchen things and buttons' pictures."""
import math, random
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from lib import *
import parts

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


SLICE = [(0, -0.76), (0.08, -0.71), (0.20, -0.53), (0.32, -0.27), (0.40, 0.02), (0.41, 0.25), (0.33, 0.40), (0.18, 0.46), (0, 0.44)]


def rounded(points, steps=5):
    """Smooths a closed outline (Catmull-Rom curve through the points)."""
    out, n = [], len(points)
    for i in range(n):
        p0, p1, p2, p3 = (points[(i + k - 1) % n] for k in range(4))
        for j in range(steps):
            t = j / steps
            out.append(tuple(0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
                                    + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in range(2)))
    return out


SLICE_OUTLINE = rounded(SLICE + [(-x, y) for x, y in reversed(SLICE[1:-1])], 9)


def surface(x, y):
    """Height of whatever is already on top at (x, y), so nothing gets pushed through it."""
    bpy.context.view_layer.update()
    hit, loc = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, 20)), Vector((0, 0, -1)))[:2]
    return loc.z if hit else 0.0


def rest(local, move):
    """The lowest height at which these underside points clear everything below them."""
    need = -100.0
    for p in local:
        q = move @ p
        need = max(need, surface(q.x, q.y) - q.z)
    return need


TEX = (-0.48, 0.48, -0.82, 0.52)      # x0, x1, y0, y1 of the slice that the painting covers


def paint_flesh(size=640):
    """Paints the cut face of a hulled strawberry: dark skin, red flesh, feathery pale core, fine veins."""
    x0, x1, y0, y1 = TEX
    X, Y = np.meshgrid(np.linspace(x0, x1, size), np.linspace(y0, y1, size))
    rng = np.random.default_rng(5)

    def noise(cells):
        g = rng.random((cells + 2, cells + 2))
        t = np.linspace(0, cells, size)
        i = t.astype(int)
        f = t - i
        f = f * f * (3 - 2 * f)
        a = g[i][:, i] * (1 - f) + g[i][:, i + 1] * f
        b = g[i + 1][:, i] * (1 - f) + g[i + 1][:, i + 1] * f
        return a * (1 - f[:, None]) + b * f[:, None]

    fine, mid = noise(70) - 0.5, noise(22) - 0.5
    wX, wY = X + mid * 0.030 + fine * 0.012, Y + (noise(22) - 0.5) * 0.030      # wobble, so nothing is ruled straight

    pts = np.array(SLICE_OUTLINE)
    ang = np.arctan2(pts[:, 1], pts[:, 0])
    order = np.argsort(ang)
    R = np.interp(np.arctan2(Y, X), ang[order], np.hypot(*pts.T)[order], period=2 * math.pi)
    ring = np.hypot(X, Y) / R

    def hexrgb(h):
        return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])

    img = np.ones((size, size, 3)) * hexrgb('#dc2230')

    def paint(colour, amount):
        nonlocal img
        t = np.clip(amount, 0, 1)[..., None]
        img = img * (1 - t) + hexrgb(colour) * t

    def smooth(a, b, v):
        t = np.clip((v - a) / (b - a), 0, 1)
        return t * t * (3 - 2 * t)

    paint('#bd0f1f', smooth(0.55, 0.86, ring + mid * 0.16))                  # deeper red towards the skin
    halo = np.hypot(wX / 0.15, (wY - 0.02) / 0.34)
    paint('#ee5f62', 1 - smooth(0.35, 1.0, halo))                            # pink around the core
    # veins: from the core out to each seed, curving upwards a little
    for k in range(1, len(SLICE_OUTLINE), max(1, len(SLICE_OUTLINE) // 22)):
        ex, ey = SLICE_OUTLINE[k]
        sx, sy = 0.0, max(-0.30, min(0.22, ey * 0.55 - 0.04))
        mx, my = ex * 0.45, sy + (ey - sy) * 0.25
        near = np.full((size, size), 9.0)
        along = np.zeros((size, size))
        for t in np.linspace(0, 0.86, 70):
            px = (1 - t) ** 2 * sx + 2 * (1 - t) * t * mx + t * t * ex
            py = (1 - t) ** 2 * sy + 2 * (1 - t) * t * my + t * t * ey
            d = np.hypot(wX - px, wY - py)
            along = np.where(d < near, t, along)
            near = np.minimum(near, d)
        paint('#f7a29e', (1 - smooth(0.002, 0.011, near)) * (0.80 - along * 0.75))
    # the core: narrow, pale, ragged at the edges, wider near the top
    h = np.clip((wY + 0.42) / 0.72, 0, 1)
    half = 0.008 + 0.052 * np.sin(np.pi * np.clip(h, 0.02, 0.98) ** 1.5)
    inside = np.abs(wX + fine * 0.03) / half
    ends = smooth(-0.46, -0.30, wY) * (1 - smooth(0.24, 0.34, wY))
    paint('#f07c80', (1 - smooth(0.7, 1.9, inside)) * ends)
    paint('#f7b9bc', (1 - smooth(0.3, 1.1, inside)) * ends * 0.85)
    paint('#f0a8a0', (1 - smooth(0.006, 0.018, np.abs(wY - 0.33) + np.abs(wX) * 0.25)) * 0.6)   # where the stalk was
    paint('#9c0a16', smooth(0.93, 0.975, ring))                              # skin
    img = np.clip(img * (1 + fine[..., None] * 0.07 + mid[..., None] * 0.08), 0, 1)
    return img


def flesh_material():
    m = bpy.data.materials.get('flesh')
    if m:
        return m
    size = 640
    pic = bpy.data.images.new('flesh', size, size, alpha=True)
    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[..., :3] = paint_flesh(size)
    pic.pixels.foreach_set(rgba.ravel())
    pic.pack()
    m = bpy.data.materials.new('flesh')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.34
    b.inputs['Coat Weight'].default_value = 0.22
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = pic
    t.extension = 'EXTEND'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m


def slice_mesh(variant=0):
    """One half strawberry: flat cut face on top, rounded back underneath. Centred on its own origin,
    with its seeds attached, so it can be placed or dropped as one thing."""
    rnd = random.Random(100 + variant)
    wide, skew = rnd.uniform(0.92, 1.08), rnd.uniform(-0.06, 0.06)

    def shape(x, y):          # no two berries are the same or quite symmetrical
        return x * wide * (1 + 0.04 * math.sin(y * 7 + variant)) + skew * y * y, y

    out = SLICE_OUTLINE
    n, rings = len(out), 40
    verts, spots, faces = [], [], []

    def ring(k, z, paint_k):
        for x, y in out:
            sx, sy = shape(x * k, y * k)
            verts.append((sx, sy, z))
            spots.append((x * paint_k, y * paint_k))

    for r in range(rings + 1):                                   # cut face
        k = max(r / rings, 0.001)
        ring(k, 0.085 + 0.012 * (1 - k * k), k)
    for k, z in ((1.012, 0.070), (1.012, 0.040), (0.985, -0.005), (0.93, -0.055), (0.83, -0.105), (0.68, -0.145),
                 (0.45, -0.172), (0.22, -0.184), (0.001, -0.188)):    # rounded skin underneath
        ring(k, z, 0.985)
    total = len(verts) // n
    for r in range(total - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((r * n + i, (r + 1) * n + i, (r + 1) * n + j, r * n + j))
    o = mesh_obj('slice', verts, faces, flesh_material(), True)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0015)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    o.data.materials.append(mat('#c01420', 0.3, coat=0.4))        # the skin on the back
    for i, f in enumerate(o.data.polygons):
        if i // n >= rings + 1:
            f.material_index = 1
    uv = o.data.uv_layers.new(name='uv')
    x0, x1, y0, y1 = TEX
    for loop in o.data.loops:
        x, y = spots[loop.vertex_index]
        uv.data[loop.index].uv = ((x - x0) / (x1 - x0), (y - y0) / (y1 - y0))
    seed = mat('#e9b23c', 0.45, coat=0.2)
    seeds = []
    for row, (k, z, step) in enumerate(((0.997, 0.032, 9), (0.930, -0.042, 11))):
        for i in range(3 + row * 4, n, max(1, n // step)):   # seeds set into the skin of the back
            x, y = out[i]
            if y < 0.34:
                sx, sy = shape(x * k, y * k)
                b = ball((sx, sy, z + rnd.uniform(-0.008, 0.008)), (0.011, 0.015, 0.010), seed, seg=10)
                seeds.append(b)
    bpy.context.view_layer.update()
    return parts.weld(o, seeds)


def slice_of_strawberry(loc, s=1.0, turn=0.0, tip=8.0, variant=None):
    """A cut strawberry resting on what is under it. Its point faces `turn` degrees."""
    out = SLICE_OUTLINE
    move = Matrix.Translation((loc[0], loc[1], 0)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ \
        Matrix.Rotation(math.radians(tip), 4, 'X') @ Matrix.Scale(s, 4)
    under = [Vector((x * k, y * k, z)) for k, z in ((0.985, -0.005), (0.83, -0.105), (0.45, -0.172)) for x, y in out[::5]] + \
        [Vector((0, 0, -0.188))]
    z = max(rest(under, move), loc[2] + 0.188 * s)
    o = slice_mesh(int(abs(turn)) % 7 if variant is None else variant)
    o.matrix_world = Matrix.Translation((0, 0, z + 0.003)) @ move
    return o


def strawberries():
    import more                      # a bowl of cut strawberries, tipped in like every other topping
    more.bowlful(more.SLICES, '#5aa9d6', lambda r: (((-0.42, 0.28, -130), (0.42, 0.30, 130), (-0.34, -0.34, -50), (0.38, -0.32, 55)),
                                                    ((0.0, 0.36, 180), (-0.24, -0.04, -20), (0.28, 0.02, 35))), 0.92, 3, 'strawberries')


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


def lemon_wheel(c, r, turn=0.0):
    """A cut orange (the drink is orange juice; the code still calls it lemon)."""
    cx, cy, cz = c
    ball((cx, cy, cz), (r, r * 0.16, r), mat('#f27400', 0.35, coat=0.5, bump=0.4, bump_scale=40))
    ball((cx, cy - r * 0.10, cz), (r * 0.88, r * 0.09, r * 0.88), mat('#ffe9c4', 0.4))
    pulp = mat('#ff9400', 0.2, coat=0.8, emit=0.12, bump=0.5, bump_scale=30)
    y = cy - r * 0.20
    for i in range(8):
        a0 = turn + 2 * math.pi * i / 8 + 0.07
        a1 = turn + 2 * math.pi * (i + 1) / 8 - 0.07
        arc = [(cx + math.cos(a0 + (a1 - a0) * k / 6) * r * 0.76, y, cz + math.sin(a0 + (a1 - a0) * k / 6) * r * 0.76) for k in range(7)]
        mid = (a0 + a1) / 2
        tip = (cx + math.cos(mid) * r * 0.12, y, cz + math.sin(mid) * r * 0.12)
        pts = [tip] + arc
        mesh_obj('pulp', pts, [tuple(range(len(pts)))], pulp, False)


def ice_cube(c, size, rot):
    box(c, (size, size, size), mat('#eef8ff', 0.05, coat=1, alpha=0.55, emit=0.12), size * 0.22, rot)


def ring(x, y, z, r, thick, m):
    tube([(x + math.cos(a) * r, y + math.sin(a) * r, z) for a in [i * math.pi / 18 for i in range(36)]], thick, m, cyclic=True)


GLASS_RIM = ('#f4fbff', 0.04)


def empty_glass(x, y, s):
    lathe([(0, 0.02 * s), (0.47 * s, 0.02 * s), (0.64 * s, 1.75 * s)], mat('#dff1ff', 0.03, coat=1, alpha=0.16), loc=(x, y, 0))
    lathe([(0, 0.02 * s), (0.46 * s, 0.02 * s), (0.475 * s, 0.14 * s), (0, 0.14 * s)], mat('#cfe8fb', 0.05, coat=1, alpha=0.6), loc=(x, y, 0))
    rim = mat(GLASS_RIM[0], GLASS_RIM[1], coat=1)
    ring(x, y, 1.75 * s, 0.64 * s, 0.030 * s, rim)
    ring(x, y, 0.03 * s, 0.47 * s, 0.028 * s, rim)
    for dx, top in ((-0.40, 1.50), (-0.30, 0.75)):                 # two shine lines on the glass
        tube([(x + dx * s, y - 0.50 * s, 0.35 * s), (x + (dx - 0.06) * s, y - 0.55 * s, top * s)], [0.012 * s, 0.022 * s],
             mat('#ffffff', 0.2, emit=0.7, alpha=0.8))


def glass_of_lemonade(x=0.0, y=0.0, s=1.0):
    juice = mat('#ffd84a', 0.08, coat=0.8, emit=0.30, alpha=0.88)
    lathe([(0, 0.14 * s), (0.45 * s, 0.14 * s), (0.585 * s, 1.45 * s), (0, 1.45 * s)], juice, loc=(x, y, 0))
    lathe([(0, 1.452 * s), (0.585 * s, 1.452 * s)], mat('#ffe98a', 0.1, emit=0.35), loc=(x, y, 0))
    ice_cube((x - 0.20 * s, y - 0.12 * s, 1.50 * s), 0.34 * s, (18, 24, 30))
    ice_cube((x + 0.22 * s, y + 0.05 * s, 1.47 * s), 0.30 * s, (-20, 14, -35))
    ice_cube((x + 0.05 * s, y - 0.42 * s, 1.18 * s), 0.27 * s, (12, -18, 20))     # seen through the drink
    empty_glass(x, y, s)
    p0, p1 = Vector((x + 0.05 * s, y + 0.05, 0.5 * s)), Vector((x + 0.55 * s, y - 0.05, 2.45 * s))
    for i in range(10):
        a, b = p0.lerp(p1, i / 10), p0.lerp(p1, (i + 1) / 10)
        tube([tuple(a), tuple(b)], 0.062 * s, mat('#e8455c' if i % 2 else '#fffaf2', 0.4))
    lemon_wheel((x - 0.60 * s, y - 0.20 * s, 1.72 * s), 0.42 * s, 0.2)


def lemonade():
    glass_of_lemonade()


def jug():
    juice = mat('#ffd84a', 0.08, coat=0.8, emit=0.30, alpha=0.90)
    lathe([(0, 0.12), (0.70, 0.12), (0.88, 0.45), (0.87, 1.0), (0.72, 1.45), (0, 1.45)], juice)
    lathe([(0, 1.452), (0.72, 1.452)], mat('#ffe98a', 0.1, emit=0.35))
    ice_cube((-0.22, -0.15, 1.52), 0.40, (18, 24, 30))
    ice_cube((0.30, 0.05, 1.50), 0.36, (-22, 12, -30))
    lemon_wheel((-0.30, -0.92, 0.95), 0.34, 0.1)
    lemon_wheel((0.33, -0.90, 0.58), 0.29, 0.5)
    glass = mat('#dff1ff', 0.03, coat=1, alpha=0.18)
    lathe([(0, 0.02), (0.74, 0.02), (0.95, 0.42), (0.93, 1.02), (0.72, 1.62), (0.70, 1.82), (0.80, 2.10)], glass)
    rim = mat(GLASS_RIM[0], GLASS_RIM[1], coat=1)
    ring(0, 0, 2.10, 0.80, 0.035, rim)
    ring(0, 0, 0.04, 0.74, 0.035, rim)
    handle = mat('#cfe8fb', 0.05, coat=1, alpha=0.75)
    tube([(0.74, 0, 1.90), (1.36, 0, 1.75), (1.38, 0, 0.90), (0.92, 0, 0.55)], 0.11, handle)
    tube([(-0.72, 0, 1.98), (-1.04, 0, 2.16)], [0.16, 0.06], handle)
    tube([(-0.62, -0.62, 0.40), (-0.68, -0.66, 1.20)], [0.02, 0.035], mat('#ffffff', 0.2, emit=0.7, alpha=0.8))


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
    empty_glass(0, 0, 1.0)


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
