"""The rare visitors. Each is original and has a shape, colour and prop of its own."""
import math, random
from mathutils import Vector
from lib import *
import characters as ch

GOLD = lambda e=0.15: mat('#ffd34d', 0.2, metal=0.8, emit=e)


def circle(x, y, z, rx, ry, thick, m, n=28):
    tube([(x + math.cos(a) * rx, y + math.sin(a) * ry, z) for a in [i * 2 * math.pi / n for i in range(n)]], thick, m, cyclic=True)


def face(z, y, ex, r, iris, mouth_z, mouth_y, w=0.16, lid='#3a2a24'):
    """Eyes and a mouth for someone who is not a person."""
    lm = mat(lid, 0.6)
    for s in (-1, 1):
        ch.eye(s * ex, y, z, r, iris, lm, closed=ch.MOOD == 'happy')
        ball((s * (ex + 0.20), y + 0.02, z - 0.30), (0.12, 0.04, 0.07), mat('#ff8a9a', 0.6, alpha=0.65), rot=(0, 0, s * 25))
    if ch.MOOD in ('angry', 'impatient'):
        for s in (-1, 1):
            tube([(s * (ex - 0.17), y - 0.18, z + r + (0.02 if ch.MOOD == 'angry' else 0.10)),
                  (s * (ex + 0.17), y - 0.16, z + r + (0.20 if ch.MOOD == 'angry' else 0.10))], 0.045 if ch.MOOD == 'angry' else 0.032, lm)
        if ch.MOOD == 'angry':
            ball((0, mouth_y, mouth_z), (w * 0.9, 0.06, w * 0.55), mat('#8a2f3c', 0.5))
            box((0, mouth_y - 0.05, mouth_z + w * 0.2), (w * 1.1, 0.03, w * 0.28), mat('#ffffff', 0.3), 0.012)
        else:
            tube([(-w * 0.8, mouth_y - 0.01, mouth_z), (w * 0.8, mouth_y - 0.01, mouth_z)], 0.024, lm)
    elif ch.MOOD == 'happy':
        ball((0, mouth_y, mouth_z), (w, 0.06, w * 0.72), mat('#8a2f3c', 0.5))
        ball((0, mouth_y - 0.04, mouth_z - w * 0.32), (w * 0.6, 0.04, w * 0.3), mat('#ff8a94', 0.45))
    elif ch.MOOD == 'sad':
        tube([(-w, mouth_y, mouth_z - 0.05), (0, mouth_y - 0.03, mouth_z + 0.05), (w, mouth_y, mouth_z - 0.05)], 0.022, lm)
        ch.tear(ex + 0.06, y - 0.12, z - 0.42)
    else:
        tube([(-w, mouth_y, mouth_z + 0.05), (0, mouth_y - 0.03, mouth_z - 0.05), (w, mouth_y, mouth_z + 0.05)], 0.022, lm)


def body(col, m=None):
    m = m or mat(col, 0.7, sheen=0.4)
    lathe([(0, 0), (0.74, 0), (0.74, 0.7), (0.58, 1.35), (0.32, 1.78), (0, 1.85)], m, scale=(1, 0.7, 1))
    return m


def limbs(m, hand):
    for s in (-1, 1):
        tube([(s * 0.55, 0, 1.30), (s * 0.82, -0.20, 0.82), (s * 0.45, -0.60, 0.64)], [0.20, 0.17, 0.15], m)
        ball((s * 0.36, -0.66, 0.64), (0.16, 0.13, 0.12), hand)


def cap_hair(col, extra=()):
    blob([((0, 0.12, 2.90), (0.85, 0.75, 0.60)), ((0, 0.28, 2.55), (0.79, 0.54, 0.52))] + list(extra), mat(col, 0.45, bump=0.3, bump_scale=30), voxel=0.028, smooth=4)


# ---------- people ----------
def mixup():
    """Professor Mixup: wild white hair, huge goggles, a bubbling flask."""
    sk, sm, am = ch.person(hair='#f2f0ea', style='none', shirt='#fbfbf7', iris='#3f86d6', mouth='open', brow='#e8e6e2')
    rnd = random.Random(5)
    hm = mat('#f4f2ec', 0.6, bump=0.5, bump_scale=40)
    cap_hair('#f4f2ec')
    for i in range(26):
        a = math.pi * (i % 13) / 12
        y = 0.05 if i < 13 else 0.40
        x, z = -math.cos(a) * 0.80, 2.80 + math.sin(a) * 0.62
        tube([(x, y, z), (x * 1.25, y - 0.08, z + 0.20 * math.sin(a) + 0.05), (x * rnd.uniform(1.45, 1.75), y, z + rnd.uniform(0.15, 0.62) * math.sin(a) + 0.05)],
             [0.17, 0.12, 0.02], hm)
    gm = mat('#7b5cc0', 0.25, coat=0.8)
    for s in (-1, 1):
        tube([(s * 0.29 + math.cos(a) * 0.17, -0.62 - math.sin(a) * 0.06, 3.20 + math.sin(a) * 0.15) for a in [i * math.pi / 8 for i in range(16)]], 0.055, gm, cyclic=True)
        ball((s * 0.29, -0.62, 3.20), (0.15, 0.05, 0.13), mat('#7ff0ff', 0.05, coat=1, emit=0.5))
        tube([(s * 0.02, -0.52, 1.60), (s * 0.26, -0.50, 1.68), (s * 0.14, -0.62, 1.02)], [0.03, 0.07, 0.03], mat('#e6e4dc', 0.7))
    ball((0, -0.585, 1.52), (0.16, 0.07, 0.09), mat('#e8455c', 0.5))
    ch.arms(sk, sm)
    glass = mat('#e8f8ff', 0.03, coat=1, alpha=0.25)
    lathe([(0, 0), (0.30, 0), (0.34, 0.12), (0.11, 0.52), (0.11, 0.78), (0.15, 0.80)], glass, loc=(0.42, -0.98, 0.62))
    lathe([(0, 0.02), (0.29, 0.02), (0.31, 0.12), (0.20, 0.33), (0, 0.33)], mat('#a040ff', 0.1, emit=0.8), loc=(0.42, -0.98, 0.62))
    for x, z, r in ((0.42, 1.52, 0.08), (0.52, 1.72, 0.06), (0.36, 1.86, 0.045)):
        ball((x, -0.98, z), r, mat('#c98aff', 0.1, coat=1, emit=0.7))


