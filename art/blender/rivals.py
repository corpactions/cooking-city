"""The five friendly rivals, one for each thing the player has to master. Each has a costume, a cape and something in hand."""
import math, random
from lib import *
import characters as ch
import food, sweets

GOLD = lambda: mat('#f4bb35', 0.22, metal=1)


def cape(col, edge):
    m = mat(col, 0.7, sheen=0.6)
    lathe([(0, 0.02), (1.42, 0.02), (1.22, 0.55), (0.90, 1.25), (0.55, 1.68), (0, 1.70)], m, loc=(0, 0.42, 0), scale=(1, 0.34, 1))
    for s in (-1, 1):                                   # a tall collar and two clasps
        tube([(s * 0.30, -0.30, 1.62), (s * 0.86, 0.02, 2.00), (s * 1.10, 0.18, 2.34)], [0.14, 0.16, 0.03], mat(edge, 0.4, coat=0.5))
        ball((s * 0.36, -0.56, 1.50), 0.13, GOLD())
    tube([(-0.36, -0.60, 1.47), (0, -0.66, 1.34), (0.36, -0.60, 1.47)], 0.035, GOLD())


def star(x, y, z, r, m, points=5):
    pts = []
    for i in range(points * 2):
        a, rr = math.pi / 2 + i * math.pi / points, r if i % 2 == 0 else r * 0.45
        pts.append((x + math.cos(a) * rr, y, z + math.sin(a) * rr))
    tube(pts, r * 0.16, m, cyclic=True)
    ball((x, y, z), (r * 0.45, 0.04, r * 0.45), m)


def waffle_tile(x, y, z, w, m, line):
    box((x, y, z), (w, 0.18, w), m, 0.09)
    for i in (-1, 0, 1):
        box((x + i * w * 0.27, y - 0.11, z), (w * 0.07, 0.05, w * 0.86), line, 0.02)
        box((x, y - 0.11, z + i * w * 0.27), (w * 0.86, 0.05, w * 0.07), line, 0.02)


def waffle():
    """Sir Waffle: a knight with a waffle shield and a syrup-red plume."""
    sk, sm, am = ch.person(skin='#f1bd98', hair='#c8662a', style='none', shirt='#b9c2cf', accent='#f4bb35', iris='#3f7a5a', width=1.08)
    ch.arms(sk, sm)
    cape('#d93a3a', '#f4bb35')
    steel = mat('#cfd8e4', 0.2, metal=1)
    lathe([(0.86, 2.98), (0.88, 3.06), (0.80, 3.40), (0.50, 3.68), (0, 3.76)], steel, loc=(0, 0.02, 0), scale=(1, 0.90, 1))
    food.ring(0, 0.02, 3.03, 0.87, 0.07, GOLD())
    box((0, -0.80, 3.14), (0.14, 0.10, 0.44), GOLD(), 0.05)
    red = mat('#e8413a', 0.6, sheen=0.5)
    for i in range(7):
        a = i / 6
        ball((0.02 + a * 0.85, 0.05, 3.90 + math.sin(a * 2.6) * 0.42), 0.25 - a * 0.13, red)
    for s in (-1, 1):
        ball((s * 0.92, -0.04, 1.42), (0.34, 0.34, 0.28), steel)
        ball((s * 0.92, -0.36, 1.44), 0.07, GOLD())
    waffle_tile(-0.78, -0.95, 0.90, 1.02, mat('#e39a2f', 0.45, coat=0.3), mat('#a8661a', 0.5))
    tube([(0.50, -0.82, 0.55), (0.92, -0.92, 2.05)], 0.06, mat('#8a5530', 0.5))      # a great big fork
    for i in (-1, 0, 1):
        tube([(0.92 + i * 0.14, -0.92, 2.05), (0.96 + i * 0.16, -0.92, 2.55)], [0.05, 0.02], steel)
    tube([(0.76, -0.92, 2.06), (1.08, -0.92, 2.06)], 0.055, steel)


