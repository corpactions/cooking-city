"""Cupcakes: a muffin in a paper case, a piped swirl of frosting and one thing on top; and the piping bags."""
import math
from mathutils import Vector
from lib import *
import food


FROST = {'fpink': '#ff8fbb', 'fblue': '#7cc4f5', 'fyellow': '#ffe89a'}
TOPPERS = ('cherry', 'star', 'candle')


def case():
    paper = mat('#b46fd0', 0.45, coat=0.3)
    lathe([(0, 0), (0.50, 0), (0.70, 0.62), (0, 0.62)], paper)
    for i in range(22):
        a = i * math.tau / 22
        tube([(math.cos(a) * 0.50, math.sin(a) * 0.50, 0.01), (math.cos(a) * 0.70, math.sin(a) * 0.70, 0.62)], 0.032, paper)
    cake = mat('#e3a23c', 0.55, bump=0.5, bump_scale=14, mottle='#c9801f', mottle_scale=3)
    blob([((0, 0, 0.66), (0.74, 0.74, 0.20))], cake, voxel=0.025, smooth=4)


def frosting(color):
    """A piped swirl: one thick rope winding up to a point."""
    m = mat(color, 0.4, sss=0.04, coat=0.35)
    pts, rad, turns, n = [], [], 3.3, 150
    for i in range(n + 1):
        t = i / n
        a, r = t * turns * math.tau, 0.56 * (1 - t) ** 0.85
        pts.append((math.cos(a) * r, math.sin(a) * r, 0.84 + 0.66 * t))
        rad.append((0.20 * (1 - t) + 0.045) * min(1.0, 0.25 + t * 9))
    tube(pts, rad, m)
    lathe([(0, 0.76), (0.58, 0.76), (0.40, 1.00), (0, 1.16)], m)


def star(z):
    gold = mat('#ffc93c', 0.25, coat=0.8, emit=0.18)
    pts = []
    for i in range(10):
        a, r = math.pi / 2 + i * math.pi / 5, 0.48 if i % 2 == 0 else 0.23
        pts.append((math.cos(a) * r, math.sin(a) * r))
    verts = [(x, -0.06, z + y) for x, y in pts] + [(x, 0.06, z + y) for x, y in pts]
    faces = [tuple(range(10)), tuple(range(19, 9, -1))] + [(i, i + 10, (i + 1) % 10 + 10, (i + 1) % 10) for i in range(10)]
    mesh_obj('star', verts, faces, gold, smooth=False)


def topper(kind):
    z = 1.50
    if kind == 'cherry':
        ball((0, 0, z + 0.14), 0.29, mat('#d9243c', 0.15, coat=1))
        tube([(0, 0, z + 0.38), (0.08, 0, z + 0.62), (0.27, 0, z + 0.72)], 0.038, mat('#3f7a30', 0.5))
    elif kind == 'star':
        star(z + 0.46)
    elif kind == 'candle':
        lathe([(0, z - 0.05), (0.085, z - 0.05), (0.085, z + 0.50), (0, z + 0.50)], mat('#ffffff', 0.35, coat=0.5))
        for i in range(4):
            food.ring(0, 0, z + 0.04 + i * 0.13, 0.087, 0.022, mat('#e8455f', 0.3, coat=0.5))
        ball((0, 0, z + 0.66), (0.07, 0.07, 0.14), mat('#ffb319', 0.3, emit=2.2))


def cupcake(color, top):
    def build():
        case()
        if color: frosting(FROST[color])
        if top: topper(top)
    return build


def bag(color):
    """A piping bag: cloth gathered and tied at the top, a metal star nozzle below, a little frosting coming out."""
    def build():
        cloth = mat('#fbf7ef', 0.6, bump=0.25, bump_scale=30)
        fill = mat(FROST[color], 0.45, coat=0.3)
        lathe([(0, 0.62), (0.17, 0.62), (0.34, 0.96), (0.62, 1.50), (0.64, 1.72), (0.48, 1.92), (0.16, 2.02), (0, 2.02)], fill)
        lathe([(0.175, 0.62), (0.35, 0.96), (0.40, 1.04)], cloth)
        food.ring(0, 0, 2.02, 0.15, 0.07, mat('#e8455f', 0.35, coat=0.5))
        blob([((0, 0, 2.17), (0.20, 0.20, 0.12)), ((0.16, 0, 2.27), (0.13, 0.11, 0.14)), ((-0.15, 0, 2.29), (0.13, 0.11, 0.15))], fill, voxel=0.02, smooth=3)
        lathe([(0, 0.30), (0.075, 0.30), (0.19, 0.66), (0, 0.66)], mat('#c3cad6', 0.2, metal=1))
        for i in range(8):
            an = i * math.tau / 8
            lathe([(0, 0.20), (0.022, 0.31), (0, 0.33)], mat('#c3cad6', 0.2, metal=1), loc=(math.cos(an) * 0.055, math.sin(an) * 0.055, 0))
        blob([((0, 0, 0.17), (0.09, 0.09, 0.08)), ((0.03, 0, 0.07), (0.05, 0.05, 0.05))], fill, voxel=0.012, smooth=3)
    return build