def pirate():
    """Captain Crumbs: big hat, red coat, a cookie for a badge."""
    sk, sm, am = ch.person(hair='#7a3b1e', style='none', shirt='#b8302f', iris='#3f7d4c', mouth='open', moustache=True, brow='#6a3218')
    cap_hair('#7a3b1e')
    ch.beard('#7a3b1e')
    dark, gold = mat('#26222e', 0.7, sheen=0.4), GOLD()
    blob([((0, -0.02, 3.20), (0.98, 0.80, 0.20)), ((0, 0.05, 3.44), (0.66, 0.55, 0.32)), ((-0.62, -0.30, 3.44), (0.40, 0.20, 0.28)),
          ((0.62, -0.30, 3.44), (0.40, 0.20, 0.28)), ((0, -0.52, 3.55), (0.42, 0.16, 0.34))], dark, voxel=0.03, smooth=6)
    tube([(-1.0, -0.36, 3.46), (-0.5, -0.62, 3.62), (0, -0.66, 3.92), (0.5, -0.62, 3.62), (1.0, -0.36, 3.46)], 0.05, gold)
    ball((0, -0.71, 3.52), (0.19, 0.05, 0.19), mat('#d99a4a', 0.6))                  # a cookie, not a skull
    for x, z in ((-0.07, 3.58), (0.08, 3.55), (0.0, 3.44)):
        ball((x, -0.76, z), 0.035, mat('#4a2716', 0.4))
    ball((0.86, -0.07, 2.24), 0.075, gold)
    for z in (1.35, 1.02, 0.70):
        for s in (-1, 1):
            ball((s * 0.20, -0.56, z), 0.055, gold)
    tube([(-0.62, -0.40, 0.42), (0, -0.60, 0.40), (0.62, -0.40, 0.42)], 0.09, mat('#4a2a1a', 0.5))
    ch.arms(sk, sm)


def popstar():
    """Lola Loud: pink hair, star glasses, microphone."""
    sk, sm, am = ch.person(skin='#f1bd98', hair='#ff5fb0', style='none', shirt='#7a3ff2', iris='#7a3ff2', mouth='open', lip='#ff3f7f', brow='#c23a86')
    cap_hair('#ff5fb0', [((s * 0.84, 0.0, z), (0.24, 0.36, 0.34)) for s in (-1, 1) for z in (2.62, 2.25, 1.90)] +
             [((-0.30, -0.42, 3.32), (0.46, 0.28, 0.26)), ((0.26, -0.44, 3.42), (0.40, 0.24, 0.24))])
    m = mat('#ffe13a', 0.2, coat=0.9, emit=0.3)
    for s in (-1, 1):
        ch.pale_star(s * 0.30, -0.64, 3.34, 0.24, m)
        ch.pale_star(s * 0.34, -0.60, 1.18, 0.12, m)
    for i in range(9):
        a = math.pi * i / 8
        ball((-math.cos(a) * 0.44, -0.36 - math.sin(a) * 0.20, 1.66 - math.sin(a) * 0.14), 0.065, mat(('#36e0ff', '#ffe13a', '#ff5fb0')[i % 3], 0.2, coat=1, emit=0.4))
    tube([(-0.66, 0, 1.40), (-0.98, -0.12, 0.85), (-0.55, -0.62, 0.62)], [0.19, 0.16, 0.13], sm)
    ball((-0.43, -0.70, 0.62), (0.14, 0.12, 0.11), sk)
    tube([(0.66, 0, 1.40), (1.05, -0.45, 1.10), (0.62, -0.92, 1.62)], [0.19, 0.16, 0.13], sm)
    ball((0.55, -0.98, 1.74), (0.14, 0.12, 0.13), sk)
    tube([(0.60, -1.02, 1.58), (0.40, -1.06, 1.98)], 0.055, mat('#2a2a34', 0.3, metal=0.6))
    ball((0.37, -1.06, 2.05), 0.13, mat('#d8dce6', 0.35, metal=0.9, bump=0.6, bump_scale=60))