def berry():
    """Queen Berry: a crown of strawberries, star glasses and a berry wand."""
    sk, sm, am = ch.person(skin='#f6cbaa', hair='#8a4fb8', style='curls', shirt='#e8558f', accent='#fff0f6', iris='#5a3f98', lip='#c0283c')
    ch.arms(sk, sm)
    cape('#7b3fb0', '#ff9ac4')
    for i in range(130):                                # a great cloud of purple curls
        a, t = i * 2.4, (i + 0.5) / 130
        rr = 0.92 + 0.10 * math.sin(i)
        p = (math.cos(a) * rr, 0.14 + math.sin(a) * 0.55 * rr, 1.95 + t * 1.45)
        if p[1] > -0.10 or abs(p[0]) > 0.82:
            ball(p, 0.17, mat('#8a4fb8', 0.42, coat=0.2))
    lathe([(0.52, 3.30), (0.60, 3.52), (0.54, 3.52), (0.47, 3.32)], GOLD(), loc=(0, -0.04, 0))
    for x, z, s in ((-0.46, 3.55, 0.50), (0.0, 3.66, 0.72), (0.46, 3.55, 0.50)):
        food.strawberry((x, -0.30 if x == 0 else -0.14, z - 0.1), s, 0.0)
    pink = mat('#ff5fa2', 0.25, coat=0.8)
    for s in (-1, 1):
        star(s * 0.30, -0.88, 2.66, 0.31, pink)
        ball((s * 1.00, -0.10, 2.20), 0.12, GOLD())
    tube([(-0.07, -0.88, 2.68), (0.07, -0.88, 2.68)], 0.025, pink)
    tube([(0.50, -0.82, 0.55), (0.98, -0.92, 1.90)], 0.055, GOLD())
    food.strawberry((1.00, -0.92, 1.92), 0.66, -0.35)
    for x, z in ((1.42, 2.30), (0.78, 2.62), (1.30, 2.75)):
        star(x, -0.9, z, 0.14, mat('#fff27a', 0.3, emit=1.2))


def scoop():
    """Captain Scoop: a sea captain with a cone for a hat, an eye patch and a very big beard."""
    sk, sm, am = ch.person(skin='#eeb591', hair='#f4f2ee', style='none', shirt='#2463a8', accent='#ffffff', iris='#2b6f9e', width=1.14)
    ch.arms(sk, sm)
    cape('#1d3f7a', '#f4bb35')
    ch.beard('#f4f2ee')
    navy = mat('#1d2f55', 0.55, sheen=0.4)
    for s in (-1, 1):
        tube([(s * 0.02, -0.86, 2.30), (s * 0.30, -0.88, 2.20), (s * 0.62, -0.72, 2.34), (s * 0.66, -0.68, 2.52)], [0.11, 0.09, 0.05, 0.015], mat('#f4f2ee', 0.6))
    ball((-0.29, -0.82, 2.66), (0.23, 0.06, 0.20), navy)
    tube([(-0.78, -0.30, 2.96), (-0.29, -0.86, 2.74), (0.0, -0.80, 3.10)], 0.022, navy)
    blob([((0, 0.02, 3.34), (0.95, 0.76, 0.30))], navy, voxel=0.03, smooth=5)
    food.ring(0, 0.02, 3.20, 0.86, 0.05, GOLD())
    star(0, -0.80, 3.36, 0.20, GOLD())
    for x, z, col in ((0.0, 3.68, '#ff8fb0'), (0.02, 4.04, '#ffe9a8'), (0.0, 4.36, '#9fe0c0')):
        r = 0.46 - (z - 3.68) * 0.16
        blob([((x, 0, z), (r, r * 0.9, r * 0.68))], mat(col, 0.55, sss=0.05), voxel=0.03, smooth=4)
    ball((0, 0, 4.68), 0.15, mat('#d9243c', 0.2, coat=0.9))
    tube([(0.46, -0.82, 0.60), (0.96, -0.95, 1.55)], 0.08, mat('#c0392b', 0.3, coat=0.6))
    ball((1.04, -0.97, 1.74), 0.26, mat('#dbe2ea', 0.18, metal=1))
    ball((1.04, -0.99, 2.04), 0.25, mat('#ff8fb0', 0.55, sss=0.05))


