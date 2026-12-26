"""Shared helpers for the scripted Blender art. Front of every model faces -Y, Z is up."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise


def srgb(hexstr):
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    h = hexstr.lstrip('#')
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


_mats = {}


def mat(color, rough=0.55, sss=0.0, metal=0.0, coat=0.0, emit=0.0, sheen=0.0,
        bump=0.0, bump_scale=40, mottle=None, mottle_scale=3.0, alpha=1.0, trans=0.0):
    key = (color, rough, sss, metal, coat, emit, sheen, bump, bump_scale, mottle, mottle_scale, alpha, trans)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new('m%d' % len(_mats))
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']

    def put(name, v):
        if name in b.inputs:
            b.inputs[name].default_value = v
    put('Base Color', srgb(color))
    put('Roughness', rough)
    put('Metallic', metal)
    put('Coat Weight', coat)
    put('Sheen Weight', sheen)
    put('Alpha', alpha)
    put('Transmission Weight', trans)
    if sss:
        put('Subsurface Weight', 1.0)
        put('Subsurface Scale', sss)
        put('Subsurface Radius', (1.0, 0.45, 0.25))
    if emit:
        put('Emission Color', srgb(color))
        put('Emission Strength', emit)
    coord = nt.nodes.new('ShaderNodeTexCoord')
    if mottle:
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = mottle_scale
        nz.inputs['Detail'].default_value = 4
        nt.links.new(coord.outputs['Object'], nz.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = 0.38
        ramp.color_ramp.elements[0].color = srgb(color)
        ramp.color_ramp.elements[1].position = 0.64
        ramp.color_ramp.elements[1].color = srgb(mottle)
        nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    if bump:
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = bump_scale
        nt.links.new(coord.outputs['Object'], nz.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = 0.05
        nt.links.new(nz.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    _mats[key] = m
    return m


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def mesh_obj(name, verts, faces, m, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if m:
        me.materials.append(m)
    return link(bpy.data.objects.new(name, me))


def _from_bm(bm, m, smooth=True):
    me = bpy.data.meshes.new('p')
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    if m:
        me.materials.append(m)
    return link(bpy.data.objects.new('p', me))


def place(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    o.scale = scale
    return o


def ball(loc, r, m, rot=(0, 0, 0), seg=40):
    """Sphere or ellipsoid: r is a number or an (x, y, z) radius."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2 + 4, radius=1)
    s = (r, r, r) if isinstance(r, (int, float)) else r
    return place(_from_bm(bm, m), loc, rot, s)


