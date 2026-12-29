"""Mr. Dill, the helper for hire.  blender -b -P art/blender/helpers.py -- art/out"""
import math, sys, os, random
import bpy, bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from lib import *
from mathutils import Vector

WHITE = lambda: mat('#fdfaf0', 0.35, coat=0.4)
BLACK = lambda: mat('#1c1414', 0.25, coat=0.6)


def cap(c, r, m, cut, tilt=0.0):
    """The top of a ball: an eyelid. cut is where it ends, -1 (all of it) to 1 (nothing)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=40, radius=1)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_inner=True)
    me = bpy.data.meshes.new('lid'); bm.to_mesh(me); bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    me.materials.append(m)
    o = link(bpy.data.objects.new('lid', me))
    o.location = c; o.scale = (r, r, r); o.rotation_euler = (math.radians(-12), tilt, 0)
    md = o.modifiers.new('t', 'SOLIDIFY'); md.thickness = 0.07; md.offset = 1
    return o


def eye(x, y, z, r, skin, lid=0.3, tilt=0.0, iris='#6b4a1f'):
    """A half shut, unimpressed eye."""
    ball((x, y, z), r, mat('#fffdf4', 0.18, coat=0.8))
    ball((x, y - r * 0.86, z - r * 0.1), (r * 0.46, r * 0.2, r * 0.46), mat(iris, 0.15, coat=1))
    ball((x, y - r * 1.01, z - r * 0.1), (r * 0.26, r * 0.1, r * 0.26), BLACK())
    ball((x - r * 0.12, y - r * 1.09, z - r * 0.0), r * 0.085, mat('#ffffff', 0.2, emit=1.4))
    cap((x, y, z), r * 1.07, skin, lid, tilt)


def chain(points, radii, n=9):
    """Ball positions along a smooth path, for melting into a limb."""
    out = []
    pts = [Vector(p) for p in points]
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for j in range(n):
            u = j / n
            q = 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)
            out.append((tuple(q), radii[i] + (radii[i + 1] - radii[i]) * u))
    out.append((tuple(pts[-1]), radii[-1]))
    return out


def surface(body, x, z):
    """How far forward the body reaches at (x, z): the y of its front face."""
    bpy.context.view_layer.update()
    ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    hit, loc, _n, _i = ev.ray_cast((x, -5, z), (0, 1, 0))
    return loc.y if hit else 0.0


def bow_wing(body, k, z, m):
    """Half a cloth bow tie, bent to lie against the body, puffed, with a fold."""
    nu, nv = 14, 12
    front, back = [], []
    for i in range(nu + 1):
        u = i / nu
        x = k * (0.05 + 0.34 * u)
        h = 0.055 + 0.105 * math.sin(min(u * 1.25, 1.0) * math.pi / 2)
        if u > 0.86:
            h *= 1 - ((u - 0.86) / 0.14) ** 2 * 0.22
        for j in range(nv + 1):
            v = j / nv * 2 - 1
            zz = z + v * h
            y = surface(body, x, zz)
            puff = 0.085 * (1 - v ** 4) * (0.45 + 0.55 * math.sin(u * math.pi * 0.85)) - 0.022 * math.exp(-(v * 5) ** 2) * (1 - u)
            front.append((x, y - 0.03 - max(puff, 0.012), zz))
            back.append((x, y - 0.008, zz))
    verts = front + back
    n = len(front)
    at = lambda i, j: i * (nv + 1) + j
    faces = []
    for i in range(nu):
        for j in range(nv):
            q = (at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))
            faces += [q, tuple(n + v for v in q[::-1])]
    edge = [at(i, 0) for i in range(nu + 1)] + [at(nu, j) for j in range(1, nv + 1)] + [at(i, nv) for i in range(nu - 1, -1, -1)] + [at(0, j) for j in range(nv - 1, 0, -1)]
    for e, f in zip(edge, edge[1:] + edge[:1]):
        faces.append((e, f, f + n, e + n))
    o = mesh_obj('wing', verts, faces, m)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()


def soda_hat(cx, z, r):
    """A cloth soda-shop hat that goes right round the head it sits on."""
    cloth = mat('#fbf9f2', 0.8, sheen=0.4, bump=0.18, bump_scale=55)
    red = mat('#d02c30', 0.6, sheen=0.3, bump=0.15, bump_scale=55)
    outer = [(r, z), (r + 0.02, z + 0.035), (r, z + 0.20), (r - 0.05, z + 0.34), (r * 0.62, z + 0.45), (r * 0.3, z + 0.49), (0, z + 0.50)]
    lathe(outer, cloth, (cx, 0, 0), scale=(1, 0.98, 1))
    for lo, hi in ((0.055, 0.14), (0.19, 0.215)):
        lathe([(r + 0.022 - max(0, lo - 0.05) * 0.14, z + lo), (r + 0.03 - max(0, hi - 0.05) * 0.14, z + hi)], red, (cx, 0, 0), scale=(1, 0.98, 1))
    tube([(cx + math.cos(a) * (r + 0.004), math.sin(a) * (r + 0.004) * 0.98, z + 0.012) for a in [i * math.pi / 12 for i in range(24)]], 0.02, cloth, cyclic=True)


def pickle(bust=False):
    skin = mat('#6e9b2c', 0.4, coat=0.45, bump=0.55, bump_scale=11, mottle='#4f7a1e', mottle_scale=3.2)
    parts = chain([(0.08, 0, 0.72), (-0.05, 0, 1.45), (0.0, 0, 2.15), (0.1, 0, 2.62)], [0.6, 0.74, 0.66, 0.5], 8)
    for x, y, z in ((-0.62, -0.3, 0.8), (0.55, -0.42, 1.0), (-0.52, -0.46, 2.3), (0.66, -0.22, 1.72), (-0.72, -0.2, 1.55),
                    (0.58, -0.3, 2.3), (0.2, -0.68, 0.45), (-0.4, -0.55, 0.55)):
        parts.append(((x * 0.94, y * 0.94, z), 0.1))
    for k in (-1, 1):                                  # arms and hands grow out of him, hands on hips
        if bust:
            continue
        parts += chain([(k * 0.55, -0.05, 1.5), (k * 1.08, -0.18, 1.3), (k * 1.14, -0.32, 0.85), (k * 0.78, -0.46, 0.71)], [0.17, 0.11, 0.095, 0.105], 14)
        hand = [((k * 0.80, -0.455, 0.72), 0.125)]          # a white glove over the hand, with a turned cuff at the wrist
        hand.append(((k * 0.70, -0.48, 0.70), (0.17, 0.13, 0.16)))
        for f, (z, reach) in enumerate(((0.80, 0.42), (0.69, 0.39), (0.58, 0.43))):
            hand += chain([(k * 0.68, -0.52, z - 0.01), (k * 0.54, -0.6, z), (k * reach, -0.62, z - 0.02)], [0.082, 0.07, 0.058], 8)
        hand += chain([(k * 0.72, -0.48, 0.78), (k * 0.73, -0.46, 0.9), (k * 0.62, -0.5, 0.93)], [0.092, 0.072, 0.06], 8)
        white = mat('#fbfaf5', 0.6, sheen=0.35, bump=0.1, bump_scale=60)
        blob(hand, white, voxel=0.016, smooth=3)
        tube([(k * 0.93, -0.40, 0.768), (k * 0.83, -0.44, 0.73)], [0.15, 0.125], white)
        along = Vector((k * -0.36, -0.14, -0.14)).normalized()
        side = along.orthogonal().normalized()
        other = along.cross(side)
        tube([Vector((k * 0.945, -0.395, 0.774)) + (side * math.cos(i * math.pi / 8) + other * math.sin(i * math.pi / 8)) * 0.14 for i in range(16)], 0.034, white, cyclic=True)
    body = blob(parts, skin, voxel=0.019, smooth=4)
    brown = mat('#2a1608', 0.55, sheen=0.4)
    for k in (-1, 1):
        eye(k * 0.29, -0.62, 1.98, 0.23, skin, 0.14, k * 0.2)
        tube([(k * 0.07, -0.86, 2.21), (k * 0.32, -0.92, 2.31 if k < 0 else 2.43), (k * 0.54, -0.74, 2.27 if k < 0 else 2.35)], [0.05, 0.082, 0.035], brown)
        if bust:
            continue
        shoe = mat('#2b1b12', 0.28, coat=0.6, bump=0.1, bump_scale=40)
        tube([(k * 0.28, -0.05, 0.42), (k * 0.34, -0.1, 0.18)], 0.11, skin)
        blob([((k * 0.36, -0.22, 0.13), (0.24, 0.36, 0.14)), ((k * 0.34, -0.02, 0.17), (0.2, 0.2, 0.17))], shoe, voxel=0.02, smooth=4)
    lip = [(x, surface(body, x, z) - 0.012, z) for x, z in ((-0.25, 1.49), (-0.05, 1.56), (0.25, 1.48))]
    tube(lip, [0.022, 0.038, 0.022], mat('#22300a', 0.4))
    red = mat('#cf2a2c', 0.55, sheen=0.5, bump=0.16, bump_scale=70)
    for k in (-1, 1):
        bow_wing(body, k, 1.13, red)
    y = surface(body, 0.0, 1.13)
    blob([((0, y - 0.085, 1.13), (0.082, 0.062, 0.1))], mat('#a81f25', 0.55, sheen=0.5, bump=0.16, bump_scale=70), voxel=0.012, smooth=2)
    soda_hat(0.1, 2.83, 0.485)


out = sys.argv[sys.argv.index('--') + 1]
for name, bust, width in (('dill', False, 440), ('dill_bust', True, 400)):
    lib.reset(); lib._mats.clear()
    pickle(bust)
    lib.studio()
    lib.render_setup(samples=96)
    lib.frame(8, width, margin=0.02, out=out + '/' + name + '.png')