def muffin():
    """Professor Muffin: a starry wizard with a muffin on the tip of the hat and a whisk for a wand."""
    sk, sm, am = ch.person(skin='#f1bd98', hair='#c9c7cc', style='bun', shirt='#2f9a6a', accent='#fff8e8', iris='#6a4a2a', glasses=True, frame_col='#f4bb35')
    ch.arms(sk, sm)
    cape('#23705a', '#ffd23a')
    cloth = mat('#2f8a68', 0.6, sheen=0.4)
    lathe([(0, 3.14), (1.18, 3.10), (1.18, 3.20), (0.72, 3.28), (0, 3.30)], cloth, loc=(0, 0.04, 0))
    lathe([(0.72, 3.24), (0.44, 3.80), (0.20, 4.20), (0.10, 4.30), (0, 4.32)], cloth, loc=(0, 0.04, 0))
    food.ring(0, 0.04, 3.34, 0.69, 0.07, GOLD())
    for x, z, y, r in ((-0.30, 3.55, -0.50, 0.14), (0.26, 3.82, -0.34, 0.11), (0.30, 3.42, -0.58, 0.09), (-0.12, 4.02, -0.22, 0.08)):
        star(x, y, z, r, mat('#ffe27a', 0.3, emit=0.8))
    sweets.muffin(0.0, 0.04, 4.26, 0.80)
    for x, z in ((-1.30, 1.90), (1.42, 2.75), (-1.20, 3.05)):
        star(x, -0.4, z, 0.17, mat('#fff27a', 0.3, emit=1.2))
    steel = mat('#d9dee6', 0.18, metal=1)
    tube([(0.46, -0.82, 0.55), (0.90, -0.92, 1.45)], 0.07, mat('#8a5530', 0.5))
    top = (1.18, -0.95, 2.20)
    for k in range(4):
        a = k * math.pi / 4
        dx, dy = math.cos(a) * 0.27, math.sin(a) * 0.27
        tube([(0.90, -0.92, 1.45), (1.02 + dx, -0.93 + dy, 1.90), top, (1.02 - dx, -0.93 - dy, 1.90), (0.90, -0.92, 1.45)], 0.022, steel)


def smoothie():
    """DJ Smoothie: rainbow mohawk, headphones, pixel shades and a giant cup."""
    sk, sm, am = ch.person(skin='#f6cbaa', hair='#e8b64c', style='none', shirt='#ff7a3c', accent='#ffe27a', iris='#2f7a44', kid=True)
    ch.arms(sk, sm)
    cape('#e8327a', '#4dd0ff')
    for i, col in enumerate(('#ff4d6d', '#ff9f1c', '#ffd23a', '#4cd964', '#36c5f0', '#b388ff')):
        x = (i - 2.5) * 0.27                           # a fan of spikes, side to side
        tube([(x * 0.75, -0.30, 3.16 - abs(i - 2.5) * 0.06), (x * 1.55, -0.36, 4.02 - abs(i - 2.5) * 0.17)], [0.17, 0.02], mat(col, 0.35, coat=0.5))
    blob([((0, 0.16, 2.90), (0.86, 0.70, 0.52))], mat('#5a3a8a', 0.5), voxel=0.03, smooth=5)
    pink = mat('#e8327a', 0.25, coat=0.8)
    tube([(math.cos(a) * 1.02, 0.0, 2.55 + math.sin(a) * 1.02) for a in [i * math.pi / 14 for i in range(15)]], 0.085, pink)
    for s in (-1, 1):
        ball((s * 1.04, -0.04, 2.50), (0.20, 0.30, 0.34), pink)
        ball((s * 1.18, -0.06, 2.50), (0.07, 0.19, 0.22), mat('#4dd0ff', 0.2, emit=0.6))
    ink = mat('#171420', 0.15, coat=0.8)
    for s in (-1, 1):
        box((s * 0.33, -0.90, 2.72), (0.52, 0.07, 0.17), ink, 0.02)
        box((s * 0.33, -0.90, 2.56), (0.32, 0.07, 0.17), ink, 0.02)
        box((s * 0.46, -0.945, 2.74), (0.09, 0.02, 0.09), mat('#ffffff', 0.2, emit=0.8), 0.0)
    box((0, -0.90, 2.76), (0.22, 0.06, 0.07), ink, 0.01)
    sweets.smoothie_cup(1.0, 0.88, -0.98, 0.55, 0.92)
    for i in range(8):
        a, b = i / 8, (i + 1) / 8
        tube([(0.92 + a * 0.28, -0.98, 1.55 + a * 0.75), (0.92 + b * 0.28, -0.98, 1.55 + b * 0.75)], 0.06, mat('#4dabf7' if i % 2 else '#ffffff', 0.3, coat=0.5))
    for x, z, col in ((-1.35, 2.90, '#4dd0ff'), (1.45, 3.25, '#ffd23a'), (-1.20, 1.90, '#ff5fa2')):
        ball((x, -0.3, z), (0.14, 0.10, 0.11), mat(col, 0.3, emit=0.8))
        tube([(x + 0.12, -0.3, z), (x + 0.12, -0.3, z + 0.45), (x + 0.30, -0.3, z + 0.34)], 0.035, mat(col, 0.3, emit=0.8))


RIVALS = {'rival_' + f.__name__: (f, 6, 440) for f in (waffle, berry, scoop, muffin, smoothie)}