def astronaut():
    """Cosmo: a round white suit and a big clear helmet."""
    suit = mat('#f4f6fa', 0.45, coat=0.3)
    sk, sm, am = ch.person(skin='#f1bd98', hair='#4a2c1a', style='none', shirt='#f4f6fa', iris='#4f7d8c', mouth='open', kid=True)
    cap_hair('#4a2c1a', [((-0.16, -0.38, 3.30), (0.50, 0.30, 0.22))])
    circle(0, 0, 1.78, 0.80, 0.66, 0.15, mat('#ff8a2a', 0.3, coat=0.7))
    ball((0, 0, 2.62), (1.18, 1.08, 1.16), mat('#bfeaff', 0.02, coat=1, alpha=0.13))
    tube([(-0.72, -0.72, 3.05), (-0.55, -0.80, 3.28), (-0.28, -0.80, 3.46)], [0.02, 0.05, 0.02], mat('#ffffff', 0.2, emit=1.2, alpha=0.9))
    tube([(0.60, 0.1, 3.60), (0.72, 0.1, 4.05)], 0.03, suit)
    ball((0.72, 0.1, 4.10), 0.10, mat('#ff4d5a', 0.2, emit=1.5))
    box((0, -0.60, 1.12), (0.72, 0.14, 0.46), mat('#d6dce6', 0.4, coat=0.4), 0.06)
    for x, c in ((-0.20, '#ff4d5a'), (0, '#ffd23a'), (0.20, '#36c06a')):
        ball((x, -0.69, 1.18), 0.06, mat(c, 0.2, emit=0.8))
    box((0, -0.69, 1.0), (0.46, 0.03, 0.07), mat('#4ab8ff', 0.3, emit=0.8), 0.02)
    ch.arms(mat('#ff8a2a', 0.4, coat=0.5), sm, thick=1.15, hand=1.15)


def queen():
    """Queen Buttercup: a tall crown, a ruff and a purple robe."""
    sk, sm, am = ch.person(hair='#d9a04a', style='bun', shirt='#8a3fc0', iris='#3f7d4c', lip='#d94a5e', brow='#a8762a')
    g = GOLD(0.25)
    lathe([(0.52, 0), (0.58, 0.26), (0.53, 0.26), (0.48, 0)], g, loc=(0, 0.0, 3.34))
    for i in range(9):
        a = i * 2 * math.pi / 9 - math.pi / 2
        x, y = math.cos(a) * 0.56, math.sin(a) * 0.56
        tube([(x, y, 3.56), (x * 1.08, y * 1.08, 3.92)], [0.12, 0.02], g)
        ball((x * 1.08, y * 1.08, 3.96), 0.065, mat(('#ff4f6d', '#3fa9f5', '#4fd06a')[i % 3], 0.1, coat=1, emit=0.4))
    white = mat('#fffaf4', 0.8, sheen=0.5)
    for i in range(20):
        a = i * 2 * math.pi / 20
        ball((math.cos(a) * 0.52, math.sin(a) * 0.46 - 0.04, 1.74), (0.15, 0.15, 0.11), white, seg=16)
    for z in (1.45, 1.10, 0.75, 0.40):
        ball((0, -0.52, z), (0.17, 0.12, 0.19), white, seg=18)
    ch.arms(sk, sm)
    tube([(0.46, -0.86, 0.45), (0.62, -0.92, 1.75)], 0.045, g)
    ball((0.63, -0.92, 1.86), 0.15, mat('#ff4f6d', 0.1, coat=1, emit=0.5))


def magician():
    """Zaza the Great: top hat, spotted bow tie, wand and stars."""
    sk, sm, am = ch.person(skin='#e6a97c', hair='#2a1a12', style='part', shirt='#1f2a56', iris='#5b3620', moustache=True, brow='#2a1a12')
    cloth, band = mat('#1f1b3a', 0.45, sheen=0.5), mat('#ff4d8d', 0.4)
    lathe([(0, 0), (1.06, 0), (1.08, 0.06), (0.66, 0.10), (0.62, 0.55), (0.72, 1.00), (0, 1.02)], cloth, loc=(0, 0.02, 3.22), rot=(-5, 5, 0))
    lathe([(0.67, 0.12), (0.655, 0.32)], band, loc=(0, 0.02, 3.22), rot=(-5, 5, 0))
    for s in (-1, 1):
        ball((s * 0.18, -0.54, 1.60), (0.19, 0.08, 0.13), band, rot=(0, s * -14, 0))
    ball((0, -0.60, 1.60), 0.08, mat('#ffe13a', 0.4))
    ball((0, -0.42, 1.16), (0.26, 0.15, 0.36), mat('#fbfbf7', 0.7))
    tube([(-0.66, 0, 1.40), (-0.98, -0.12, 0.85), (-0.55, -0.62, 0.62)], [0.20, 0.17, 0.14], sm)
    ball((-0.43, -0.70, 0.62), (0.15, 0.13, 0.12), mat('#ffffff', 0.7))
    tube([(0.66, 0, 1.40), (1.12, -0.25, 1.15), (1.12, -0.50, 1.78)], [0.20, 0.17, 0.14], sm)
    ball((1.12, -0.54, 1.90), (0.15, 0.13, 0.14), mat('#ffffff', 0.7))
    tube([(1.05, -0.62, 1.78), (1.34, -0.66, 2.55)], 0.04, mat('#15131f', 0.3))
    for x, z, r in ((1.38, 2.72, 0.20), (1.10, 3.00, 0.10), (1.50, 3.10, 0.12)):
        ch.pale_star(x, -0.66, z, r, mat('#ffe66a', 0.3, emit=1.6))


