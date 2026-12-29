"""Clean shop rooms: a quiet wall that is softened later, and a separate shelf that shows off what the player has bought.
  blender -b -P room.py -- <outdir> [names...]     768 x 520 game pixels = 7.68 x 5.2 units"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import bpy
from lib import *
from lib import _mats
args = sys.argv[sys.argv.index('--') + 1:]
Z = lambda px: 5.2 - px / 100
X = lambda px: px / 100 - 3.84


def start(clear):
    reset(); _mats.clear(); render_setup(samples=48, transparent=clear)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = srgb('#fdf8f2'); bg.inputs['Strength'].default_value = 0.85
    light('SUN', (-3, -5, 7), 2.3, '#fff4e2', 35)


def shoot(name, h=520, z=2.6):
    cam = bpy.data.cameras.new('c'); cam.type, cam.ortho_scale = 'ORTHO', 7.68
    co = link(bpy.data.objects.new('c', cam)); co.location = (0, -30, z); co.rotation_euler = (math.radians(90), 0, 0)
    sc = bpy.context.scene; sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = 1536, h * 2
    sc.render.filepath = os.path.join(args[0], name + '.png'); bpy.ops.render.render(write_still=True); print('DONE', name)


def outline(cx, z0, w, h, r, y, n=24):               # an arch or a rounded opening
    pts = [(cx - w / 2, y, z0), (cx + w / 2, y, z0)]
    for i in range(n + 1):
        a = math.pi * i / n
        pts.append((cx + math.cos(a) * w / 2, y, z0 + h - r + math.sin(a) * r))
    return pts


def view(cx, w, z0, h, r, y):                         # nothing out there but sky, one cloud and two hills
    pts = outline(cx, z0, w, h, r, y)
    m = bpy.data.materials.new('sky'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    co, sp, rp = nt.nodes.new('ShaderNodeTexCoord'), nt.nodes.new('ShaderNodeSeparateXYZ'), nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(co.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], rp.inputs[0])
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = srgb('#fff3d6'), srgb('#9fd4ee')
    e = rp.color_ramp.elements.new(0.22); e.color = srgb('#b9dfae')
    e = rp.color_ramp.elements.new(0.36); e.color = srgb('#e9f4e4')
    b.inputs['Roughness'].default_value = 1
    nt.links.new(rp.outputs[0], b.inputs['Base Color']); nt.links.new(rp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.45
    mesh_obj('view', pts, [tuple(range(len(pts)))], m, smooth=False)


def frame(cx, w, z0, h, r, y, m, bars=1):
    pts = outline(cx, z0, w, h, r, y)
    for a, b in zip(pts, pts[1:] + pts[:1]): tube([a, b], 0.075, m, res=2)
    for i in range(bars):
        x = cx + (i + 1) * w / (bars + 1) - w / 2
        top = z0 + h - r + r * math.sqrt(max(0, 1 - ((x - cx) / (w / 2)) ** 2))
        box((x, y, (z0 + top) / 2), (0.07, 0.07, top - z0), m, 0.02)


def shell(wall, low, trim, rail=355):
    box((0, 3, 2.6), (12, 0.2, 9), mat(wall, 1), 0)
    box((0, 2.85, Z(rail) / 2 - 1), (12, 0.12, Z(rail) + 2), mat(low, 1), 0)
    box((0, 2.75, Z(rail)), (12, 0.2, 0.10), mat(trim, 0.6), 0.04)


def room_a():                                         # sage wall, two tall arched windows
    start(False); shell('#c4e4d6', '#e9f5ec', '#ffffff')
    for cx in (X(192), X(576)):
        view(cx, 2.1, Z(350), 1.68, 1.05, 2.80); frame(cx, 2.1, Z(350), 1.68, 1.05, 2.74, mat('#fbfdf9', 0.6))
    shoot('room_a')


def room_b():                                         # warm blush wall, no windows at all
    start(False); shell('#ffd9c6', '#fff0e6', '#ffffff')
    for i in range(3):
        pts = outline(X(384), -1, 6.6 - i * 1.5, 4.55 - i * 0.55, (6.6 - i * 1.5) / 2 * 0.62, 2.88 - i * 0.02)
        mesh_obj('arch', pts, [tuple(range(len(pts)))], mat(('#ffe2d2', '#ffe9dc', '#fff0e6')[i], 1), smooth=False)
    shoot('room_b')


def room_c():                                         # one wide window onto a quiet sky
    start(False); shell('#cfe6f7', '#eef6fc', '#ffffff', 372)
    view(0, 7.1, Z(362), 1.80, 0.30, 2.80); frame(0, 7.1, Z(362), 1.80, 0.30, 2.74, mat('#ffffff', 0.6), 3)
    shoot('room_c')


def shelf(wood, lip):
    def make():
        start(True)
        box((0, 1.2, Z(158)), (7.36, 0.9, 0.12), mat(wood, 0.45, mottle=lip, mottle_scale=1.2), 0.04)
        box((0, 0.76, Z(162)), (7.36, 0.06, 0.05), mat('#d8b25a', 0.3, metal=0.8), 0.02)
        for x in (60, 276, 492, 708): box((X(x), 1.3, Z(171)), (0.10, 0.5, 0.16), mat('#d8b25a', 0.3, metal=0.8), 0.03)
    return make


ROOMS = {'room_a': room_a, 'room_b': room_b, 'room_c': room_c}
for n in args[1:] or ['room_a', 'room_b', 'room_c', 'shelf_oak', 'shelf_white']:
    if n in ROOMS: ROOMS[n]()
    else:
        shelf(*{'shelf_oak': ('#d9a468', '#c98f52'), 'shelf_white': ('#fbf7f0', '#f1eae0')}[n])(); shoot(n)
