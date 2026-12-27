"""Renders one part on its own so it can be checked before anything else: blender -b -P try_part.py -- outfile part"""
import math, os, sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from lib import _mats
import food, parts

out, part = sys.argv[sys.argv.index('--') + 1:][:2]
_mats.clear()
reset(); render_setup(); studio()
if part == 'slice':
    food.slice_of_strawberry((-0.52, 0, 0.0), 1.0, -18, 0, variant=1)
    food.slice_of_strawberry((0.52, 0, 0.0), 1.0, 26, 0, variant=4)
elif part == 'blueberry':
    a = parts.blueberry_mesh(1); a.location = (-0.19, 0, 0); a.rotation_euler = (0.55, 0.1, 0)
    b = parts.blueberry_mesh(3); b.location = (0.19, 0, 0); b.rotation_euler = (0.2, -0.8, 0.4)
elif part == 'chip':
    a = parts.chip_mesh(1); a.location = (-0.15, 0, 0)
    b = parts.chip_mesh(5); b.location = (0.15, 0, 0.02); b.rotation_euler = (1.25, 0.2, 0.7)
elif part == 'cream':
    parts.cream_mesh()
if part != 'combo':
    frame(34, 900, out=out)

if part == 'combo':
    import settle, more
    food.plate()
    food.pancake(0.11, 1.05, 1)
    base = [o for o in bpy.data.objects if o.type == 'MESH']
    pieces = []
    for i, (x, y, turn) in enumerate(((-0.34, -0.16, -35), (0.38, 0.02, 100), (-0.08, 0.36, 195))):
        o = food.slice_mesh(i + 1)
        o.scale = (0.74, 0.74, 0.74)
        bpy.context.view_layer.update()
        o.data.transform(o.matrix_basis); o.matrix_world.identity()
        pieces.append(settle.drop(o, x, y, turn, tilt=4))
    for i, (x, y) in enumerate(((0.02, -0.06), (0.16, -0.46), (0.44, 0.46), (-0.56, 0.22), (0.66, -0.26), (0.30, -0.30), (0.10, 0.62), (-0.20, -0.52))):
        o = parts.blueberry_mesh(i, 0.15)
        pieces.append(settle.drop(o, x, y, turn=i * 47, tilt=(i * 53) % 90 - 30))
    settle.check(pieces, base, 'strawberry+blueberry')
    frame(34, 900, out=out)