def hero():
    """Captain Syrup: a cape, a mask and a pancake on the chest."""
    sk, sm, am = ch.person(hair='#2a1a12', style='none', shirt='#1f6fe0', iris='#3f86d6', mouth='open', brow='#2a1a12')
    cap_hair('#2a1a12', [((-0.16, -0.38, 3.34), (0.52, 0.32, 0.26)), ((0.26, -0.44, 3.46), (0.30, 0.20, 0.26))])
    red = mat('#e8303a', 0.6, sheen=0.5)
    blob([((s * 0.30, -0.66, 2.70), (0.32, 0.14, 0.17)) for s in (-1, 1)], red, voxel=0.02, smooth=4)
    for s in (-1, 1):
        ch.eye(s * 0.285, -0.74, 2.68, 0.15, '#3f86d6', mat('#5a1a20', 0.6), closed=ch.MOOD == 'happy')
        blob([((s * (0.72 + k * 0.10), 0.36, 1.50 - k * 0.38), (0.28, 0.10, 0.32)) for k in range(4)], red, voxel=0.03, smooth=6)
        ball((s * 0.52, -0.34, 1.60), 0.10, GOLD())
    tube([(-0.52, -0.34, 1.62), (0, -0.52, 1.56), (0.52, -0.34, 1.62)], 0.10, red)
    ball((0, -0.545, 1.06), (0.34, 0.05, 0.28), mat('#ffe13a', 0.4))
    ball((0, -0.59, 1.03), (0.22, 0.04, 0.09), mat('#e09a3c', 0.5))
    ball((0, -0.60, 1.12), (0.22, 0.04, 0.09), mat('#eeb055', 0.5))
    ball((0.0, -0.63, 1.19), (0.07, 0.03, 0.045), mat('#fff0a0', 0.4))
    for s in (-1, 1):
        tube([(s * 0.66, 0, 1.40), (s * 1.12, -0.10, 0.95), (s * 0.70, -0.42, 0.55)], [0.23, 0.19, 0.15], sm)
        ball((s * 0.62, -0.48, 0.52), (0.18, 0.15, 0.15), red)


def fairy():
    """Twinkle: green pixie hair, glowing wings, a star wand."""
    for s in (-1, 1):
        for x, z, rx, rz, tilt in ((1.05, 1.95, 0.62, 0.34, -36), (0.95, 1.10, 0.46, 0.27, 24)):
            ball((s * x, 0.50, z), (rx, 0.03, rz), mat('#b8f6ff', 0.1, coat=1, emit=0.55, alpha=0.6), rot=(0, s * tilt, 0))
    sk, sm, am = ch.person(skin='#f9d5bc', hair='#58d68d', style='none', shirt='#ffb3e0', iris='#2fa36b', mouth='open', kid=True, brow='#2f9a5c')
    cap_hair('#58d68d', [((x, -0.46 + abs(x) * 0.14, 3.24 - abs(x) * 0.14), (0.24, 0.20, 0.19)) for x in (-0.46, -0.23, 0, 0.23, 0.46)] + [((0.1, -0.1, 3.56), (0.20, 0.20, 0.26))])
    for i in range(7):
        a = math.pi * (0.12 + 0.76 * i / 6)
        ball((-math.cos(a) * 0.80, -0.42 - math.sin(a) * 0.10, 2.92 + math.sin(a) * 0.52), 0.10, mat(('#ff7aa8', '#ffe36b', '#fff')[i % 3] if i % 3 < 2 else '#ffffff', 0.4, emit=0.2))
    ch.arms(sk, sm, thick=0.8, hand=0.9)
    tube([(0.44, -0.86, 0.55), (0.92, -0.92, 1.62)], 0.032, mat('#fff3c0', 0.3))
    ch.pale_star(0.98, -0.94, 1.78, 0.27, mat('#ffe13a', 0.3, emit=1.6))


def beekeeper():
    """Queen Bea: bee stripes, antennae, honey pot."""
    for s in (-1, 1):
        ball((s * 0.98, 0.42, 1.60), (0.52, 0.03, 0.32), mat('#e8f8ff', 0.1, coat=1, emit=0.3, alpha=0.6), rot=(0, s * -30, 0))
    sk, sm, am = ch.person(skin='#d29365', hair='#2a1a12', style='curls', shirt='#ffc21f', iris='#5b3620', mouth='open', kid=True, brow='#2a1a12')
    black = mat('#2a2228', 0.7, sheen=0.3)
    for z, r in ((1.32, 0.735), (0.92, 0.805), (0.50, 0.835)):
        circle(0, 0, z, r, r * 0.66, 0.085, black)
    for s in (-1, 1):
        tube([(s * 0.26, -0.20, 3.36), (s * 0.40, -0.30, 3.70), (s * 0.58, -0.34, 3.86)], 0.035, black)
        ball((s * 0.60, -0.34, 3.90), 0.12, mat('#ffc21f', 0.3, coat=0.6))
    ch.arms(sk, sm, thick=0.85, hand=0.9)
    lathe([(0, 0), (0.28, 0), (0.38, 0.22), (0.34, 0.48), (0.26, 0.56), (0, 0.56)], mat('#c9702f', 0.3, coat=0.7), loc=(0, -0.96, 0.42))
    lathe([(0.29, 0.50), (0.31, 0.60), (0.20, 0.66), (0, 0.68)], mat('#ffb81f', 0.1, coat=1, emit=0.25), loc=(0, -0.96, 0.42))


