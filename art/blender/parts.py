"""Single pieces of food. Each is ONE object centred on its own origin, so it can be checked alone and then dropped."""
import math, random
import bmesh
import bpy
from mathutils import Vector
from lib import *


def weld(main, extras):
    """Folds small details (crown, seeds) into the main piece so they can never drift away from it."""
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    bm.from_mesh(main.data)
    mats = list(main.data.materials)
    for e in extras:
        me = bpy.data.meshes.new_from_object(e.evaluated_get(dg), depsgraph=dg)
        me.transform(e.matrix_basis)
        m = me.materials[0]
        if m not in mats:
            mats.append(m)
            main.data.materials.append(m)
        first = len(bm.faces)
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        for f in bm.faces[first:]:
            f.material_index = mats.index(m)
        bpy.data.meshes.remove(me)
        bpy.data.objects.remove(e)
    bm.to_mesh(main.data)
    bm.free()
    main.data.update()
    return main


def blueberry_mesh(variant=0, r=0.16):
    """A slightly squat berry: deep blue with a soft dusty bloom, and a small puckered crown where the flower was."""
    rnd = random.Random(200 + variant)
    skin = mat('#161e52', 0.46, coat=0.2, mottle='#2b3b78', mottle_scale=rnd.uniform(1.4, 2.2), bump=0.05, bump_scale=60)
    o = ball((0, 0, 0), 1.0, skin, seg=64)
    for v in o.data.vertices:
        top = max(0.0, v.co.z - 0.90) / 0.10
        v.co.z = (v.co.z - 0.09 * top * top) * 0.90          # the dimple
        v.co *= r
    before = set(bpy.data.objects)
    dark = mat('#0b0d22', 0.7)
    cup = ball((0, 0, r * 0.800), (r * 0.17, r * 0.17, r * 0.035), dark, seg=20)
    for i in range(5):                                       # five short, ragged sepals around the dimple
        a = i * 2 * math.pi / 5 + rnd.uniform(-0.2, 0.2)
        c, sn = math.cos(a), math.sin(a)
        tube([(c * r * 0.15, sn * r * 0.15, r * 0.825), (c * r * 0.27, sn * r * 0.27, r * rnd.uniform(0.855, 0.875))],
                 [r * 0.05, r * 0.008], dark, res=2)
    bpy.context.view_layer.update()
    return weld(o, list(set(bpy.data.objects) - before))      # includes the tubes' round ends


def chip_mesh(variant=0, r=0.115):
    """A chocolate chip: flat bottom, soft shoulders, one small leaning point."""
    rnd = random.Random(300 + variant)
    prof = [(0, -0.55), (0.80, -0.55), (0.98, -0.42), (1.00, -0.18), (0.88, 0.14), (0.62, 0.40), (0.34, 0.64), (0.13, 0.90), (0, 0.98)]
    fine = []
    n = len(prof)
    for i in range(n - 1):
        p0, p1, p2, p3 = prof[max(i - 1, 0)], prof[i], prof[i + 1], prof[min(i + 2, n - 1)]
        for j in range(5):
            t = j / 5
            fine.append(tuple(max(0.0, 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
                                              + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)) if k == 0 else
                              0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
                                     + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in range(2)))
    o = lathe([(a * r, b * r) for a, b in fine + [prof[-1]]], mat('#3d1d0c', 0.3, coat=0.35), seg=64)
    lean = Vector((rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2)))
    for v in o.data.vertices:
        t = max(0.0, v.co.z / r - 0.3)
        v.co.x += lean.x * t * t * r * 2
        v.co.y += lean.y * t * t * r * 2
    return o


def cream_mesh(size=1.0, height=1.12, turns=0.9, seg=360, rows=300):
    """Whipped cream piped through a star nozzle: ridges that twist up to a curled tip."""
    m = mat('#e9e2d6', 0.55, sss=0.03, sheen=0.2)
    verts, faces = [], []
    for j in range(rows + 1):
        t = j / rows
        # three stacked coils that shrink as they climb
        coil = 1 - t
        bulge = 0.085 * math.sin(t * math.pi * 6 + 0.6) * (1 - t)
        radius = (0.66 * coil ** 0.75 + bulge + 0.012) * size
        z = (t ** 0.95) * 0.62 * size * height
        lean = 0.12 * t ** 3 * size
        for i in range(seg):
            a = i * 2 * math.pi / seg
            ridge = 1 + 0.10 * math.cos(9 * (a - turns * 2 * math.pi * t)) * (1 - 0.5 * t)
            verts.append((math.cos(a) * radius * ridge + lean, math.sin(a) * radius * ridge, z))
    for j in range(rows):
        for i in range(seg):
            k = (i + 1) % seg
            faces.append((j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i))
    faces.append(tuple(range(seg - 1, -1, -1)))
    faces.append(tuple(range(rows * seg, (rows + 1) * seg)))
    return mesh_obj('cream', verts, faces, m, True)
