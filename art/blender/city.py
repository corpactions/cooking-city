"""The pieces of the city the player's taxes build, and the rainy-day jar."""
import math, random
from lib import *

GREEN, LEAF, STONE, GOLD = '#4caf50', '#77c95f', '#cfd8dc', '#ffc933'


def ground(r=1.15):
    lathe([(0, -0.16), (r, -0.16), (r + 0.02, -0.04), (r - 0.05, 0), (0, 0)], mat('#8fce6a', 0.8, bump=0.4, bump_scale=14), seg=96)


def lamp():
    ground(0.8)
    post = mat('#44516b', 0.35, coat=0.5)
    for x in (-0.34, 0.34):
        lathe([(0, 0), (0.16, 0), (0.12, 0.14), (0.055, 0.22), (0.05, 1.9), (0, 1.9)], post, loc=(x, 0, 0))
        ball((x, 0, 2.08), 0.22, mat('#ffe27a', 0.2, coat=1, emit=1.1))
        lathe([(0, 0.20), (0.24, 0.14), (0.05, 0.28), (0, 0.30)], post, loc=(x, 0, 2.08))


def tree(x, y, s):
    lathe([(0, 0), (0.12 * s, 0), (0.08 * s, 0.7 * s), (0, 0.72 * s)], mat('#8a5a2b', 0.7), loc=(x, y, 0))
    rnd = random.Random(int(x * 100) + 7)
    ball((x, y, 1.0 * s), 0.5 * s, mat(GREEN, 0.75, bump=0.7, bump_scale=9))
    for _ in range(7):
        a, h = rnd.uniform(0, 6.3), rnd.uniform(0.75, 1.3)
        ball((x + math.cos(a) * 0.34 * s, y + math.sin(a) * 0.34 * s, h * s), 0.28 * s, mat(LEAF, 0.75, bump=0.7, bump_scale=9))


def park():
    ground()
    tree(-0.45, 0.25, 1.1); tree(0.55, 0.35, 0.8)
    wood = mat('#c97b3c', 0.5, coat=0.3)
    box((0.3, -0.55, 0.28), (0.8, 0.26, 0.08), wood, 0.03)
    box((0.3, -0.42, 0.52), (0.8, 0.07, 0.24), wood, 0.03)
    for x in (-0.02, 0.62):
        box((x, -0.55, 0.13), (0.08, 0.22, 0.26), mat('#44516b', 0.4), 0.02)


def library():
    ground()
    wall, trim = mat('#d9775a', 0.6), mat('#fff3df', 0.4, coat=0.4)
    box((0, 0.1, 0.62), (1.7, 0.8, 1.2), wall, 0.05)
    box((0, 0.1, 1.28), (1.9, 0.95, 0.14), trim, 0.04)
    tube_m = mat('#8a3b2a', 0.55)
    for i in range(9):                                      # a stepped roof
        box((0, 0.1, 1.38 + i * 0.07), (1.8 - i * 0.2, 0.9, 0.09), tube_m, 0.02)
    for x in (-0.66, -0.3, 0.3, 0.66):
        lathe([(0, 0), (0.085, 0), (0.065, 1.12), (0, 1.14)], trim, loc=(x, -0.42, 0.08))
    box((0, -0.32, 0.42), (0.42, 0.08, 0.8), mat('#6b4226', 0.5), 0.03)
    box((0, -0.38, 0.08), (1.8, 0.3, 0.16), trim, 0.03)
    text('BOOKS', (0, -0.40, 1.28), 0.13, mat('#6b4226', 0.4), extrude=0.02, font=r'C:\Windows\Fonts\arialbd.ttf')


def fountain():
    ground()
    stone = mat(STONE, 0.45, coat=0.4)
    water = mat('#4fb6ea', 0.08, coat=1, emit=0.25)
    lathe([(0, 0), (0.95, 0), (1.0, 0.36), (0.86, 0.40), (0.82, 0.18), (0, 0.18)], stone, seg=96)
    lathe([(0, 0.20), (0.83, 0.20), (0.82, 0.30), (0, 0.31)], water, seg=96)
    lathe([(0, 0.2), (0.18, 0.2), (0.12, 1.0), (0.42, 1.12), (0.44, 1.22), (0.36, 1.2), (0, 1.16)], stone, seg=72)
    ball((0, 0, 1.42), 0.13, stone)
    for i in range(8):
        a = i * math.pi / 4
        tube([(0, 0, 1.55), (math.cos(a) * 0.3, math.sin(a) * 0.3, 1.82), (math.cos(a) * 0.55, math.sin(a) * 0.55, 1.45), (math.cos(a) * 0.68, math.sin(a) * 0.68, 0.34)],
             [0.045, 0.04, 0.035, 0.025], water)


def skyline():
    ground()
    lit = mat('#ffe58a', 0.3, emit=0.8)
    for x, y, w, h, c in ((-0.62, 0.05, 0.48, 1.55, '#7986cb'), (0.0, 0.3, 0.56, 2.35, '#5c6bc0'), (0.62, 0.0, 0.46, 1.15, '#4db6ac'), (-0.05, -0.45, 0.42, 0.75, '#ef9a63')):
        box((x, y, h / 2), (w, 0.4, h), mat(c, 0.45, coat=0.4), 0.05)
        for row in range(int(h / 0.3)):
            for col in (-0.11, 0.11):
                box((x + col, y - 0.21, 0.22 + row * 0.29), (0.11, 0.02, 0.13), lit, 0.008)


def jar(level):
    """A glass jar with gold coins heaped to level 0..3."""
    rnd = random.Random(4)
    coin, edge = mat(GOLD, 0.25, metal=0.9), mat('#e0a21c', 0.3, metal=0.9)
    for i in range((0, 45, 95, 150)[level]):
        a, r = rnd.uniform(0, 6.3), math.sqrt(rnd.random()) * 0.66
        z = 0.14 + (i / 150) * 1.35 + rnd.uniform(-0.03, 0.03)
        lathe([(0, -0.03), (0.17, -0.03), (0.18, 0), (0.17, 0.03), (0, 0.035)], coin if i % 3 else edge, loc=(math.cos(a) * r, math.sin(a) * r, z),
              rot=(rnd.uniform(-22, 22), rnd.uniform(-22, 22), 0), seg=28)
    glass = mat('#dff2ff', 0.03, coat=1, alpha=0.13)
    lathe([(0, 0), (0.86, 0), (0.96, 0.14), (0.96, 1.6), (0.82, 1.86), (0.62, 1.98), (0.62, 2.12)], glass, seg=96)
    tube([(math.cos(i * math.pi / 48) * 0.63, math.sin(i * math.pi / 48) * 0.63, 2.12) for i in range(96)], 0.05, mat('#eaf7ff', 0.05, coat=1), cyclic=True)
    lathe([(0.60, 2.08), (0.70, 2.10), (0.70, 2.30), (0.64, 2.36), (0, 2.36)], mat('#b5651d', 0.45, coat=0.5), seg=96)
    box((0, 0, 2.375), (0.5, 0.11, 0.03), mat('#5a2f0c', 0.6), 0.01)


SPRITES = {'city_' + n: (f, 8, 480) for n, f in (('lights', lamp), ('park', park), ('library', library), ('fountain', fountain), ('skyline', skyline))}
SPRITES.update({'jar_%d' % i: ((lambda i=i: jar(i)), 8, 480) for i in range(4)})