def clockman():
    """Tock: a clock for a hat, brass goggles, a long coat."""
    sk, sm, am = ch.person(hair='#e8e6e2', style='part', shirt='#2f6f6a', iris='#4a3222', moustache=True, brow='#e8e6e2', glasses=True, frame_col='#c9973a')
    brass = mat('#d9a53a', 0.25, metal=0.9)
    lathe([(0, 0), (0.62, 0), (0.62, 0.22), (0, 0.22)], brass, loc=(0, 0.10, 3.92), rot=(90, 0, 0))
    ball((0, -0.13, 3.92), (0.53, 0.03, 0.53), mat('#fffaf0', 0.4))
    ink = mat('#2a1c18', 0.5)
    for i in range(12):
        a = i * math.pi / 6
        ball((math.cos(a) * 0.42, -0.17, 3.92 + math.sin(a) * 0.42), 0.032, ink, seg=10)
    tube([(0, -0.18, 3.92), (0, -0.18, 4.24)], 0.03, ink)
    tube([(0, -0.18, 3.92), (0.22, -0.18, 3.82)], 0.036, mat('#e8303a', 0.4))
    for s in (-1, 1):
        tube([(s * 0.04, -0.52, 1.56), (s * 0.28, -0.48, 1.66), (s * 0.12, -0.62, 0.95)], [0.03, 0.08, 0.03], mat('#1f4f4c', 0.7))
    circle(0.24, -0.62, 0.95, 0.12, 0.05, 0.02, brass)
    tube([(-0.30, -0.56, 1.10), (0, -0.66, 0.92), (0.24, -0.62, 1.05)], 0.022, brass)
    ch.arms(sk, sm)


def painter():
    """Dab: a beret, a paint-splashed smock, a palette."""
    sk, sm, am = ch.person(skin='#f9d5bc', hair='#c2442a', style='none', shirt='#f6f2ea', iris='#3f7d4c', mouth='open', brow='#9c3420')
    cap_hair('#c2442a', [((s * 0.78, -0.02, z), (0.20, 0.42, 0.34)) for s in (-1, 1) for z in (2.60, 2.30)])
    blob([((0.10, 0.04, 3.42), (0.86, 0.74, 0.22)), ((0.42, 0.04, 3.44), (0.56, 0.50, 0.22))], mat('#3f5fd6', 0.8, sheen=0.5), voxel=0.03, smooth=6)
    tube([(0.14, 0.04, 3.62), (0.18, 0.04, 3.80)], 0.05, mat('#3f5fd6', 0.8))
    cols = ('#ff4d5a', '#ffb703', '#36c06a', '#36a5f0', '#a45cf0', '#ff7ac0')
    rnd = random.Random(4)
    for i in range(12):
        x, z = rnd.uniform(-0.45, 0.45), rnd.uniform(0.55, 1.45)
        ball((x, -0.66 * math.sqrt(1 - (x / 0.85) ** 2) * 0.86, z), (rnd.uniform(0.05, 0.10), 0.03, rnd.uniform(0.05, 0.10)), mat(cols[i % 6], 0.3, coat=0.6), seg=16)
    ch.arms(sk, sm)
    ball((-0.62, -0.98, 0.90), (0.46, 0.05, 0.34), mat('#c98f52', 0.5), rot=(0, 14, 0))
    for i, c in enumerate(cols):
        a = math.pi * (0.1 + i * 0.30)
        ball((-0.62 + math.cos(a) * 0.29, -1.04, 0.92 + math.sin(a) * 0.20), (0.075, 0.03, 0.065), mat(c, 0.25, coat=0.8), seg=16)
    tube([(0.45, -0.88, 0.55), (0.72, -0.94, 1.45)], 0.035, mat('#a5662f', 0.5))
    ball((0.76, -0.95, 1.56), (0.07, 0.06, 0.15), mat('#ff4d5a', 0.3, coat=0.5), rot=(0, 16, 0))


def mermaid():
    """Marina: sea-blue hair, shells and pearls."""
    sk, sm, am = ch.person(skin='#e6a97c', hair='#25b7c8', style='none', shirt='#1f9a8a', iris='#1f8f9a', mouth='open', lip='#e0606a', brow='#16808c')
    cap_hair('#25b7c8', [((s * 0.86, 0.02, z), (0.25, 0.36, 0.32)) for s in (-1, 1) for z in (2.60, 2.24, 1.88, 1.52)] +
             [((-0.30, -0.42, 3.28), (0.44, 0.28, 0.22)), ((0.28, -0.42, 3.32), (0.42, 0.26, 0.20))])
    scale = mat('#38d0b8', 0.2, coat=0.9, metal=0.3)
    for row in range(5):
        for k in range(7 - row % 2):
            x = (k - (3 if row % 2 == 0 else 2.5)) * 0.21
            ball((x, -0.66 * math.sqrt(max(1 - (x / 0.88) ** 2, 0.05)) * 0.87, 0.42 + row * 0.20), (0.115, 0.045, 0.12), scale, seg=16)
    ch.pale_star(-0.52, -0.62, 3.26, 0.23, mat('#ff8a5c', 0.5))
    for i in range(11):
        a = math.pi * i / 10
        ball((-math.cos(a) * 0.42, -0.34 - math.sin(a) * 0.21, 1.70 - math.sin(a) * 0.15), 0.06, mat('#fff6f0', 0.12, coat=1), seg=16)
    ch.arms(sk, sm, thick=0.85)
    for x, z, r in ((-1.18, 2.9, 0.15), (1.22, 2.4, 0.18), (1.12, 3.2, 0.10), (-1.22, 1.6, 0.11)):
        ball((x, -0.4, z), r, mat('#bff4ff', 0.02, coat=1, emit=0.3, alpha=0.4))


