"""The pitchers that tip over a glass: a real spout, already tilted, so the drink leaves from its tip.
  blender -b -P pourers.py -- <outdir>      prints where each spout tip lands in its picture."""
import math, os, sys
import bpy
from mathutils import Matrix, Vector
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from lib import *
from lib import _mats
import food, soda

TILT = -50                                             # degrees: the spout dips to the left
DRINKS = {'juice': ('#ff8c00', '#ffbe2e'), 'cocoa': ('#57280f', '#7d4524'), 'milk': ('#f6e2b8', '#fff4dc')}


def lip(x, y, z):
    """Pulls the rim out into a pouring lip on the left side, smoothly, the way a real pitcher is pinched."""
    d = math.pi - abs(math.atan2(y, x))
    w = math.cos(d / 0.85 * math.pi / 2) ** 2 if d < 0.85 else 0.0
    h = min(1.0, max(0.0, (z - 0.95) / 0.60)) ** 2
    return x - 0.46 * w * h, y * (1 - 0.18 * w * h), z + 0.13 * w * h


def pitcher(kind):
    a, b = DRINKS[kind]
    wall = [(0, 0), (0.80, 0), (0.86, 0.10)] + [(0.86 - 0.18 * (z - 0.10) / 1.20, z) for z in (0.40, 0.70, 0.95, 1.10, 1.22)] + \
        [(0.68, 1.30), (0.695, 1.37), (0.71, 1.43), (0.725, 1.49), (0.74, 1.55)]
    body = lathe(wall, mat('#e6f5ff', 0.03, coat=1, alpha=0.09), seg=96)
    for v in body.data.vertices:
        v.co = lip(*v.co)
    # the drink fills the glass right to its walls, so no pale ring shows round it
    lathe([(0, 0.04), (0.82, 0.04), (0.845, 0.11), (0.69, 1.22), (0, 1.22)], mat(a, 0.16, coat=0.8, emit=0.05))
    lathe([(0, 1.225), (0.68, 1.225)], mat(b, 0.25, emit=0.08))
    rim = mat('#f4fbff', 0.08, coat=1)
    tube([lip(math.cos(i * math.pi / 48) * 0.74, math.sin(i * math.pi / 48) * 0.74, 1.55) for i in range(96)], 0.05, rim, cyclic=True)
    tube([(0.72, 0, 1.35), (1.20, 0, 1.25), (1.20, 0, 0.60), (0.80, 0, 0.35)], 0.11, rim)
    tip = lip(-0.74, 0, 1.55)
    # the drink running up the lip, so it carries straight on into the stream the game draws
    tube([(-0.58, 0, 1.22), (-0.80, 0, 1.42), (-0.98, 0, 1.55), (tip[0] + 0.04, 0, tip[2] - 0.01)], [0.17, 0.13, 0.09, 0.055],
         mat(a, 0.2, coat=0.6, emit=0.2))
    # one garnish each, all the same size, tucked just inside the front of the rim so that the rim runs across it
    if kind == 'juice': food.lemon_wheel((0.22, -0.69, 1.55), 0.42, 0.3)
    if kind == 'cocoa': marshmallow((0.17, -0.37, 1.55))
    if kind == 'milk': food.strawberry((0.20, -0.52, 1.20), 0.72, 0.3)
    return Vector(tip)


def marshmallow(at):
    lathe([(0, -0.27), (0.25, -0.27), (0.33, -0.26), (0.365, -0.235), (0.375, -0.18), (0.375, 0.18), (0.365, 0.235), (0.33, 0.26), (0.25, 0.27), (0, 0.27)],
          mat('#fff6ef', 0.8, sheen=0.5), loc=at, rot=(24, 44, 0))


def fountain_tap(kind):
    soda.tap(kind)
    return Vector((0, -0.06, 0.13))                  # the mouth of the nozzle


out = sys.argv[sys.argv.index('--') + 1]
for kind in sys.argv[sys.argv.index('--') + 2:] or list(DRINKS) + ['soda', 'lemonade']:
    reset(); _mats.clear(); studio(); render_setup(samples=64)
    before = set(bpy.data.objects)
    tip = fountain_tap(kind) if kind in ('soda', 'lemonade') else pitcher(kind)
    turn = Matrix.Rotation(math.radians(0 if kind in ('soda', 'lemonade') else TILT), 4, 'Y')
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        o.matrix_world = turn @ o.matrix_world
    tip = turn @ tip
    frame(16, 360, out=os.path.join(out, 'pour_%s.png' % kind))
    u = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, tip)
    size = bpy.context.scene.render
    print('TIP', kind, round(u.x, 3), round(1 - u.y, 3), 'aspect', round(size.resolution_y / size.resolution_x, 3))
