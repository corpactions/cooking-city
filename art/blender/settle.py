"""Lets food land the way real food does: each piece is dropped on its own onto what is already there and
stays where it comes to rest. Then `check` reports anything passing through something else or left in the air."""
import math
import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
import food

MARGIN = 0.003


def _make(o, kind, shape):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.rigidbody.object_add(type=kind)
    rb = o.rigid_body
    rb.collision_shape = shape
    if shape == 'MESH':
        rb.mesh_source = 'FINAL'
    rb.use_margin = True
    rb.collision_margin = MARGIN
    rb.friction = 1.0
    rb.restitution = 0.0
    return rb


def ground():
    """Everything already in the scene holds still."""
    if not bpy.context.scene.rigidbody_world:
        bpy.ops.rigidbody.world_add()
    w = bpy.context.scene.rigidbody_world
    w.substeps_per_frame = 10
    w.solver_iterations = 12
    for o in [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.rigid_body]:
        _make(o, 'PASSIVE', 'CONVEX_HULL' if o.get('dropped') else 'MESH')


def drop(o, x, y, turn=0.0, tilt=0.0, height=0.04, frames=36, roll=0.995):
    """Puts `o` just above whatever is at (x, y), lets it fall, and freezes it there."""
    import time
    t0 = time.time()
    ground()
    rot = Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(tilt), 4, 'X')
    local = [v.co.copy() for v in o.data.vertices]
    low = min((rot @ p).z for p in local)
    reach = max(math.hypot((rot @ p).x, (rot @ p).y) for p in local) * 1.05
    o.hide_viewport = True                       # so the look downwards does not find itself
    steps = [reach * k / 5 for k in range(-5, 6)]
    top = max(food.surface(x + dx, y + dy) for dx in steps for dy in steps if math.hypot(dx, dy) <= reach)
    o.hide_viewport = False
    o.matrix_world = Matrix.Translation((x, y, top - low + height)) @ rot
    rb = _make(o, 'ACTIVE', 'CONVEX_HULL')
    rb.linear_damping = 0.9
    rb.angular_damping = roll
    sc = bpy.context.scene
    sc.rigidbody_world.point_cache.frame_end = frames
    bpy.ops.ptcache.free_bake_all()
    for f in range(1, frames + 1):
        sc.frame_set(f)
    bpy.context.view_layer.update()
    rest = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.rigidbody.object_remove()
    sc.frame_set(1)
    o.matrix_world = rest
    o['dropped'] = True
    bpy.context.view_layer.update()
    print('dropped', o.name, round(time.time() - t0, 2), flush=True)
    return o


def sit(o, x, y, turn=0.0, lean=0.6, sink=0.02):
    """For soft things like cream: the piece stays where it is put instead of sliding off. It leans with the
    surface and is lowered until it first touches, then pressed in a little."""
    o.hide_viewport = True
    bpy.context.view_layer.update()
    hit, _, normal = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, 20)), Vector((0, 0, -1)))[:3]
    up = Vector((0, 0, 1))
    if hit and normal.z < 0:                     # whichever way the surface was built, lean away from it upwards
        normal = -normal
    n = up.lerp(normal if hit else up, lean).normalized()
    rot = up.rotation_difference(n).to_matrix().to_4x4() @ Matrix.Rotation(math.radians(turn), 4, 'Z')
    pts = [rot @ v.co for v in o.data.vertices][::4]
    z = max(food.surface(x + p.x, y + p.y) - p.z for p in pts if p.z < 0.0)
    o.hide_viewport = False
    o.matrix_world = Matrix.Translation((x, y, z - sink)) @ rot
    o['dropped'] = True
    bpy.context.view_layer.update()
    return o


def _tree(o):
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    bm.from_object(o, dg)
    bm.transform(o.matrix_world)
    tree = BVHTree.FromBMesh(bm)
    pts = [v.co.copy() for v in bm.verts]
    bm.free()
    return tree, pts


def _inside(tree, p):
    votes = 0
    for d in (Vector((0.11, 0.23, 0.97)), Vector((0.93, -0.31, 0.19)), Vector((-0.27, 0.91, -0.31))):
        d.normalize()
        hits, q = 0, p.copy()
        while hits < 40:
            loc = tree.ray_cast(q, d)[0]
            if loc is None:
                break
            hits += 1
            q = loc + d * 1e-4
        votes += hits % 2
    return votes >= 2


def check(pieces, base, name=''):
    """Prints every piece that pokes into another piece, or touches nothing at all."""
    trees = {o: _tree(o) for o in pieces + base}
    bad = []
    for i, o in enumerate(pieces):
        tree, pts = trees[o]
        nearest, deepest = 9.0, 0.0
        for other in pieces + base:
            if other is o:
                continue
            t2 = trees[other][0]
            for p in pts[::5]:
                loc, _, _, dist = t2.find_nearest(p)
                if loc is None:
                    continue
                nearest = min(nearest, dist)
                if other in pieces and dist > deepest and _inside(t2, p):
                    deepest = dist
        if deepest > 0.025:
            bad.append(f'piece {i} {o.name} pokes {deepest:.3f} into another')
        if nearest > 0.025:
            bad.append(f'piece {i} {o.name} floats {nearest:.3f}')
    print('CHECK', name, 'ok' if not bad else '; '.join(bad), f'({len(pieces)} pieces)', flush=True)