# ---------- not people ----------
def robot():
    """Beep: a tin box of a robot with a light on top."""
    steel, teal, dark = mat('#cfd8e2', 0.25, metal=0.6, coat=0.5), mat('#22b5c4', 0.25, coat=0.8), mat('#26303c', 0.25, coat=0.8)
    box((0, 0, 0.82), (1.45, 0.95, 1.6), teal, 0.18)
    box((0, 0, 2.42), (1.62, 1.15, 1.28), steel, 0.24)
    box((0, -0.57, 2.46), (1.30, 0.10, 0.88), dark, 0.10)
    glow = mat({'angry': '#ff5a4a', 'impatient': '#ffc23a'}.get(ch.MOOD, '#6bfff0'), 0.2, emit=1.8)
    if ch.MOOD == 'angry':
        for s in (-1, 1):
            tube([(s * 0.12, -0.66, 2.74), (s * 0.48, -0.66, 2.86)], 0.04, glow)
    for s in (-1, 1):
        if ch.MOOD == 'happy':
            tube([(s * 0.30 - 0.15, -0.65, 2.52), (s * 0.30, -0.65, 2.70), (s * 0.30 + 0.15, -0.65, 2.52)], 0.05, glow)
        else:
            ball((s * 0.30, -0.63, 2.58), (0.15, 0.05, {'sad': 0.09, 'impatient': 0.07}.get(ch.MOOD, 0.19)), glow)
        lathe([(0, 0), (0.22, 0), (0.22, 0.14), (0, 0.14)], teal, loc=(s * 0.80, 0, 2.42), rot=(0, s * 90, 0))
        tube([(s * 0.74, 0, 1.25), (s * 1.06, -0.18, 0.90), (s * 0.66, -0.62, 0.70)], 0.11, steel)
        ball((s * 0.58, -0.68, 0.70), 0.17, mat('#ff8a2a', 0.3, coat=0.7))
    up = {'sad': -0.07, 'angry': -0.07, 'impatient': 0.0}.get(ch.MOOD, 0.07)
    tube([(-0.24, -0.65, 2.24 + up), (0, -0.66, 2.24 - up), (0.24, -0.65, 2.24 + up)], 0.045, glow)
    tube([(0, 0, 1.55), (0, 0, 1.90)], 0.26, dark)
    tube([(0, 0, 3.02), (0, 0, 3.42)], 0.045, steel)
    ball((0, 0, 3.52), 0.17, mat('#ff4d5a', 0.2, emit=1.4))
    box((0, -0.50, 0.95), (0.86, 0.06, 0.62), steel, 0.06)
    for i, c in enumerate(('#ff4d5a', '#ffd23a', '#4cd964')):
        ball((-0.24 + i * 0.24, -0.55, 1.08), 0.08, mat(c, 0.2, emit=0.9))
    box((0, -0.55, 0.80), (0.60, 0.03, 0.10), glow, 0.02)


def turtle():
    """Tango: sleepy eyes and a big patterned shell behind."""
    skin, shell = mat('#8fce6a', 0.6, sheen=0.3), mat('#3f9a5a', 0.4, coat=0.4)
    ball((0, 0.42, 1.25), (1.12, 0.58, 1.18), shell)
    circ = mat('#e8d28a', 0.5, coat=0.3)
    tube([(math.cos(a) * 1.10, 0.36, 1.25 + math.sin(a) * 1.16) for a in [i * math.pi / 18 for i in range(36)]], 0.10, circ, cyclic=True)
    body(None, mat('#f2e2a8', 0.6))
    blob([((0, -0.05, 2.40), (0.76, 0.66, 0.62)), ((0, -0.36, 2.18), (0.52, 0.40, 0.34))], skin, voxel=0.028, smooth=10)
    face(2.52, -0.62, 0.30, 0.18, '#5a7a2a', 2.10, -0.76, 0.19)
    if ch.MOOD != 'happy':
        for s in (-1, 1):
            ball((s * 0.30, -0.65, 2.63), (0.20, 0.13, 0.10), skin)
    circle(0, -0.02, 1.80, 0.44, 0.38, 0.12, mat('#e8455c', 0.8, sheen=0.4))
    ball((0, -0.44, 1.70), 0.13, mat('#ffd34d', 0.2, metal=1))
    limbs(skin, skin)