def box(loc, size, m, bevel=0.05, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = _from_bm(bm, m)
    if bevel:
        md = o.modifiers.new('b', 'BEVEL')
        md.width = bevel
        md.segments = 4
        md.limit_method = 'ANGLE'
    return place(o, loc, rot)


def lathe(profile, m, loc=(0, 0, 0), seg=72, rot=(0, 0, 0), scale=(1, 1, 1), wobble=0.0, seed=1):
    """Spin a list of (radius, z) points around Z. Radius 0 closes an end."""
    verts, faces = [], []
    n = len(profile)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for r, z in profile:
            w = 1 + wobble * noise.noise(Vector((math.cos(a) * 2.2 + seed, math.sin(a) * 2.2, z)))
            verts.append((math.cos(a) * r * w, math.sin(a) * r * w, z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1):
            faces.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    o = mesh_obj('lathe', verts, faces, m)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return place(o, loc, rot, scale)


def tube(points, radii, m, res=12, cyclic=False):
    """Soft tube through the points, with round ends."""
    cu = bpy.data.curves.new('t', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 1.0
    cu.bevel_resolution = 8
    cu.resolution_u = res
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(points) - 1)
    rs = [radii] * len(points) if isinstance(radii, (int, float)) else radii
    for bp, p, r in zip(sp.bezier_points, points, rs):
        bp.co = p
        bp.radius = r
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.use_cyclic_u = cyclic
    cu.materials.append(m)
    o = link(bpy.data.objects.new('tube', cu))
    if not cyclic:
        ball(points[0], rs[0], m, seg=20)
        ball(points[-1], rs[-1], m, seg=20)
    return o


def blob(parts, m, voxel=0.03, smooth=8):
    """Melt several ellipsoids [(loc, radius), ...] into one soft sculpted shape."""
    bm = bmesh.new()
    for loc, r in parts:
        s = (r, r, r) if isinstance(r, (int, float)) else r
        mx = Matrix.Translation(loc) @ Matrix.Diagonal((*s, 1))
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1, matrix=mx)
    o = _from_bm(bm, m)
    md = o.modifiers.new('r', 'REMESH')
    md.mode = 'VOXEL'
    md.voxel_size = voxel
    md.use_smooth_shade = True
    sm = o.modifiers.new('s', 'SMOOTH')
    sm.iterations = smooth
    sm.factor = 0.6
    return o


def text(body, loc, size, m, extrude=0.01, rot=(90, 0, 0), bold=True, font=None):
    cu = bpy.data.curves.new('txt', 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.extrude = extrude
    cu.offset = size * (0.016 if bold else 0)
    if font:
        cu.font = bpy.data.fonts.load(font, check_existing=True)
    cu.materials.append(m)
    o = link(bpy.data.objects.new('txt', cu))
    return place(o, loc, rot)


def fur(obj, m_list, count, length, width, flow=(0, 0, -1), curl=0.35, seed=3, keep=None):
    """Grow soft strands over an object's surface (as tiny tapered blades)."""
    rnd = random.Random(seed)
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    mw = obj.matrix_world.copy()
    tris = []
    total = 0.0
    for t in me.loop_triangles:
        a, b, c = [mw @ me.vertices[i].co for i in t.vertices]
        area = (b - a).cross(c - a).length / 2
        total += area
        tris.append((total, a, b, c))
    ev.to_mesh_clear()
    import bisect
    cum = [t[0] for t in tris]
    buckets = [([], []) for _ in m_list]
    flow = Vector(flow)
    for _ in range(count):
        _, a, b, c = tris[min(bisect.bisect(cum, rnd.random() * total), len(tris) - 1)]
        u, v = rnd.random(), rnd.random()
        if u + v > 1:
            u, v = 1 - u, 1 - v
        p = a + (b - a) * u + (c - a) * v
        if keep and not keep(p):
            continue
        nrm = (b - a).cross(c - a).normalized()
        jit = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * curl
        d1 = (nrm * 0.75 + flow * 0.35 + jit).normalized()
        d2 = (nrm * 0.25 + flow * 0.9 + jit * 1.4).normalized()
        ln = length * rnd.uniform(0.6, 1.3)
        p1 = p + d1 * ln * 0.55
        p2 = p1 + d2 * ln * 0.45
        side = d1.cross(Vector((0.3, -1, 0.2))).normalized() * width
        verts, faces = buckets[rnd.randrange(len(m_list))]
        n = len(verts)
        verts += [p - side, p + side, p1 + side * 0.6, p1 - side * 0.6, p2]
        faces += [(n, n + 1, n + 2, n + 3), (n + 3, n + 2, n + 4)]
    for (verts, faces), m in zip(buckets, m_list):
        mesh_obj('fur', verts, faces, m)


def light(kind, loc, energy, color='#ffffff', size=1.0, target=(0, 0, 0)):
    l = bpy.data.lights.new('l', kind)
    l.energy = energy
    l.color = srgb(color)[:3]
    if kind == 'AREA':
        l.size = size
    if kind == 'SUN':
        l.angle = math.radians(size)
    if kind == 'POINT':
        l.shadow_soft_size = size
    o = link(bpy.data.objects.new('l', l))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def studio(world='#ffe6cc', strength=0.42):
    """Warm key, cool soft fill and a golden rim: the same light for every sprite."""
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = srgb(world)
    bg.inputs['Strength'].default_value = strength
    light('SUN', (-4, -6, 6), 2.6, '#fff0d8', 25)
    light('SUN', (6, -5, 1), 0.7, '#cfe0ff', 40)
    light('SUN', (3, 5, 4), 2.4, '#ffc46b', 10)


def render_setup(samples=96, transparent=True):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP'):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == kind
            sc.cycles.device = 'GPU'
            print('RENDER DEVICE', kind, gpus[0].name)
            break
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.exposure = -0.12


def frame(elev, width_px, margin=0.03, out=None):
    """Orthographic camera looking down by `elev` degrees, cropped tightly to the model."""
    bpy.context.view_layer.update()
    e = math.radians(elev)
    fwd = Vector((0, math.cos(e), -math.sin(e)))
    right = Vector((1, 0, 0))
    up = right.cross(fwd)
    dg = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for inst in dg.object_instances:
        o = inst.object
        if o.type not in {'MESH', 'CURVE', 'FONT'}:
            continue
        me = o.to_mesh()
        if not me:
            continue
        mw = inst.matrix_world
        for v in me.vertices:
            p = mw @ v.co
            xs.append(p.dot(right))
            ys.append(p.dot(up))
        o.to_mesh_clear()
    w = (max(xs) - min(xs)) * (1 + 2 * margin)
    h = (max(ys) - min(ys)) * (1 + 2 * margin)
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h)
    co = link(bpy.data.objects.new('c', cam))
    mid = right * ((max(xs) + min(xs)) / 2) + up * ((max(ys) + min(ys)) / 2)
    co.location = mid - fwd * 40
    co.rotation_euler = (math.radians(90) - e, 0, 0)
    sc = bpy.context.scene
    sc.camera = co
    sc.render.resolution_x = width_px
    sc.render.resolution_y = max(1, round(width_px * h / w))
    if out:
        sc.render.filepath = out
        bpy.ops.render.render(write_still=True)