def dragon():
    """Ember: a baby dragon, all belly and tiny wings."""
    red, pale, horn = mat('#e8553a', 0.5, sheen=0.3), mat('#ffd98a', 0.6), mat('#fff0cc', 0.4, coat=0.4)
    for s in (-1, 1):
        w = mat('#ff9a4a', 0.5, emit=0.1)
        pts = [(s * 0.45, 0.45, 1.25), (s * 1.02, 0.50, 2.05), (s * 1.48, 0.52, 1.86), (s * 1.24, 0.52, 1.52), (s * 1.38, 0.52, 1.18), (s * 0.96, 0.50, 1.10)]
        mesh_obj('wing', pts, [tuple(range(6))], w, False)
        tube([pts[0], pts[1], pts[2]], [0.07, 0.06, 0.03], red)
        lathe([(0.15, 0), (0.10, 0.28), (0, 0.50)], horn, loc=(s * 0.40, 0.10, 2.86), rot=(12, s * 20, 0))
        ball((s * 0.16, -0.94, 2.22), 0.045, mat('#7a2a1c', 0.5))
    body(None, red)
    blob([((0, -0.38, 0.95), (0.46, 0.24, 0.70))], pale, voxel=0.03)
    blob([((0, -0.05, 2.42), (0.76, 0.66, 0.62)), ((0, -0.52, 2.16), (0.46, 0.44, 0.30))], red, voxel=0.028, smooth=10)
    for i in range(4):
        lathe([(0.13, 0), (0.07, 0.16), (0, 0.28)], mat('#ffb02a', 0.4), loc=(0, -0.28 + i * 0.22, 2.98 - i * 0.05), rot=(-16 + i * 14, 0, 0), scale=(0.7, 1, 1))
    face(2.58, -0.62, 0.32, 0.18, '#d98a1a', 1.98, -0.92, 0.17)
    limbs(red, pale)
    flame = mat('#ffb02a', 0.3, emit=2.2)
    for x, z, r in ((0.52, 1.62, 0.12), (0.72, 1.86, 0.09), (0.62, 2.02, 0.05)):
        ball((x + 0.42, -0.85, z), (r, r * 0.8, r * 1.4), flame)


def ghost():
    """Boo: a shy little sheet of a ghost with a bow tie."""
    m = mat('#f4f0ff', 0.4, sheen=0.5, emit=0.30, alpha=0.93)
    verts = [(0, 3.35), (0.50, 3.22), (0.82, 2.80), (0.92, 2.20), (0.94, 1.40), (1.02, 0.60), (1.10, 0.18)]
    lathe([(r, z) for r, z in verts], m, scale=(1, 0.76, 1))
    for i in range(14):
        a = i * 2 * math.pi / 14
        ball((math.cos(a) * 1.02, math.sin(a) * 0.78, 0.18), (0.24, 0.20, 0.22 if i % 2 else 0.12), m, seg=18)
    face(2.52, -0.62, 0.29, 0.18, '#6a55c0', 2.08, -0.74, 0.13)
    for s in (-1, 1):
        ball((s * 0.96, -0.32, 1.42), (0.26, 0.20, 0.17), m, rot=(0, s * -30, 0))
        ball((s * 0.18, -0.74, 1.62), (0.19, 0.08, 0.13), mat('#ff8a2a', 0.5), rot=(0, s * -14, 0))
    ball((0, -0.80, 1.62), 0.075, mat('#ffe13a', 0.4))


def dino():
    """Rumble: a big round dinosaur with a napkin."""
    green, pale, back = mat('#5fbf5a', 0.55, sheen=0.3), mat('#e4f0b0', 0.6), mat('#ff9a3a', 0.5)
    lathe([(0, 0), (0.92, 0), (0.95, 0.65), (0.72, 1.35), (0.42, 1.85), (0, 1.9)], green, scale=(1, 0.72, 1))
    blob([((0, -0.05, 2.52), (0.80, 0.68, 0.62)), ((0, -0.50, 2.22), (0.66, 0.46, 0.34))], green, voxel=0.028, smooth=10)
    for i in range(6):
        lathe([(0.17, 0), (0.09, 0.22), (0, 0.36)], back, loc=(0, 0.05 + i * 0.10, 3.10 - i * 0.24), rot=(-10 - i * 14, 0, 0), scale=(0.55, 1, 1))
    face(2.72, -0.60, 0.33, 0.17, '#7a5a1a', 2.10, -0.92, 0.26)
    for s in (-1, 1):
        ball((s * 0.15, -0.93, 2.36), 0.04, mat('#2f6a34', 0.5))
        for k in (0, 1):
            lathe([(0.055, 0), (0, -0.12)], mat('#ffffff', 0.3), loc=(s * (0.12 + k * 0.17), -0.90 + k * 0.05, 2.08 + k * 0.03))
        tube([(s * 0.60, -0.25, 1.30), (s * 0.70, -0.58, 1.05), (s * 0.52, -0.72, 0.98)], [0.15, 0.12, 0.10], green)
    ball((0, -0.52, 1.52), (0.46, 0.18, 0.18), mat('#fffaf4', 0.8))
    mesh_obj('napkin', [(-0.44, -0.66, 1.50), (0.44, -0.66, 1.50), (0, -0.80, 0.72)], [(0, 1, 2)], mat('#fffaf4', 0.8), False)
    for x, z in ((-0.14, 1.36), (0.14, 1.36), (0, 1.12)):
        ball((x, -0.73, z), 0.05, mat('#e8455c', 0.5), seg=14)
    ball((0, -0.42, 0.45), (0.50, 0.28, 0.40), pale)


def alien():
    """Zib: three eyes, two antennae, silver collar."""
    skin = mat('#9a7cf0', 0.45, sheen=0.4, emit=0.05)
    suit = mat('#36e0b0', 0.35, coat=0.6)
    body(None, suit)
    blob([((0, -0.02, 2.62), (0.98, 0.72, 0.68)), ((0, -0.24, 2.18), (0.50, 0.42, 0.34))], skin, voxel=0.028, smooth=10)
    lid = mat('#4a2f90', 0.6)
    for x, z, r in ((-0.46, 2.66, 0.17), (0, 2.88, 0.21), (0.46, 2.66, 0.17)):
        ch.eye(x, -0.64 if x else -0.68, z, r, '#1fae8a', lid, closed=ch.MOOD == 'happy')
    up = {'sad': -0.05, 'angry': -0.05, 'impatient': 0.0}.get(ch.MOOD, 0.05)
    if ch.MOOD in ('angry', 'impatient'):
        for s in (-1, 1):
            tube([(s * 0.30, -0.80, 2.92), (s * 0.66, -0.76, 3.02 if ch.MOOD == 'angry' else 2.92)], 0.045, lid)
    if ch.MOOD == 'happy':
        ball((0, -0.66, 2.20), (0.18, 0.06, 0.12), mat('#5a2f8a', 0.5))
    else:
        tube([(-0.16, -0.66, 2.20 + up), (0, -0.70, 2.20 - up), (0.16, -0.66, 2.20 + up)], 0.024, lid)
    for s in (-1, 1):
        tube([(s * 0.40, -0.05, 3.16), (s * 0.58, -0.10, 3.55), (s * 0.84, -0.14, 3.74)], [0.07, 0.05, 0.04], skin)
        ball((s * 0.88, -0.14, 3.78), 0.14, mat('#ff6ad0', 0.2, emit=1.2))
        ball((s * 0.62, -0.52, 2.36), (0.10, 0.04, 0.06), mat('#ff8ad8', 0.5))
    circle(0, -0.02, 1.76, 0.50, 0.42, 0.10, mat('#e4eaf2', 0.2, metal=0.9))
    ch.pale_star(0, -0.56, 1.12, 0.24, mat('#ffe13a', 0.3, emit=0.5))
    limbs(suit, skin)


def snowman():
    """Flurry: carrot nose, scarf, woolly hat with a snowflake."""
    snow = mat('#f8fbff', 0.6, sheen=0.6, emit=0.10, bump=0.3, bump_scale=22)
    ball((0, 0, 0.72), (0.98, 0.80, 0.92), snow)
    ball((0, 0, 2.30), (0.84, 0.76, 0.80), snow)
    coal = mat('#2a2a34', 0.5)
    for z in (1.18, 0.82, 0.46):
        ball((0, -0.80 + abs(z - 0.72) * 0.16, z), 0.08, coal)
    for s in (-1, 1):
        ch.eye(s * 0.29, -0.66, 2.48, 0.16, '#3f86d6', mat('#7a8aa8', 0.6), closed=ch.MOOD == 'happy')
        ball((s * 0.50, -0.60, 2.16), (0.13, 0.05, 0.08), mat('#ffb0c0', 0.6))
        tube([(s * 0.80, 0, 1.25), (s * 1.20, -0.15, 1.48), (s * 1.42, -0.18, 1.86)], [0.06, 0.05, 0.03], mat('#7a4a28', 0.7))
        tube([(s * 1.24, -0.15, 1.54), (s * 1.48, -0.18, 1.58)], [0.04, 0.02], mat('#7a4a28', 0.7))
    lathe([(0.12, 0), (0.07, 0.26), (0, 0.50)], mat('#ff8a2a', 0.6), loc=(0, -0.72, 2.28), rot=(94, 0, 0))
    up = {'sad': -0.06, 'angry': -0.06, 'impatient': 0.0}.get(ch.MOOD, 0.06)
    if ch.MOOD in ('angry', 'impatient'):
        for s in (-1, 1):
            tube([(s * 0.12, -0.80, 2.66), (s * 0.46, -0.74, 2.80 if ch.MOOD == 'angry' else 2.68)], 0.042, coal)
    for i in range(5):
        x = (i - 2) * 0.11
        ball((x, -0.72 + abs(x) * 0.12, 2.02 - up + (x / 0.22) ** 2 * up * 1.4), 0.04, coal, seg=12)
    wool = mat('#e8455c', 0.85, sheen=0.5, bump=0.6, bump_scale=40)
    circle(0, -0.02, 1.58, 0.62, 0.54, 0.15, wool)
    tube([(0.26, -0.58, 1.55), (0.36, -0.82, 1.22), (0.34, -0.86, 0.88)], [0.14, 0.13, 0.12], wool)
    blue = mat('#3f86d6', 0.85, sheen=0.5, bump=0.6, bump_scale=40)
    lathe([(0.76, 0), (0.70, 0.30), (0.44, 0.58), (0, 0.68)], blue, loc=(0, 0.04, 2.76))
    circle(0, 0.04, 2.78, 0.76, 0.68, 0.11, mat('#fffaf4', 0.9))
    ball((0, 0.04, 3.50), 0.18, mat('#fffaf4', 0.9, sheen=0.5))


VISITORS = {f.__name__: f for f in (mixup, robot, turtle, pirate, dragon, popstar, astronaut, ghost, queen, magician, dino, alien,
                                    snowman, hero, fairy, beekeeper, clockman, painter, mermaid)}
