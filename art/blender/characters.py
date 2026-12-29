"""People and Rosy. Everyone is original and built from soft sculpted shapes."""
import math, random
import bpy
from mathutils import Matrix
from mathutils import Vector
from lib import *

MOOD = 'idle'
ITEM = ''   # when set, only this wearable is drawn; the puppy just hides what is behind her
FUR = 'gold'
WHITE = '#fbf7f0'
DARK = '#2a1a14'


def surf(x, z, c, r, push=0.0):
    """Point on the front (-Y) of an ellipsoid head at (x, z)."""
    k = 1 - ((x - c[0]) / r[0]) ** 2 - ((z - c[2]) / r[2]) ** 2
    return (x, c[1] - r[1] * math.sqrt(max(k, 0.02)) - push, z)


def eye(x, y, z, r, iris, lid_mat, lid=0.0, closed=False):
    if closed:
        tube([(x - r * .9, y - r * .45, z - r * .15), (x, y - r * .75, z + r * .42), (x + r * .9, y - r * .45, z - r * .15)],
             [r * .08, r * .15, r * .08], lid_mat)
        return
    ball((x, y, z), (r, r * 0.62, r * 1.08), mat(WHITE, 0.18, coat=1))
    fy = y - r * 0.58
    ix = x * 0.93
    ball((ix, fy, z - r * 0.04), (r * 0.66, r * 0.16, r * 0.70), mat(iris, 0.2, coat=1))
    ball((ix, fy - r * 0.1, z - r * 0.04), (r * 0.40, r * 0.12, r * 0.43), mat('#100a08', 0.1, coat=1))
    ball((ix - r * 0.24, fy - r * 0.24, z + r * 0.24), r * 0.17, mat('#ffffff', 0.3, emit=1.4))
    ball((ix + r * 0.20, fy - r * 0.22, z - r * 0.26), r * 0.075, mat('#ffffff', 0.3, emit=1.0))
    if lid:
        pts = [(x - r * 1.05, fy + r * 0.25, z + r * 0.35), (x, fy - r * 0.2, z + r * (1.05 - lid)),
               (x + r * 1.05, fy + r * 0.25, z + r * 0.35)]
        tube(pts, [r * 0.14, r * 0.2, r * 0.14], lid_mat)


def tear(x, y, z):
    water = mat('#8fd3ff', 0.05, coat=1, emit=0.35, alpha=0.95)
    ball((x, y, z), (0.062, 0.045, 0.075), water)
    tube([(x, y, z + 0.035), (x, y + 0.01, z + 0.15)], [0.038, 0.004], water)


def animal_face(x, z, y, mouth_z, mouth_y):
    """Angry and sad looks for the animal neighbors. True if it drew the mouth."""
    if MOOD not in ('angry', 'sad'):
        return False
    dark = mat('#3a221a', 0.5)
    for s in (-1, 1):
        inner, outer = (z - 0.10, z + 0.07) if MOOD == 'angry' else (z + 0.10, z - 0.05)
        tube([(s * (x - 0.17), y - 0.03, inner), (s * (x + 0.17), y + 0.04, outer)], 0.034, dark)
    if MOOD == 'angry':
        ball((0, mouth_y, mouth_z - 0.02), (0.16, 0.05, 0.085), mat('#5a2030', 0.5))
        box((0, mouth_y - 0.055, mouth_z), (0.20, 0.02, 0.06), mat(WHITE, 0.3), 0.012)
        for s in (-1, 1):   # a little huff of steam
            for k, r in enumerate((0.09, 0.07, 0.05)):
                ball((s * (0.98 + k * 0.10), -0.30, z + 0.22 + k * 0.13), r, mat('#ffffff', 0.5, emit=0.5))
    else:
        tube([(-0.14, mouth_y, mouth_z - 0.07), (0, mouth_y - 0.03, mouth_z + 0.02), (0.14, mouth_y, mouth_z - 0.07)], 0.018, dark)
        tear(x + 0.08, y - 0.10, z - 0.48)
    return True


def person(skin='#f1bd98', blush='#e88a7a', hair='#c9c7cc', style='bun', shirt='#e2a62c',
           accent='#fbf3e6', iris='#4f7d8c', glasses=False, mouth='smile', lip='#b9515a',
           kid=False, moustache=False, brow=None, frame_col='#7a3f5e', width=1.0, head=(1.0, 1.0)):
    sk = mat(skin, 0.5, sss=0.035)
    hm = mat(hair, 0.42, coat=0.15, bump=0.25, bump_scale=26)
    sm = mat(shirt, 0.82, sheen=0.4, bump=0.5, bump_scale=55)
    am = mat(accent, 0.8, sheen=0.3)
    c = (0, 0, 2.55)
    r = ((0.80 if not kid else 0.82) * head[0], 0.74, (0.84 if not kid else 0.80) * head[1])

    # torso, shoulders and neck
    lathe([(0, 0.0), (0.86, 0.0), (0.84, 0.35), (0.80, 0.85), (0.78, 1.20), (0.62, 1.52), (0.34, 1.70), (0, 1.74)],
          sm, scale=(width, 0.66, 1))
    tube([(0, 0, 1.5), (0, -0.02, 1.95)], 0.24, sk)

    # head, ears, nose
    chin = [((0, -0.10, 2.20), (0.50, 0.50, 0.40))]
    cheeks = [((s * 0.34, -0.36, 2.34), (0.33, 0.32, 0.29)) for s in (-1, 1)]
    blob([(c, r)] + chin + cheeks, sk, voxel=0.028, smooth=10)
    for s in (-1, 1):
        ball((s * r[0] * 0.98, 0.02, 2.46), (0.13, 0.10, 0.19), sk)
        ball((s * r[0] * 1.03, -0.06, 2.46), (0.06, 0.05, 0.11), mat(blush, 0.6, sss=0.05))
    ball((0, -0.76, 2.43), (0.115, 0.10, 0.10), mat(skin, 0.45, sss=0.008))

    # eyes, brows, cheeks
    lid_m = mat('#5a3326', 0.6)
    for s in (-1, 1):
        ex, ez = s * 0.285, 2.66
        eye(ex, -0.635, ez, 0.175, iris, lid_m, lid={'idle': 0.06, 'impatient': 0.62, 'angry': 0.55, 'sad': 0.40}.get(MOOD, 0.06), closed=MOOD == 'happy')
        b = brow or hair
        dz = {'happy': 0.05, 'impatient': -0.04, 'angry': -0.05}.get(MOOD, 0.0)
        inner = {'impatient': -0.07, 'angry': -0.17, 'sad': 0.15}.get(MOOD, 0.0)
        xs = (ex - 0.15, ex, ex + 0.15)
        zs = [ez + 0.31 + dz, ez + 0.36 + dz, ez + 0.31 + dz]
        k = 2 if s < 0 else 0
        zs[k] += inner
        tube([surf(x, z, c, r, 0.055) for x, z in zip(xs, zs)], [0.018, 0.028, 0.018] if MOOD != 'angry' else [0.03, 0.046, 0.03], mat(b, 0.6))
        bx = s * 0.47
        p = surf(bx, 2.36, c, r, -0.006)
        ball((p[0], p[1] - 0.035, p[2]), (0.13, 0.025, 0.075) if MOOD != 'angry' else (0.18, 0.03, 0.11),
             mat(blush, 0.65, sss=0.06, alpha=0.5) if MOOD != 'angry' else mat('#e8493c', 0.6, alpha=0.75), rot=(0, 0, s * 26))

    # mouth
    mz = 2.19
    if MOOD == 'angry':      # an open, gritted shout
        ball((0, -0.725, mz - 0.02), (0.19, 0.07, 0.105), mat('#6d2430', 0.5))
        box((0, -0.80, mz + 0.012), (0.25, 0.025, 0.07), mat(WHITE, 0.25), 0.012)
        tube([(-0.21, -0.72, mz - 0.08), (-0.11, -0.79, mz + 0.075), (0.11, -0.79, mz + 0.075), (0.21, -0.72, mz - 0.08)], 0.026, mat(lip, 0.4))
        tube([(-0.21, -0.72, mz - 0.08), (-0.11, -0.79, mz - 0.125), (0.11, -0.79, mz - 0.125), (0.21, -0.72, mz - 0.08)], 0.024, mat(lip, 0.4))
        for s in (-1, 1):    # a little huff of steam
            for k, rr in enumerate((0.10, 0.08, 0.055)):
                ball((s * (1.00 + k * 0.11), -0.20, 2.98 + k * 0.14), rr, mat('#ffffff', 0.5, emit=0.5))
    elif MOOD == 'sad':
        tube([(-0.17, -0.72, mz - 0.075), (-0.07, -0.775, mz + 0.01), (0.07, -0.775, mz + 0.01), (0.17, -0.72, mz - 0.075)],
             [0.012, 0.028, 0.028, 0.012], mat(lip, 0.4))
        tear(0.34, -0.80, 2.36)
    elif MOOD == 'impatient':
        tube([(-0.13, -0.745, mz - 0.03), (0, -0.775, mz + 0.035), (0.13, -0.745, mz - 0.03)], [0.012, 0.028, 0.012], mat(lip, 0.4))
    elif mouth == 'open' or MOOD == 'happy':
        # a smiling open mouth: one lip line all the way round, meeting at the corners, with teeth and tongue inside it
        top = [(-0.19, -0.725, mz + 0.062), (-0.09, -0.775, mz + 0.040), (0, -0.785, mz + 0.038), (0.09, -0.775, mz + 0.040), (0.19, -0.725, mz + 0.062)]
        low = [(0.19, -0.725, mz + 0.062), (0.11, -0.772, mz - 0.050), (0, -0.790, mz - 0.078), (-0.11, -0.772, mz - 0.050), (-0.19, -0.725, mz + 0.062)]
        ball((0, -0.722, mz - 0.008), (0.135, 0.062, 0.068), mat('#6d2430', 0.5))
        ball((0, -0.766, mz + 0.020), (0.115, 0.022, 0.024), mat(WHITE, 0.25))
        ball((0, -0.762, mz - 0.042), (0.080, 0.026, 0.028), mat('#d9646c', 0.45))
        tube(top, [0.012, 0.022, 0.024, 0.022, 0.012], mat(lip, 0.4))
        tube(low, [0.012, 0.024, 0.026, 0.024, 0.012], mat(lip, 0.4))
    else:
        tube([(-0.20, -0.71, mz + 0.06), (-0.09, -0.77, mz - 0.005), (0.09, -0.77, mz - 0.005), (0.20, -0.71, mz + 0.06)],
             [0.012, 0.030, 0.030, 0.012], mat(lip, 0.4))

    if moustache:
        for s in (-1, 1):
            tube([(s * 0.015, -0.83, 2.31), (s * 0.15, -0.80, 2.28), (s * 0.29, -0.70, 2.33)],
                 [0.062, 0.055, 0.012], mat(hair, 0.5, bump=0.4, bump_scale=60))

    if glasses:
        gm = mat(frame_col, 0.25, coat=0.6)
        for s in (-1, 1):
            pts = [(s * 0.29 + math.cos(a) * 0.23, -0.845, 2.66 + math.sin(a) * 0.21)
                   for a in [i * math.pi / 8 for i in range(16)]]
            tube(pts, 0.022, gm, cyclic=True)
            tube([(s * 0.52, -0.83, 2.70), (s * 0.80, -0.38, 2.66), (s * 0.84, 0.0, 2.54)], 0.018, gm)
        tube([(-0.07, -0.85, 2.70), (0, -0.875, 2.73), (0.07, -0.85, 2.70)], 0.016, gm)

    rnd = random.Random(7)
    if style == 'bun':
        parts = [((0, 0.14, 2.86), (0.86, 0.76, 0.66)), ((0, 0.30, 2.50), (0.80, 0.55, 0.62)),
                 ((-0.34, -0.46, 3.14), (0.44, 0.28, 0.20)), ((0.34, -0.44, 3.17), (0.40, 0.28, 0.18)),
                 ((-0.72, -0.14, 2.90), (0.18, 0.30, 0.34)), ((0.72, -0.14, 2.90), (0.18, 0.30, 0.34)),
                 ((0, 0.16, 3.62), (0.42, 0.40, 0.34))]
        blob(parts, hm, voxel=0.028, smooth=5)
        tube([(math.cos(a) * 0.34, 0.16 + math.sin(a) * 0.33, 3.40) for a in [i * math.pi / 8 for i in range(16)]],
             0.05, mat('#7a3f5e', 0.6), cyclic=True)
    elif style == 'curls':
        for i in range(1100):
            u, v = rnd.random(), rnd.random()
            th, ph = 2 * math.pi * u, math.acos(1 - 1.35 * v)
            d = Vector((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph)))
            p = Vector((c[0] + d.x * r[0] * 1.02, c[1] + d.y * r[1] * 1.02 + 0.03, c[2] + d.z * r[2] * 1.03 + 0.03))
            if p.y < -0.30 and p.z < 3.16:
                continue
            ball(p, rnd.uniform(0.055, 0.085), hm, seg=10)
    elif style == 'none':
        pass                                        # the caller adds hair or a hat
    else:  # neat side part
        parts = [((0, 0.10, 2.92), (0.85, 0.76, 0.62)), ((0, 0.28, 2.58), (0.80, 0.56, 0.54)),
                 ((0.24, -0.40, 3.22), (0.56, 0.36, 0.24)), ((-0.46, -0.34, 3.15), (0.30, 0.30, 0.20))]
        blob(parts, hm, voxel=0.024, smooth=4)
        for s in (-1, 1):
            tube([(s * 0.76, -0.14, 2.90), (s * 0.79, -0.18, 2.60)], 0.075, hm)
    return sk, sm, am


def grandma():
    sk, sm, am = person(glasses=True)
    # collar, buttons, necklace
    for s in (-1, 1):
        ball((s * 0.21, -0.34, 1.66), (0.27, 0.10, 0.11), am, rot=(0, s * 30, 0))
    for z in (1.34, 1.02, 0.70):
        ball((0, -0.545, z), 0.065, mat('#7a3f5e', 0.3, coat=0.5))
    for s in (-1, 1):  # arms resting on the counter
        tube([(s * 0.66, 0, 1.40), (s * 0.98, -0.12, 0.85), (s * 0.55, -0.62, 0.62)], [0.21, 0.18, 0.15], sm)
        ball((s * 0.43, -0.70, 0.62), (0.15, 0.13, 0.12), sk)
        ball((s * 0.84, -0.07, 2.28), 0.055, mat('#f2c94c', 0.2, metal=1))


def boy():
    sk, sm, am = person(skin='#8d5a3c', blush='#a4524a', hair='#241712', style='curls', shirt='#2a9d9b',
                        iris='#5b3620', mouth='open', lip='#8a3b3f', kid=True)
    tube([(-0.46, -0.16, 1.66), (0, -0.46, 1.50), (0.46, -0.16, 1.66)], [0.12, 0.14, 0.12], sm)
    for s in (-1, 1):  # hoodie cords
        tube([(s * 0.13, -0.50, 1.48), (s * 0.16, -0.60, 1.12)], 0.028, am)
        ball((s * 0.16, -0.61, 1.09), 0.055, mat('#f2c94c', 0.5))
    tube([(-0.66, 0, 1.40), (-0.96, -0.12, 0.85), (-0.55, -0.60, 0.62)], [0.21, 0.18, 0.15], sm)
    ball((-0.43, -0.68, 0.62), (0.15, 0.13, 0.12), sk)
    tube([(0.66, 0, 1.40), (1.14, -0.20, 1.25), (1.16, -0.38, 1.88)], [0.21, 0.17, 0.13], sm)  # waving
    ball((1.17, -0.40, 2.07), (0.17, 0.11, 0.19), sk)
    for i, a in enumerate((-32, -10, 12, 34)):
        x = 1.17 + math.sin(math.radians(a)) * 0.19
        tube([(1.17, -0.42, 2.10), (x, -0.43, 2.10 + math.cos(math.radians(a)) * 0.19)], 0.047, sk)
    tube([(1.05, -0.43, 2.03), (0.93, -0.47, 2.13)], 0.05, sk)


def man():
    sk, sm, am = person(skin='#c98d64', blush='#b96a55', hair='#7a3b1e', style='part', shirt='#3f8a4a', iris='#3f5f3a',
                        moustache=True, brow='#6a3218')
    blob([((x, y, z), r) for x, y, z, r in ((0, -0.50, 1.98, 0.30), (-0.34, -0.38, 2.06, 0.24), (0.34, -0.38, 2.06, 0.24),
                                            (-0.55, -0.22, 2.22, 0.18), (0.55, -0.22, 2.22, 0.18))],
         mat('#7a3b1e', 0.6, bump=0.6, bump_scale=45), voxel=0.025, smooth=4)
    for s in (-1, 1):
        ball((s * 0.20, -0.34, 1.68), (0.24, 0.10, 0.09), mat('#2f6e39', 0.8), rot=(0, s * 30, 0))
        tube([(s * 0.66, 0, 1.40), (s * 1.02, -0.12, 0.88), (s * 0.58, -0.62, 0.66)], [0.23, 0.19, 0.15], sm)
        ball((s * 0.45, -0.70, 0.66), (0.15, 0.13, 0.12), sk)
    for z in (1.3, 1.0, 0.7):
        ball((0, -0.55, z), 0.05, am)


def woman():
    sk, sm, am = person(skin='#e8ac7e', hair='#1f1712', style='bun', shirt='#8a5cc0', iris='#3b2416', brow='#2a1c14',
                        lip='#b44a5e')
    for i, z in enumerate((2.45, 2.18, 1.92, 1.68, 1.46)):
        ball((0.78 + i * 0.015, -0.14 - i * 0.07, z), (0.17 - i * 0.012, 0.15, 0.17), mat('#1f1712', 0.45))
    ball((0.86, -0.50, 1.28), (0.11, 0.09, 0.08), mat('#f2c94c', 0.5))
    tube([(-0.40, -0.18, 1.68), (0, -0.50, 1.40), (0.40, -0.18, 1.68)], 0.05, am)
    ball((0, -0.54, 1.36), 0.09, mat('#4fc0c8', 0.15, coat=1))
    for s in (-1, 1):
        tube([(s * 0.66, 0, 1.40), (s * 0.96, -0.12, 0.85), (s * 0.55, -0.62, 0.62)], [0.19, 0.16, 0.13], sm)
        ball((s * 0.43, -0.70, 0.62), (0.14, 0.12, 0.11), sk)


def girl():
    sk, sm, am = person(skin='#f6cba8', hair='#d9752b', style='curls', shirt='#ef7fa0', iris='#3f7d4c', kid=True,
                        brow='#b55c1c')
    hm = mat('#d9752b', 0.45, bump=0.3, bump_scale=30)
    for s in (-1, 1):
        blob([((s * 0.92, 0.05, 2.80), 0.27), ((s * 1.08, 0.02, 2.55), 0.22), ((s * 1.12, 0.0, 2.32), 0.15)], hm, voxel=0.025)
        ball((s * 0.80, -0.05, 2.93), 0.11, mat('#4a8fd4', 0.4))
        tube([(s * 0.34, -0.45, 1.62), (s * 0.32, -0.58, 1.05)], 0.07, mat('#4a8fd4', 0.7))
        ball((s * 0.32, -0.62, 1.08), 0.07, mat('#f2c94c', 0.4))
        tube([(s * 0.66, 0, 1.40), (s * 0.94, -0.12, 0.88), (s * 0.52, -0.60, 0.66)], [0.18, 0.15, 0.12], sm)
        ball((s * 0.40, -0.68, 0.66), (0.13, 0.11, 0.11), sk)
    box((0, -0.54, 0.62), (0.96, 0.12, 0.90), mat('#4a8fd4', 0.7, bump=0.4, bump_scale=55), 0.08)


def cat():
    base = mat('#e79a45', 0.7, sheen=0.5)
    pale = mat('#f8e4c4', 0.7, sheen=0.5)
    scarf = mat('#2f8f8a', 0.85, sheen=0.4, bump=0.5, bump_scale=50)
    body = lathe([(0, 0), (0.72, 0), (0.72, 0.7), (0.56, 1.35), (0.30, 1.75), (0, 1.8)], base, scale=(1, 0.7, 1))
    chest = blob([((0, -0.38, 1.0), (0.34, 0.20, 0.55))], pale, voxel=0.03)
    head = blob([((0, -0.05, 2.45), (0.82, 0.68, 0.70)), ((-0.42, -0.30, 2.22), (0.38, 0.30, 0.30)),
                 ((0.42, -0.30, 2.22), (0.38, 0.30, 0.30))], base, voxel=0.028, smooth=10)
    muzzle = blob([((-0.13, -0.66, 2.20), (0.21, 0.16, 0.15)), ((0.13, -0.66, 2.20), (0.21, 0.16, 0.15))], pale, voxel=0.02)
    for s in (-1, 1):
        lathe([(0.34, 0), (0.22, 0.30), (0.08, 0.52), (0, 0.55)], base, loc=(s * 0.50, 0.02, 2.90), rot=(0, s * 24, 0), scale=(1, 0.55, 1))
        lathe([(0.20, 0), (0.12, 0.24), (0, 0.38)], mat('#f0a0a0', 0.6), loc=(s * 0.50, -0.15, 2.97), rot=(0, s * 24, 0), scale=(1, 0.3, 1))
    ball((0, -0.83, 2.29), (0.09, 0.06, 0.06), mat('#e0707c', 0.3, coat=0.6))
    lid = mat('#5a3015', 0.6)
    for s in (-1, 1):
        eye(s * 0.31, -0.62, 2.55, 0.17, '#4f9a3c', lid, lid=0.6 if MOOD == 'impatient' else 0.0, closed=MOOD == 'happy')
        for k in (-1, 0, 1):
            tube([(s * 0.28, -0.80, 2.19 + k * 0.05), (s * 0.95, -0.70, 2.19 + k * 0.13)], [0.010, 0.004], mat('#fffaf0', 0.5))
    lm = mat('#6a2f22', 0.5)
    if animal_face(0.31, 2.83, -0.80, 2.06, -0.81):
        pass
    elif MOOD == 'happy':
        ball((0, -0.79, 2.06), (0.11, 0.05, 0.09), mat('#c4525f', 0.5))
    elif MOOD == 'impatient':
        tube([(-0.11, -0.80, 2.03), (0, -0.83, 2.09), (0.11, -0.80, 2.03)], 0.016, lm)
    else:
        for s in (-1, 1):
            tube([(0, -0.83, 2.14), (s * 0.07, -0.82, 2.07), (s * 0.15, -0.78, 2.12)], 0.014, lm)
    def clear(p):
        return not (p.y < -0.40 and any(math.hypot(p.x - s * 0.31, p.z - 2.55) < 0.215 for s in (-1, 1))) \
            and not (p.y < -0.70 and abs(p.x) < 0.22 and 2.0 < p.z < 2.4)
    fur(head, [mat(c, 0.55) for c in ('#eea452', '#d4832f', '#f4b566')], 14000, 0.075, 0.0055, keep=clear, seed=31)
    fur(body, [mat(c, 0.55) for c in ('#eea452', '#d4832f')], 9000, 0.085, 0.006, seed=32)
    fur(chest, [mat('#f8e4c4', 0.55)], 2500, 0.085, 0.006, seed=33)
    for z in (3.04, 2.93):
        tube([(-0.20, -0.62 + (z - 2.9) * 0.9, z), (0, -0.68 + (z - 2.9) * 0.9, z + 0.05), (0.20, -0.62 + (z - 2.9) * 0.9, z)], [0.01, 0.035, 0.01], mat('#b9681f', 0.7))
    tube([(math.cos(a) * 0.50, -0.02 + math.sin(a) * 0.42, 1.76) for a in [i * math.pi / 10 for i in range(20)]], 0.13, scarf, cyclic=True)
    tube([(0.18, -0.46, 1.70), (0.28, -0.60, 1.35), (0.26, -0.60, 1.05)], [0.12, 0.11, 0.10], scarf)
    for s in (-1, 1):
        tube([(s * 0.55, 0, 1.30), (s * 0.80, -0.20, 0.82), (s * 0.45, -0.60, 0.64)], [0.20, 0.17, 0.15], base)
        ball((s * 0.36, -0.66, 0.64), (0.16, 0.13, 0.12), pale)


def banker():
    sk, sm, am = person(skin='#e9ae86', blush='#d8796a', hair='#3b261b', style='part', shirt='#26365e',
                        iris='#4a3222', moustache=True, mouth='smile', brow='#3b261b', glasses=True,
                        frame_col='#1d1512')
    white = mat('#fbfbf7', 0.7)
    # shirt front, lapels, pancake tie
    ball((0, -0.44, 1.34), (0.27, 0.13, 0.42), white)
    for s in (-1, 1):
        tube([(s * 0.33, -0.36, 1.68), (s * 0.30, -0.54, 1.30), (s * 0.06, -0.60, 0.82)], [0.05, 0.09, 0.025],
             mat('#1c2947', 0.7))
        ball((s * 0.15, -0.46, 1.68), (0.17, 0.07, 0.075), white, rot=(0, s * 35, 0))
    ball((0, -0.585, 1.58), (0.085, 0.055, 0.07), mat('#b8342f', 0.45))
    tube([(0, -0.595, 1.52), (0, -0.625, 1.15), (0, -0.615, 0.88)], [0.045, 0.105, 0.02], mat('#b8342f', 0.45))
    for z, x in ((1.36, 0.0), (1.12, 0.012)):  # tiny pancakes on the tie
        ball((x, -0.73, z), (0.058, 0.018, 0.034), mat('#e8a13f', 0.4))
        ball((x, -0.75, z + 0.012), (0.018, 0.008, 0.012), mat('#ffe27a', 0.4))
    # arms and clipboard
    tube([(-0.68, 0, 1.40), (-1.02, -0.20, 0.82), (-0.62, -0.72, 0.80)], [0.22, 0.18, 0.14], sm)
    before = set(bpy.data.objects)
    box((-0.34, -0.86, 0.96), (0.86, 0.07, 1.10), mat('#a9713d', 0.5, mottle='#8d5a2e', mottle_scale=4), 0.035, (0, -8, 0))
    box((-0.34, -0.91, 0.91), (0.72, 0.03, 0.92), mat('#fdfaf2', 0.8), 0.01, (0, -8, 0))
    box((-0.265, -0.93, 1.47), (0.34, 0.08, 0.13), mat('#c9ced6', 0.25, metal=1), 0.03, (0, -8, 0))
    for i, col in enumerate(('#2f9e58', '#d9534f', '#d9534f', '#3b7dd8')):
        z = 1.20 - i * 0.22
        ball((-0.57 + i * 0.03, -0.94, z), (0.055, 0.015, 0.055), mat(col, 0.5))
        box((-0.27 + i * 0.03, -0.935, z), (0.38 - (i % 2) * 0.1, 0.012, 0.05), mat('#8c8f99', 0.8), 0.008, (0, -8, 0))
    ball((-0.70, -0.92, 0.78), (0.14, 0.11, 0.15), sk)
    for o in set(bpy.data.objects) - before:
        o.location.z -= 0.34
        o.location.x -= 0.12
    tube([(0.68, 0, 1.40), (1.02, -0.25, 0.70), (0.46, -0.86, 0.74)], [0.22, 0.18, 0.14], sm)
    ball((0.34, -0.95, 0.76), (0.15, 0.12, 0.13), sk)
    tube([(0.44, -0.98, 1.02), (0.16, -1.03, 0.68)], 0.033, mat('#f2c94c', 0.3, metal=0.6))


# ---------- more neighbors ----------
def arms(sk, sm, wide=1.0, thick=1.0, hand=1.0):
    for s in (-1, 1):
        tube([(s * 0.66 * wide, 0, 1.40), (s * 0.98 * wide, -0.12, 0.85), (s * 0.55, -0.62, 0.62)],
             [0.21 * thick, 0.18 * thick, 0.14 * thick], sm)
        ball((s * 0.43, -0.70, 0.62), (0.15 * hand, 0.13 * hand, 0.12 * hand), sk)


def beard(col, low=False):
    z = -0.08 if low else 0.0
    blob([((x, y, zz + z), r) for x, y, zz, r in ((0, -0.52, 1.94, 0.33), (-0.36, -0.42, 2.04, 0.26), (0.36, -0.42, 2.04, 0.26),
                                                 (-0.60, -0.24, 2.22, 0.20), (0.60, -0.24, 2.22, 0.20), (0, -0.50, 1.76, 0.24))],
         mat(col, 0.6, bump=0.6, bump_scale=45), voxel=0.025, smooth=4)


def grandpa():
    sk, sm, am = person(skin='#a9714b', blush='#9c5a48', hair='#e8e6e2', style='none', shirt='#8a6a4a', iris='#3b2416',
                        glasses=True, frame_col='#3d3a36', moustache=True, head=(1.0, 1.04))
    white = mat('#e8e6e2', 0.55, bump=0.5, bump_scale=40)
    for s in (-1, 1):   # hair only round the sides, and bushy brows
        blob([((s * 0.76, 0.06, 2.72), 0.24), ((s * 0.68, 0.34, 2.60), 0.28), ((s * 0.78, -0.10, 2.52), 0.16)], white, voxel=0.025, smooth=3)
        tube([(s * 0.14, -0.74, 2.99), (s * 0.30, -0.78, 3.03), (s * 0.46, -0.68, 2.98)], [0.03, 0.055, 0.02], white)
    ball((0.86, -0.04, 2.56), (0.07, 0.09, 0.12), mat('#c9ced6', 0.3, metal=0.7))     # hearing aid
    ball((0, -0.50, 1.38), (0.24, 0.10, 0.38), mat('#f4efe4', 0.7))                    # shirt under the cardigan
    for z in (1.02, 0.72):
        ball((0.02, -0.57, z), 0.055, mat('#4a3222', 0.3, coat=0.6))
    arms(sk, sm)


def mei():
    sk, sm, am = person(skin='#f2c9a0', blush='#e58a80', hair='#14100f', style='none', shirt='#f2b63c', iris='#2e1c12',
                        kid=True, glasses=True, frame_col='#d9453f', brow='#14100f', mouth='open')
    hm = mat('#14100f', 0.35, coat=0.3, bump=0.15, bump_scale=30)
    blob([((0, 0.14, 2.90), (0.90, 0.80, 0.66)), ((0, 0.30, 2.45), (0.86, 0.58, 0.55))], hm, voxel=0.026, smooth=5)
    blob([((s * 0.80, -0.02, z), (0.20, 0.42, 0.34)) for s in (-1, 1) for z in (2.62, 2.30)], hm, voxel=0.026, smooth=3)
    blob([((x, -0.52 + abs(x) * 0.14, 3.20 - abs(x) * 0.10), (0.24, 0.20, 0.17)) for x in (-0.46, -0.23, 0, 0.23, 0.46)], hm, voxel=0.022, smooth=3)
    ball((0.58, -0.50, 3.14), (0.16, 0.08, 0.11), mat('#4fc0c8', 0.3, coat=0.6))
    ball((0, -0.54, 1.10), (0.24, 0.05, 0.24), mat('#e4574f', 0.5))
    arms(sk, sm, thick=0.85, hand=0.9)


def zuri():
    sk, sm, am = person(skin='#6f432b', blush='#8f4438', hair='#1c110d', style='none', shirt='#7a55c8', iris='#2a160c',
                        kid=True, mouth='open', lip='#7d2f38', brow='#1c110d')
    hm = mat('#1c110d', 0.6, bump=0.4, bump_scale=40)
    rnd = random.Random(11)
    blob([((0, 0.14, 2.86), (0.84, 0.74, 0.62)), ((0, 0.28, 2.52), (0.76, 0.52, 0.52))], hm, voxel=0.028, smooth=4)
    for s in (-1, 1):   # two round puffs
        centre = Vector((s * 0.72, 0.02, 3.42))
        for i in range(230):
            d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
            ball(centre + d * 0.40, rnd.uniform(0.07, 0.10), hm, seg=10)
        ball(centre, 0.40, hm)
        tube([(s * 0.62 + math.cos(a) * 0.20, -0.20, 3.10 + math.sin(a) * 0.10) for a in [i * math.pi / 8 for i in range(16)]],
             0.05, mat('#ffd23a', 0.4), cyclic=True)
        ball((s * 0.84, -0.07, 2.28), 0.055, mat('#ffd23a', 0.3, coat=0.6))
    for z in (1.30, 0.95, 0.60):
        tube([(-0.60, -0.50, z), (0, -0.58, z - 0.04), (0.60, -0.50, z)], 0.055, mat('#ffd23a', 0.7))
    arms(sk, sm, thick=0.85, hand=0.9)


def leo():
    sk, sm, am = person(skin='#eebc94', blush='#d9786a', hair='#a8622a', style='none', shirt='#2f9e58', iris='#3f6f8c',
                        brow='#80451a', mouth='open')
    hm = mat('#a8622a', 0.45, bump=0.3, bump_scale=28)
    blob([((0, 0.12, 2.92), (0.84, 0.74, 0.58)), ((0, 0.28, 2.56), (0.78, 0.52, 0.50)), ((-0.14, -0.36, 3.36), (0.52, 0.34, 0.26)),
          ((0.26, -0.40, 3.46), (0.34, 0.24, 0.24))], hm, voxel=0.024, smooth=4)
    for s in (-1, 1):
        ball((s * 0.20, -0.36, 1.66), (0.22, 0.09, 0.08), mat('#fbfbf7', 0.7), rot=(0, s * 30, 0))
    arms(sk, sm)
    tyre, steel, seat = mat('#26282e', 0.6), mat('#c9ced6', 0.2, metal=1), mat('#2f5f9e', 0.6)
    box((0, 0.55, 1.05), (1.75, 0.16, 1.15), seat, 0.07)                       # chair back
    for s in (-1, 1):
        tube([(s * 0.84, 0.55, 1.60), (s * 0.90, 0.62, 1.98), (s * 1.10, 0.62, 2.04)], 0.055, steel)
        ball((s * 1.14, 0.62, 2.04), (0.12, 0.08, 0.08), tyre)
        turn = math.radians(s * 24)
        wheel = lambda rad: [(s * 1.20 + math.sin(turn) * math.cos(a) * rad, 0.05 + math.cos(turn) * math.cos(a) * rad,
                              0.62 + math.sin(a) * rad) for a in [i * math.pi / 18 for i in range(36)]]
        tube(wheel(0.80), 0.085, tyre, cyclic=True)
        tube(wheel(0.64), 0.028, steel, cyclic=True)
        for pt in wheel(0.78)[::6]:
            tube([(s * 1.20, 0.05, 0.62), pt], 0.016, steel)
        ball((s * 1.20, 0.05, 0.62), 0.09, steel)


def sam():
    sk, sm, am = person(skin='#c08057', blush='#ad5f48', hair='#201713', style='none', shirt='#d9453f', iris='#2e1c12',
                        brow='#201713', mouth='open', width=1.34, head=(1.06, 0.98))
    hm = mat('#201713', 0.6, bump=0.9, bump_scale=60)
    blob([((0, 0.08, 2.86), (0.87, 0.77, 0.58)), ((0, 0.24, 2.60), (0.82, 0.56, 0.50))], hm, voxel=0.026, smooth=6)
    beard('#201713')
    for z in (1.30, 0.96, 0.62):
        ball((0, -0.58, z), 0.07, mat('#fbf7f0', 0.7))
    arms(sk, sm, wide=1.34, thick=1.3, hand=1.15)


def unicorn():
    """The rare visitor. White, rainbow mane, golden horn, all softly glowing."""
    white = mat('#fffafc', 0.45, sheen=0.6, emit=0.16)
    pale = mat('#ffd9e8', 0.5, emit=0.12)
    gold = mat('#ffd34d', 0.18, metal=0.8, emit=0.35)
    rainbow = [mat(c, 0.35, coat=0.6, emit=0.22) for c in ('#ff7aa8', '#ffab5e', '#ffe36b', '#8fe08a', '#7cc8ff', '#b99aff')]
    lathe([(0, 0), (0.70, 0), (0.70, 0.7), (0.54, 1.35), (0.34, 1.80), (0, 1.85)], white, scale=(1, 0.7, 1))
    blob([((0, -0.02, 2.46), (0.74, 0.64, 0.68)), ((0, -0.36, 2.14), (0.50, 0.42, 0.34))], white, voxel=0.028, smooth=10)
    blob([((-0.14, -0.70, 2.08), (0.26, 0.20, 0.20)), ((0.14, -0.70, 2.08), (0.26, 0.20, 0.20))], pale, voxel=0.02)
    for s in (-1, 1):
        lathe([(0.24, 0), (0.17, 0.28), (0.05, 0.50), (0, 0.53)], white, loc=(s * 0.48, 0.02, 2.92), rot=(0, s * 24, 0), scale=(1, 0.55, 1))
        lathe([(0.12, 0), (0.07, 0.22), (0, 0.34)], pale, loc=(s * 0.50, -0.13, 2.98), rot=(0, s * 24, 0), scale=(1, 0.3, 1))
        eye(s * 0.32, -0.62, 2.52, 0.19, '#5a4ab0', mat('#4a3630', 0.6), lid=0.0, closed=MOOD == 'happy')
        for k in (0, 1):     # long lashes
            tube([(s * (0.44 + k * 0.05), -0.66, 2.66 - k * 0.07), (s * (0.62 + k * 0.05), -0.62, 2.76 - k * 0.09)], [0.022, 0.006], mat('#3a2a5a', 0.5))
        ball((s * 0.50, -0.64, 2.24), (0.13, 0.04, 0.08), mat('#ff86a8', 0.6, alpha=0.65), rot=(0, 0, s * 28))
        ball((s * 0.11, -0.90, 2.12), (0.035, 0.02, 0.05), mat('#d9789a', 0.4))
        tube([(s * 0.52, 0, 1.30), (s * 0.78, -0.20, 0.82), (s * 0.45, -0.60, 0.64)], [0.19, 0.16, 0.14], white)
        ball((s * 0.36, -0.66, 0.64), (0.17, 0.14, 0.13), gold)
    tube([(-0.13, -0.88, 1.96), (0, -0.91, 1.90), (0.13, -0.88, 1.96)], 0.018, mat('#c0567a', 0.5))
    # a twisted horn
    tube([(0, -0.30, 3.02), (0, -0.40, 3.82)], [0.16, 0.012], gold)
    for k in range(5):
        z, r = 3.10 + k * 0.13, 0.15 - k * 0.025
        tube([(math.cos(a) * r, -0.31 - k * 0.016 + math.sin(a) * r, z + a * 0.012) for a in [i * math.pi / 8 for i in range(16)]], 0.022, gold, cyclic=True)
    # rainbow forelock and mane
    for i, m in enumerate(rainbow):
        x = 0.16 + i * 0.075
        tube([(x * 0.5, -0.25, 3.14), (x + 0.20, -0.62, 3.02 - i * 0.04), (x + 0.36, -0.60, 2.78 - i * 0.11)], [0.10, 0.11, 0.035], m)
        side = 0.72 + (i % 3) * 0.09
        tube([(-0.20 - i * 0.04, 0.06 + i * 0.02, 3.12 - i * 0.05), (-side - 0.06, 0.02, 2.80 - i * 0.14), (-side - 0.02, -0.08, 2.20 - i * 0.16),
              (-side - 0.20, -0.14, 1.95 - i * 0.14)], [0.14, 0.17, 0.13, 0.03], m)
    for x, z, s_ in ((-1.25, 3.20, 0.17), (1.15, 3.05, 0.13), (1.05, 1.90, 0.16), (-1.28, 1.20, 0.11), (0.85, 3.60, 0.11)):
        pale_star(x, -0.3, z, s_, mat('#fff2a0', 0.3, emit=1.6))


def bunny():
    base = mat('#d9cfc4', 0.7, sheen=0.5)
    pale = mat('#fbf6ef', 0.7, sheen=0.5)
    pink = mat('#f2a7b0', 0.6)
    top = mat('#4a8fd4', 0.85, sheen=0.4, bump=0.5, bump_scale=50)
    lathe([(0, 0), (0.70, 0), (0.70, 0.7), (0.54, 1.35), (0.30, 1.75), (0, 1.8)], top, scale=(1, 0.7, 1))
    head = blob([((0, -0.05, 2.38), (0.76, 0.66, 0.66)), ((-0.40, -0.30, 2.14), (0.36, 0.30, 0.30)),
                 ((0.40, -0.30, 2.14), (0.36, 0.30, 0.30))], base, voxel=0.028, smooth=10)
    muzzle = blob([((-0.13, -0.64, 2.10), (0.21, 0.17, 0.16)), ((0.13, -0.64, 2.10), (0.21, 0.17, 0.16))], pale, voxel=0.02)
    def ear(path):
        parts = []
        for (p0, r0), (p1, r1) in zip(path, path[1:]):
            parts += [(tuple(a + (b - a) * k / 5 for a, b in zip(p0, p1)), r0 + (r1 - r0) * k / 5) for k in range(6)]
        return blob(parts, base, voxel=0.026, smooth=8)
    ears = [ear([((-0.34, 0.04, 3.00), 0.20), ((-0.42, 0.06, 3.48), 0.24), ((-0.46, 0.06, 3.92), 0.17)]),
            ear([((0.34, 0.04, 3.00), 0.20), ((0.55, 0.02, 3.44), 0.23), ((0.90, -0.04, 3.48), 0.19), ((1.14, -0.08, 3.22), 0.14)])]
    tube([(-0.36, -0.17, 3.15), (-0.43, -0.20, 3.50), (-0.46, -0.14, 3.86)], [0.05, 0.10, 0.04], pink)
    ball((0, -0.82, 2.19), (0.09, 0.055, 0.062), mat('#e0707c', 0.3, coat=0.6))
    lid = mat('#4a3630', 0.6)
    for s in (-1, 1):
        eye(s * 0.29, -0.60, 2.48, 0.175, '#6a3d1c', lid, lid=0.6 if MOOD == 'impatient' else 0.0, closed=MOOD == 'happy')
        for k in (-1, 0, 1):
            tube([(s * 0.26, -0.78, 2.08 + k * 0.05), (s * 0.86, -0.68, 2.06 + k * 0.13)], [0.009, 0.004], mat('#fffaf0', 0.5))
    lm = mat('#6a2f22', 0.5)
    if animal_face(0.29, 2.76, -0.76, 1.93, -0.80):
        pass
    elif MOOD == 'happy':
        ball((0, -0.77, 1.95), (0.11, 0.05, 0.09), mat('#c4525f', 0.5))
    elif MOOD == 'impatient':
        tube([(-0.11, -0.78, 1.92), (0, -0.81, 1.98), (0.11, -0.78, 1.92)], 0.016, lm)
    else:
        for s in (-1, 1):
            tube([(0, -0.81, 2.04), (s * 0.07, -0.80, 1.97), (s * 0.15, -0.76, 2.02)], 0.014, lm)
    ball((0, -0.76, 1.93), (0.075, 0.035, 0.09), mat('#ffffff', 0.3))      # front teeth

    def clear(p):
        return not (p.y < -0.38 and any(math.hypot(p.x - s * 0.29, p.z - 2.48) < 0.225 for s in (-1, 1))) \
            and not (p.y < -0.68 and abs(p.x) < 0.22 and 1.86 < p.z < 2.30)
    hair = [mat(c, 0.55) for c in ('#e3dacf', '#cfc3b6', '#efe9e1')]
    fur(head, hair, 13000, 0.075, 0.0055, keep=clear, seed=41)
    for i, o in enumerate(ears):
        fur(o, hair, 3000, 0.06, 0.005, seed=43 + i, keep=lambda p: not (p.y < -0.08 and -0.55 < p.x < -0.30 and 3.15 < p.z < 3.85))
    for s in (-1, 1):
        ball((s * 0.20, -0.42, 1.66), (0.22, 0.09, 0.10), pale, rot=(0, s * 28, 0))
        tube([(s * 0.52, 0, 1.30), (s * 0.78, -0.20, 0.82), (s * 0.45, -0.60, 0.64)], [0.19, 0.16, 0.14], top)
        ball((s * 0.36, -0.66, 0.64), (0.16, 0.13, 0.12), pale)


NEIGHBORS = ('grandpa', 'mei', 'zuri', 'leo', 'sam', 'bunny')


# fur colours: (base, belly, ear), body strands, pale strands, ear strands. Her own dirty blonde is 'gold'.
FURS = {
    'gold': (('#d8a860', '#f3dcae', '#b88342'), ('#e2b56c', '#cf9c52', '#efc985'), ('#f6e2b8', '#edd29c'), ('#bd8844', '#a87334', '#cf9c52')),
    'cocoa': (('#8a5530', '#c99a70', '#6d3f22'), ('#96603a', '#7f4c2a', '#a87048'), ('#d2a880', '#c2946a'), ('#734528', '#5f361d', '#86542f')),
    'snow': (('#ece6dc', '#fbf8f2', '#ddd3c4'), ('#f7f3ec', '#e6dfd3', '#ffffff'), ('#ffffff', '#f2ede4'), ('#e2d9ca', '#d3c8b6', '#ede6da')),
    'berry': (('#eda0b4', '#fbd9e0', '#d97f98'), ('#f3b0c2', '#e58fa8', '#f9c4d2'), ('#fde4ea', '#f8d0da'), ('#de88a0', '#cc708a', '#eda0b4')),
    'mint': (('#94d8b8', '#d8f4e6', '#6fbf9c'), ('#a2e0c2', '#86cca8', '#b8ead2'), ('#e8faf2', '#d6f2e4'), ('#76c2a0', '#60ac8a', '#94d8b8')),
    'sky': (('#92c4ee', '#d6eafc', '#6ca4d8'), ('#a2ceF2', '#84b8e4', '#b8daf6'), ('#eaf5ff', '#d8ebfc'), ('#74aade', '#5e94c8', '#92c4ee')),
    'lilac': (('#b9a0e0', '#e4d8f6', '#9a7fc8'), ('#c5adea', '#a98fd4', '#d5c2f2'), ('#eee6fb', '#dfd2f4'), ('#a288d0', '#8d72bc', '#b9a0e0')),
    'peach': (('#f6b48a', '#ffe0c8', '#de8f62'), ('#f9c09a', '#eca078', '#fcd0b0'), ('#fee8da', '#fbd8c4'), ('#e89c72', '#d4845a', '#f6b48a')),
    'midnight': (('#4a4a6e', '#8a8ab4', '#34345a'), ('#54547a', '#3e3e62', '#646490'), ('#a4a4cc', '#8c8cb6'), ('#404064', '#30304e', '#54547a')),
    'cherry': (('#c8464e', '#f4a8a4', '#a22e38'), ('#d25058', '#b83a44', '#de666c'), ('#f8bcb8', '#f0a29e'), ('#ac323c', '#94242e', '#c8464e')),
    'teal': (('#3fa9ac', '#a8e4e2', '#2c888c'), ('#4ab6b8', '#36979a', '#62c4c4'), ('#bcecea', '#a2deda'), ('#308e92', '#24767a', '#3fa9ac')),
}
FURS['galaxy'] = (('#4b2a8a', '#9a7cf0', '#2c1660'), ('#57329c', '#40217a', '#6c44b8'), ('#c9b4ff', '#a98ee8'), ('#3a1d70', '#2a1254', '#4b2a8a'))
BODY_ITEMS = ('back', 'paws', 'apron')   # these stay put when her head tips over for a nap


def face_front(x, z):
    """How far forward her fur reaches at (x, z); a little way back from the face if nothing is there."""
    bpy.context.view_layer.update()
    hit, loc = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, -5, z)), Vector((0, 1, 0)))[:2]
    return loc.y if hit else -0.35


def pale_star(x, y, z, r, m, points=5):
    pts = [(x + math.sin(i * math.pi / points) * (r if i % 2 == 0 else r * 0.46), y,
            z + math.cos(i * math.pi / points) * (r if i % 2 == 0 else r * 0.46)) for i in range(points * 2)]
    mesh_obj('star', pts, [tuple(range(points * 2))], m, False)


def boss():
    """The Master Chef of the showdown: a cartoon show-off, very tall hat, curly moustache, one eyeglass."""
    ink = '#2a2130'
    sk, sm, am = person(skin='#f0c09a', hair=ink, style='none', shirt='#5b2a8f', accent='#f4bb35', iris='#6a3fa0', lip='#a8404c', width=1.12,
           head=(0.98, 1.04))
    hm, gold = mat(ink, 0.35, coat=0.3), mat('#f4bb35', 0.22, metal=1)
    blob([((0, 0.22, 2.80), (0.84, 0.66, 0.66))] + [((s * 0.70, -0.08, 2.86), (0.17, 0.30, 0.36)) for s in (-1, 1)], hm, voxel=0.028, smooth=5)
    arms(sk, sm)
    for s in (-1, 1):
        tube([(s * 0.02, -0.82, 2.33), (s * 0.24, -0.82, 2.27), (s * 0.46, -0.72, 2.31), (s * 0.58, -0.64, 2.44), (s * 0.50, -0.66, 2.53), (s * 0.43, -0.70, 2.47)],
             [0.075, 0.07, 0.05, 0.035, 0.025, 0.012], hm)
        for k in range(3):
            ball((s * 0.22, -0.58 + k * 0.01, 1.28 - k * 0.34), 0.075, gold)
        tube([(s * 0.10, -0.50, 1.70), (s * 0.46, -0.52, 1.42), (s * 0.34, -0.55, 0.60)], 0.045, gold)
    tube([(0.285 + math.cos(a) * 0.235, -0.85, 2.66 + math.sin(a) * 0.22) for a in [i * math.pi / 10 for i in range(20)]], 0.028, gold, cyclic=True)
    tube([(0.50, -0.82, 2.56), (0.66, -0.66, 2.05), (0.42, -0.58, 1.65)], 0.012, gold)
    white = mat('#fffdf8', 0.7, sheen=0.4)
    lathe([(0, 3.28), (0.62, 3.28), (0.60, 3.52), (0.56, 3.55), (0.62, 4.16), (0, 4.2)], white)
    blob([((0, 0, 4.30), (0.74, 0.60, 0.36)), ((-0.50, 0, 4.20), 0.32), ((0.50, 0, 4.20), 0.32), ((0, 0, 4.48), 0.34)], white, voxel=0.035, smooth=6)
    lathe([(0.615, 3.33), (0.64, 3.33), (0.63, 3.50), (0.605, 3.50)], mat('#c0283c', 0.4, coat=0.5))
    ball((0, -0.62, 3.72), (0.13, 0.05, 0.13), gold)


def hat(kind):
    if kind == 'galaxy':                                 # a ring of planets and stars that floats over her
        ringm = mat('#8fd8ff', 0.15, emit=1.6)
        tube([(math.cos(a) * 0.80, -0.05 + math.sin(a) * 0.30, 3.18 + math.cos(a) * 0.16) for a in [i * math.pi / 20 for i in range(40)]], 0.026, ringm, cyclic=True)
        gold = mat('#f4bb35', 0.22, metal=1, emit=0.2)
        lathe([(0.36, 2.62), (0.42, 2.80), (0.38, 2.80), (0.32, 2.64)], mat('#3a1d70', 0.2, metal=0.7), loc=(0, -0.08, 0))
        for i in range(5):
            a = -math.pi / 2 + (i - 2) * 0.62
            x, y = math.cos(a) * 0.40, -0.08 + math.sin(a) * 0.40
            tube([(x, y, 2.78), (x * 1.08, y, 3.02 + (0.14 if i == 2 else 0))], [0.075, 0.01], gold)
            ball((x * 1.08, y, 3.06 + (0.14 if i == 2 else 0)), 0.07, mat(('#ff5fa2', '#36e0ff', '#fff27a', '#69ff9a', '#c98bff')[i], 0.1, emit=1.6))
        for x, z, r, c in ((-0.80, 3.06, 0.14, '#ff8a3c'), (0.80, 3.36, 0.11, '#c65cff'), (0.30, 3.50, 0.08, '#4dd0ff')):
            ball((x, -0.1, z), r, mat(c, 0.25, coat=0.8, emit=0.5))
        for x, z, r in ((-0.55, 3.52, 0.12), (0.92, 2.98, 0.09), (-1.00, 2.70, 0.08), (0.0, 3.62, 0.10)):
            spark(x, -0.3, z, r)
        return
    if kind == 'phoenix':                                # a crown of flames
        gold = mat('#f4bb35', 0.22, metal=1)
        lathe([(0.40, 2.56), (0.45, 2.76), (0.40, 2.76), (0.36, 2.58)], gold, loc=(0, -0.08, 0))
        ball((0, -0.54, 2.68), 0.09, mat('#ff2d55', 0.08, coat=1, emit=0.8))
        for i in range(9):
            a = -math.pi / 2 + (i - 4) * 0.42
            x, y = math.cos(a) * 0.40, -0.08 + math.sin(a) * 0.38
            h = 0.92 - abs(i - 4) * 0.13
            for col, w, k in (('#ff3b20', 0.13, 1.0), ('#ff9a14', 0.085, 0.74), ('#ffe84a', 0.05, 0.46)):
                tube([(x, y - (1 - k) * 0.12, 2.74), (x * 1.35, y - (1 - k) * 0.12, 2.74 + h * k * 0.55), (x * 1.12, y - (1 - k) * 0.12, 2.74 + h * k)],
                     [w, w * 0.8, 0.008], mat(col, 0.4, emit=1.1))
        for x, z in ((-0.72, 3.40), (0.66, 3.55), (0.90, 3.00)):
            spark(x, -0.3, z, 0.08, '#ffb13b')
        return
    if kind == 'party':
        lathe([(0.34, 0), (0.20, 0.34), (0.03, 0.72), (0, 0.74)], mat('#4a8fd4', 0.35, coat=0.5), loc=(0.10, -0.12, 2.56), rot=(0, 12, 0))
        ball((0.25, -0.12, 3.43), 0.12, mat('#ffd35c', 0.6, sheen=0.5))
        for a, z in ((-2.0, 0.16), (-1.2, 0.34), (-1.7, 0.50)):
            r = 0.34 * (1 - z / 0.76)
            ball((0.10 + z * 0.21 + math.cos(a) * r, -0.12 + math.sin(a) * r, 2.68 + z), 0.055, mat('#ff7b8a', 0.4))
    elif kind == 'chef':
        white = mat('#fffdf8', 0.7, sheen=0.4)
        lathe([(0, 0), (0.44, 0), (0.46, 0.30), (0, 0.32)], white, loc=(0.02, -0.06, 2.50), rot=(0, 9, 0))
        blob([((0.06, -0.06, 2.98), (0.40, 0.36, 0.26)), ((-0.28, -0.06, 2.92), 0.26), ((0.42, -0.06, 2.94), 0.26),
              ((0.06, -0.06, 3.12), 0.23)], white, voxel=0.03, smooth=5)
    elif kind == 'crown':
        gold = mat('#f6c02c', 0.2, metal=1)
        lathe([(0.38, 0), (0.42, 0.22), (0.38, 0.22), (0.35, 0)], gold, loc=(0, -0.1, 2.54))
        for i in range(7):
            a = -math.pi / 2 + (i - 3) * math.pi / 3.5
            x, y = math.cos(a) * 0.40, -0.1 + math.sin(a) * 0.40
            tube([(x, y, 2.74), (x * 1.04, y, 3.02)], [0.10, 0.02], gold)
            ball((x * 1.04, y, 3.05), 0.055, gold)
        for x, c in ((-0.22, '#3fa9f5'), (0.0, '#ff4f6d'), (0.22, '#4fd06a')):
            ball((x, -0.52 + abs(x) * 0.12, 2.65), (0.065, 0.04, 0.065), mat(c, 0.1, coat=1, emit=0.15))
    elif kind == 'wizard':
        cloth = mat('#6a4fc2', 0.6, sheen=0.4)
        lathe([(0, 0), (0.86, -0.02), (0.86, 0.04), (0.42, 0.08)], cloth, loc=(0, -0.05, 2.54), rot=(-8, 0, 0))
        tube([(0, -0.05, 2.48), (0.04, -0.05, 2.88), (0.14, -0.05, 3.18), (0.38, -0.05, 3.28)], [0.42, 0.20, 0.09, 0.02], cloth)
        gold = mat('#ffd84d', 0.4, emit=0.6)
        for x, z, r in ((-0.14, 2.70, 0.12), (0.18, 2.88, 0.08), (0.02, 3.06, 0.06)):
            pale_star(x, -0.50 + (z - 2.62) * 0.5, z, r, gold)
    elif kind == 'flowers':
        for i, c in enumerate(('#e4574f', '#f08c2e', '#ffd23a', '#4caf50', '#4a8fd4', '#7b5cc0', '#e0589a')):
            a = math.pi * (0.10 + 0.80 * i / 6)
            x, z = -math.cos(a) * 0.62, 2.40 + math.sin(a) * 0.40
            fy = face_front(x, z) - 0.07
            for k in range(5):
                q = k * 2 * math.pi / 5
                ball((x + math.cos(q) * 0.085, fy, z + math.sin(q) * 0.085), (0.075, 0.05, 0.075), mat(c, 0.45), seg=16)
            ball((x, fy - 0.055, z), 0.055, mat('#fff3b0', 0.4), seg=16)
    elif kind == 'pirate':
        dark, gold = mat('#26222e', 0.7, sheen=0.4), mat('#f6c02c', 0.25, metal=1)
        blob([((0, -0.06, 2.66), (0.66, 0.50, 0.15)), ((0, -0.02, 2.84), (0.44, 0.36, 0.24)), ((-0.44, -0.24, 2.84), (0.27, 0.14, 0.19)),
              ((0.44, -0.24, 2.84), (0.27, 0.14, 0.19)), ((0, -0.38, 2.92), (0.28, 0.11, 0.24))], dark, voxel=0.025, smooth=5)
        tube([(-0.68, -0.30, 2.86), (-0.34, -0.45, 2.96), (0, -0.48, 3.18), (0.34, -0.45, 2.96), (0.68, -0.30, 2.86)], 0.035, gold)
        ball((0, -0.51, 2.90), (0.13, 0.04, 0.13), mat('#d99a4a', 0.6))
    elif kind == 'horn':
        gold = mat('#ffd34d', 0.18, metal=0.8, emit=0.3)
        tube([(0, -0.34, 2.66), (0, -0.44, 3.42)], [0.15, 0.012], gold)
        for k in range(4):
            z, r = 2.76 + k * 0.14, 0.14 - k * 0.027
            tube([(math.cos(a) * r, -0.355 - k * 0.018 + math.sin(a) * r, z + a * 0.012) for a in [i * math.pi / 8 for i in range(16)]], 0.022, gold, cyclic=True)
        for i, c in enumerate(('#ff7aa8', '#ffab5e', '#ffe36b', '#8fe08a', '#7cc8ff', '#b99aff')):
            x = -0.45 + i * 0.18
            ball((x, -0.42 + abs(x) * 0.2, 2.66 - abs(x) * 0.18), 0.095, mat(c, 0.4, emit=0.2), seg=18)
    elif kind == 'tiara':
        silver = mat('#eef2fa', 0.15, metal=1, emit=0.08)
        arc = [(math.cos(a) * 0.50, -0.14 - math.sin(a) * 0.36, 2.60 + math.sin(a) * 0.10) for a in [i * math.pi / 14 for i in range(15)]]
        tube(arc, 0.045, silver)
        for i in (4, 7, 10):
            x, y, z = arc[i]
            tall = 0.36 if i == 7 else 0.24
            tube([(x, y, z), (x, y, z + tall)], [0.06, 0.012], silver)
            ball((x, y - 0.06, z + 0.08), (0.075, 0.045, 0.075), mat('#ff4fa0' if i == 7 else '#4fc3ff', 0.05, coat=1, emit=0.4))
    elif kind == 'cowboy':
        leather = mat('#a9713d', 0.55, bump=0.4, bump_scale=30)
        lathe([(0, 0), (0.92, 0.02), (0.98, 0.14), (0.88, 0.10), (0.46, 0.08), (0.40, 0.46), (0.16, 0.52), (0, 0.40)], leather, loc=(0, -0.02, 2.56), rot=(-10, 0, 0), scale=(1, 0.8, 1))
        lathe([(0.47, 0.10), (0.44, 0.22)], mat('#5a2a12', 0.5), loc=(0, -0.02, 2.56), rot=(-10, 0, 0), scale=(1, 0.8, 1))
    elif kind == 'propeller':
        lathe([(0.52, 0), (0.46, 0.22), (0.26, 0.38), (0, 0.42)], mat('#3f86d6', 0.6, sheen=0.4), loc=(0, -0.08, 2.54))
        tube([(math.cos(a) * 0.52, -0.08 + math.sin(a) * 0.52, 2.56) for a in [i * math.pi / 14 for i in range(28)]], 0.05, mat('#e4574f', 0.4), cyclic=True)
        tube([(0, -0.08, 2.92), (0, -0.08, 3.20)], 0.035, mat('#ffd23a', 0.3))
        for s, c in ((-1, '#e4574f'), (1, '#4cd964')):
            ball((s * 0.30, -0.08, 3.22), (0.30, 0.10, 0.04), mat(c, 0.25, coat=0.8), rot=(s * 14, 0, 0))
        ball((0, -0.08, 3.23), 0.07, mat('#ffd23a', 0.3, coat=0.6))
    elif kind == 'sunhat':
        straw = mat('#f2cf7a', 0.75, bump=0.6, bump_scale=30)
        lathe([(0, 0), (0.95, -0.04), (0.98, 0.02), (0.48, 0.07), (0.44, 0.40), (0, 0.46)], straw, loc=(0, -0.02, 2.54), rot=(-10, 0, 0))
        lathe([(0.50, 0.09), (0.475, 0.22)], mat('#2fa3c9', 0.5), loc=(0, -0.02, 2.54), rot=(-10, 0, 0))


    elif kind == 'bunny':
        white, pink = mat('#fbf7f2', 0.8, sheen=0.5), mat('#f7a8bc', 0.6)
        tube([(math.cos(a) * 0.56, -0.10, 2.30 + math.sin(a) * 0.40) for a in [math.pi * (0.16 + 0.68 * i / 10) for i in range(11)]], 0.05, white)
        for s in (-1, 1):
            ball((s * 0.30, -0.10, 3.10), (0.15, 0.10, 0.46), white, rot=(0, s * 14, 0))
            ball((s * 0.30, -0.20, 3.10), (0.07, 0.03, 0.33), pink, rot=(0, s * 14, 0))
    elif kind == 'viking':
        steel, bone = mat('#aeb6c2', 0.3, metal=1), mat('#fbf0d6', 0.45, coat=0.4)
        lathe([(0.54, 0), (0.50, 0.24), (0.30, 0.44), (0, 0.50)], steel, loc=(0, -0.06, 2.52))
        tube([(math.cos(a) * 0.55, -0.06 + math.sin(a) * 0.55, 2.55) for a in [i * math.pi / 14 for i in range(28)]], 0.06, mat('#8a5230', 0.5), cyclic=True)
        for s in (-1, 1):
            tube([(s * 0.48, -0.10, 2.68), (s * 0.82, -0.12, 2.82), (s * 0.90, -0.14, 3.12)], [0.14, 0.09, 0.015], bone)
        ball((0, -0.60, 2.62), 0.08, mat('#f6c02c', 0.25, metal=1))
    elif kind == 'headphones':
        dark, pad = mat('#32343c', 0.4), mat('#e4574f', 0.3, coat=0.6)
        tube([(math.cos(a) * 0.90, -0.08, 2.14 + math.sin(a) * 0.72) for a in [i * math.pi / 16 for i in range(17)]], 0.07, dark)
        for s in (-1, 1):
            ball((s * 0.90, -0.14, 2.16), (0.17, 0.24, 0.30), pad)
            ball((s * 1.00, -0.16, 2.16), (0.09, 0.14, 0.18), dark)
    elif kind == 'halo':
        ring_m = mat('#ffe36b', 0.25, metal=0.6, emit=0.8)
        tube([(math.cos(a) * 0.46, -0.10 + math.sin(a) * 0.40, 3.00 + math.sin(a) * 0.05) for a in [i * math.pi / 16 for i in range(32)]], 0.065, ring_m, cyclic=True)
        for x, z in ((-0.66, 3.10), (0.68, 3.02)):
            pale_star(x, -0.40, z, 0.10, ring_m)
    elif kind == 'strawberry':
        red, leaf = mat('#e4304f', 0.45, coat=0.3), mat('#3f9e4a', 0.6)
        lathe([(0.56, 0), (0.54, 0.18), (0.40, 0.42), (0.18, 0.58), (0, 0.62)], red, loc=(0, -0.08, 2.50))
        for i in range(6):
            a = i * math.pi / 3
            ball((math.cos(a) * 0.18, -0.08 + math.sin(a) * 0.18, 3.10), (0.17, 0.08, 0.04), leaf, rot=(0, 0, math.degrees(a)))
        tube([(0, -0.08, 3.08), (0.04, -0.08, 3.28)], 0.035, leaf)
        for x, z in ((-0.30, 2.66), (0.0, 2.72), (0.30, 2.66), (-0.16, 2.90), (0.16, 2.90)):
            y = -0.08 - math.sqrt(max(0.02, (0.56 - (z - 2.50) * 0.55) ** 2 - x * x))
            ball((x, y - 0.01, z), (0.035, 0.02, 0.05), mat('#ffe36b', 0.4), seg=10)
    elif kind == 'frog':
        green = mat('#6cc04a', 0.75, sheen=0.4)
        lathe([(0.60, 0), (0.54, 0.24), (0.32, 0.40), (0, 0.45)], green, loc=(0, -0.06, 2.50))
        for s in (-1, 1):
            ball((s * 0.30, -0.18, 2.96), 0.19, green)
            ball((s * 0.30, -0.34, 2.99), (0.12, 0.05, 0.12), mat('#ffffff', 0.3))
            ball((s * 0.30, -0.39, 2.99), (0.06, 0.03, 0.06), mat('#1a1a22', 0.2))
        tube([(-0.22, -0.64, 2.68), (0, -0.67, 2.62), (0.22, -0.64, 2.68)], 0.02, mat('#2f6a26', 0.6))
    elif kind == 'surf':                    # a diving mask pushed up on the forehead, snorkel at the side
        frame_m, glass = mat('#ff7a2f', 0.3, coat=0.7), mat('#7fe0f5', 0.04, coat=1, emit=0.25)
        y, z = -0.80, 2.66
        for sx in (-1, 1):
            ball((sx * 0.25, y + 0.03, z), (0.22, 0.07, 0.17), glass)
            tube([(sx * 0.25 + math.cos(t) * 0.23, y - 0.02, z + math.sin(t) * 0.18) for t in [i * math.pi / 12 for i in range(24)]], 0.045, frame_m, cyclic=True)
            tube([(sx * 0.47, y, z), (sx * 0.72, -0.45, z), (sx * 0.74, -0.05, z - 0.02)], 0.055, mat('#2b3a4a', 0.5))
        tube([(-0.04, y - 0.02, z), (0.04, y - 0.02, z)], 0.04, frame_m)
        tube([(0.72, -0.40, 2.22), (0.80, -0.44, 2.52), (0.82, -0.36, 2.96), (0.80, -0.30, 3.16)], 0.065, frame_m)
        ball((0.80, -0.30, 3.19), (0.09, 0.09, 0.07), mat('#24518f', 0.3))
    elif kind == 'lantern':                # two little lanterns bobbing on a gold headband
        red, gold = mat('#e8383f', 0.45, emit=0.35, coat=0.4), mat('#f6c02c', 0.25, metal=1)
        tube([(math.cos(t) * 0.62, -0.34, 2.30 + math.sin(t) * 0.52) for t in [math.pi * (0.14 + 0.72 * i / 14) for i in range(15)]], 0.08, gold)
        for sx in (-1, 1):
            tube([(sx * 0.28, -0.34, 2.76), (sx * 0.38, -0.25, 2.86), (sx * 0.42, -0.18, 2.92)], 0.03, gold)
            ball((sx * 0.43, -0.16, 3.10), (0.23, 0.23, 0.20), red)
            for dz in (-0.19, 0.19):
                lathe([(0, 0), (0.11, 0), (0.11, 0.06), (0, 0.06)], gold, loc=(sx * 0.43, -0.16, 3.10 + dz - 0.03))
            tube([(sx * 0.43 + math.cos(t) * 0.232, -0.16 + math.sin(t) * 0.232, 3.10) for t in [i * math.pi / 18 for i in range(36)]], 0.01, gold, cyclic=True)
    elif kind == 'winter':
        red, white = mat('#3f86d6', 0.85, sheen=0.5, bump=0.5, bump_scale=34), mat('#fff8f0', 0.85, sheen=0.5, bump=0.6, bump_scale=34)
        lathe([(0.56, 0), (0.52, 0.28), (0.34, 0.48), (0, 0.56)], red, loc=(0, -0.06, 2.52))
        tube([(math.cos(a) * 0.57, -0.06 + math.sin(a) * 0.57, 2.56) for a in [i * math.pi / 14 for i in range(28)]], 0.10, white, cyclic=True)
        ball((0, -0.06, 3.16), 0.18, white)


def glasses(kind):
    if kind in ('flower', 'goggles', 'pixel', 'diamond'):
        return fancy_glasses(kind)
    y, z = -0.95, 2.17
    col = {'round': '#2f8fb0', 'hearts': '#ff3f6c', 'stars': '#ffc21f', 'shades': '#26222e'}[kind]
    m = mat(col, 0.2, coat=0.9, emit=0.1)
    for s in (-1, 1):
        x = s * 0.31
        if kind == 'shades':
            ball((x, y, z), (0.25, 0.035, 0.18), mat('#2a2f55', 0.05, coat=1))
            ball((x - 0.08, y - 0.04, z + 0.07), (0.07, 0.01, 0.03), mat('#ffffff', 0.2, emit=1.0), rot=(0, -30, 0))
        if kind in ('round', 'shades'):
            pts = [(x + math.cos(a) * 0.23, y, z + math.sin(a) * 0.23) for a in [i * math.pi / 10 for i in range(20)]]
        elif kind == 'hearts':
            pts = []
            for i in range(24):
                t = 2 * math.pi * i / 24
                pts.append((x + 16 * math.sin(t) ** 3 * 0.0165, y,
                            z + (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * 0.0165 + 0.03))
        else:
            pts = [(x + math.sin(i * math.pi / 5) * (0.30 if i % 2 == 0 else 0.17), y,
                    z + math.cos(i * math.pi / 5) * (0.30 if i % 2 == 0 else 0.17)) for i in range(10)]
        o = tube(pts, 0.04, m, res=2 if kind == 'stars' else 6, cyclic=True)
        tube([(x + s * 0.23, y + 0.02, z + 0.04), (s * 0.70, -0.55, z + 0.08), (s * 0.78, -0.2, z + 0.05)], 0.03, m)
    tube([(-0.09, y, z + 0.06), (0, y - 0.03, z + 0.11), (0.09, y, z + 0.06)], 0.032, m)


def fancy_glasses(kind):
    if kind == 'diamond':
        y = min(face_front(x, 2.20) for x in (-0.4, -0.2, 0.2, 0.4)) - 0.16
        gold, ice = mat('#f4bb35', 0.22, metal=1), mat('#aef3ff', 0.02, metal=0.6, coat=1, emit=0.5, alpha=0.85)
        for s in (-1, 1):
            pts = [(s * 0.04, y, 2.36), (s * 0.20, y, 2.50), (s * 0.52, y, 2.47), (s * 0.60, y, 2.24), (s * 0.34, y, 1.98), (s * 0.10, y, 2.12)]
            mesh_obj('gem', pts + [(s * 0.32, y - 0.14, 2.27)], [(i, (i + 1) % 6, 6) for i in range(6)], ice, smooth=False)
            tube(pts, 0.032, gold, cyclic=True)
            tube([(s * 0.56, y + 0.03, 2.42), (s * 0.80, -0.30, 2.34)], 0.028, gold)
            for p in pts[1:4]:
                ball(p, 0.05, mat('#ffffff', 0.02, emit=1.5))
            spark(s * 0.66, y - 0.1, 2.55, 0.14, '#ffffff')
        tube([(-0.06, y, 2.36), (0, y - 0.03, 2.40), (0.06, y, 2.36)], 0.03, gold)
        return
    y, z = -0.95, 2.17
    if kind == 'flower':
        m = mat('#ff7ab0', 0.35, coat=0.6, emit=0.1)
        for s in (-1, 1):
            x = s * 0.31
            for k in range(7):
                a = 2 * math.pi * k / 7
                ball((x + math.cos(a) * 0.25, y, z + math.sin(a) * 0.25), (0.09, 0.04, 0.09), m, seg=14)
            tube([(x + math.cos(a) * 0.18, y - 0.02, z + math.sin(a) * 0.18) for a in [i * math.pi / 10 for i in range(20)]], 0.035, mat('#ffd23a', 0.3), cyclic=True)
    elif kind == 'goggles':
        rim, lens = mat('#f28c28', 0.3, coat=0.7), mat('#7fe3ff', 0.05, coat=1, alpha=0.45)
        for s in (-1, 1):
            x = s * 0.31
            tube([(x + math.cos(a) * 0.25, y, z + math.sin(a) * 0.23) for a in [i * math.pi / 10 for i in range(20)]], 0.075, rim, cyclic=True)
            ball((x, y + 0.01, z), (0.23, 0.03, 0.21), lens)
            tube([(x + s * 0.27, y + 0.02, z), (s * 0.72, -0.55, z + 0.05), (s * 0.80, -0.2, z + 0.02)], 0.06, mat('#32343c', 0.4))
    else:
        dark = mat('#1c1a24', 0.25, coat=0.8)
        for s in (-1, 1):
            x = s * 0.31
            for dx, dz, w in ((0, 0.09, 0.56), (0, -0.03, 0.48), (0, -0.14, 0.28)):
                box((x, y, z + dz), (w, 0.06, 0.12), dark, 0.01)
            box((x - 0.14, y - 0.04, z + 0.09), (0.09, 0.02, 0.08), mat('#ffffff', 0.3, emit=0.8), 0.005)
            tube([(x + s * 0.27, y + 0.02, z + 0.09), (s * 0.74, -0.55, z + 0.10), (s * 0.80, -0.2, z + 0.06)], 0.035, dark)
    tube([(-0.09, y, z + 0.06), (0, y - 0.03, z + 0.11), (0.09, y, z + 0.06)], 0.032, mat('#32343c', 0.4))


def bow(kind):
    x, z = -0.62, 2.54
    y = min(face_front(x + dx, z + dz) for dx in (-0.3, 0, 0.3) for dz in (-0.15, 0.15)) - 0.13
    if kind == 'comet':
        for i, c in enumerate(('#36c5f0', '#b388ff', '#ff5fa2')):
            tube([(x + 0.02, y, z), (x - 0.22 - i * 0.02, y, z + 0.24 - i * 0.02), (x - 0.62 + i * 0.05, y + 0.05, z + 0.40 - i * 0.20)], [0.085, 0.06, 0.006], mat(c, 0.3, emit=1.2))
        pts = []
        for i in range(10):
            a, r = math.pi / 2 + i * math.pi / 5, 0.24 if i % 2 == 0 else 0.11
            pts.append((x + 0.06 + math.cos(a) * r, y - 0.06, z - 0.02 + math.sin(a) * r))
        mesh_obj('comet', pts + [(x + 0.06, y - 0.16, z - 0.02)], [(i, (i + 1) % 10, 10) for i in range(10)], mat('#ffd23a', 0.2, metal=0.6, emit=0.7), smooth=False)
        spark(x + 0.34, y - 0.1, z + 0.20, 0.09)
        return
    if kind == 'rainbow':
        for s in (-1, 1):
            for k, c in enumerate(('#ff4d6d', '#ffb703', '#4cd964', '#36c5f0')):
                r = 0.24 - k * 0.055
                ball((x + s * 0.22, y - k * 0.04, z + s * 0.07), (r, 0.08, r * 0.82), mat(c, 0.4), seg=22)
        ball((x, y - 0.14, z), 0.11, mat('#b388ff', 0.35, coat=0.5))
    elif kind == 'bee':
        yellow, black, wing = mat('#ffc21f', 0.45), mat('#26222e', 0.5), mat('#eaf6ff', 0.15, coat=1, alpha=0.6)
        for s in (-1, 1):
            ball((x + s * 0.13, y + 0.02, z + 0.17), (0.11, 0.04, 0.17), wing, rot=(0, s * 30, 0))
        ball((x, y - 0.04, z), (0.26, 0.14, 0.18), yellow)
        for dx in (-0.07, 0.09):
            tube([(x + dx, y - 0.04 - math.cos(a) * 0.15, z + math.sin(a) * 0.17) for a in [i * math.pi / 8 for i in range(16)]], 0.028, black, cyclic=True)
        ball((x - 0.27, y - 0.06, z + 0.01), 0.10, black)
        ball((x - 0.31, y - 0.15, z + 0.04), 0.028, mat('#ffffff', 0.3))
    elif kind == 'moon':
        m = mat('#ffe36b', 0.3, metal=0.5, emit=0.35)
        outer = [(x + math.cos(a) * 0.27, y - 0.04, z + math.sin(a) * 0.27) for a in [math.pi * (0.40 + 1.25 * i / 14) for i in range(15)]]
        tube(outer, [0.015] + [0.075] * 13 + [0.015], m)
        pale_star(x + 0.17, y - 0.08, z + 0.10, 0.11, m)
    elif kind == 'clover':
        green, pale = mat('#2fae4c', 0.45, coat=0.4), mat('#8fe09a', 0.5)
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            for d in (-0.26, 0.26):                  # two rounds to a leaf make the heart shape
                ball((x + math.cos(a + d) * 0.21, y - 0.04, z + math.sin(a + d) * 0.21), (0.082, 0.045, 0.082), green, seg=16)
            tube([(x, y - 0.06, z), (x + math.cos(a) * 0.15, y - 0.07, z + math.sin(a) * 0.15)], [0.05, 0.075], green)
            tube([(x, y - 0.14, z), (x + math.cos(a) * 0.17, y - 0.14, z + math.sin(a) * 0.17)], 0.012, pale)
        tube([(x, y - 0.02, z - 0.05), (x + 0.02, y - 0.02, z - 0.24), (x + 0.12, y - 0.02, z - 0.33)], 0.03, green)
    elif kind == 'tie':
        blue = mat('#2f6fe0', 0.4, sheen=0.4)
        for s in (-1, 1):
            lathe([(0.19, 0), (0.05, 0.30), (0, 0.31)], blue, loc=(x + s * 0.32, y, z), rot=(0, -s * 90, 0), scale=(1, 0.45, 1))
            ball((x + s * 0.22, y - 0.09, z), 0.035, mat('#ffffff', 0.4), seg=12)
        ball((x, y - 0.08, z), 0.09, blue)
    elif kind == 'pink':
        pink = mat('#ec3f7c', 0.4, sheen=0.4)
        for s in (-1, 1):
            blob([((x + s * 0.21, y, z + s * 0.07), (0.23, 0.11, 0.18))], pink, voxel=0.02)
        ball((x, y - 0.1, z), 0.11, mat('#ffd35c', 0.35, coat=0.5))
    else:
        for k in range(8):
            a = k * math.pi / 4
            ball((x + math.cos(a) * 0.19, y - 0.04, z + math.sin(a) * 0.19), (0.13, 0.06, 0.13), mat('#ffffff', 0.45), seg=18)
        ball((x, y - 0.1, z), 0.13, mat('#ffc21f', 0.45), seg=20)


def spark(x, y, z, r, col='#fff6a0'):
    m = mat(col, 0.3, emit=2.2)
    tube([(x - r, y, z), (x, y, z), (x + r, y, z)], [0.004, r * 0.28, 0.004], m)
    tube([(x, y, z - r * 1.3), (x, y, z), (x, y, z + r * 1.3)], [0.004, r * 0.28, 0.004], m)


def back(kind):
    if kind == 'dragon':
        rim, gold = mat('#f4bb35', 0.22, metal=1, emit=0.15), mat('#f4bb35', 0.25, metal=1)
        skin = mat('#12b8a8', 0.3, metal=0.4, coat=0.8, emit=0.3, mottle='#7a3fe0', mottle_scale=1.6)
        for s in (-1, 1):
            shoulder, elbow = (s * 0.35, 1.05, 1.30), (s * 1.10, 1.05, 2.55)
            tips = [(s * 1.72, 1.05, 3.05), (s * 1.74, 1.05, 2.05), (s * 1.66, 1.05, 1.15), (s * 1.22, 1.05, 0.55)]
            edge = [elbow] + tips
            verts, faces = [shoulder], []
            for a, b in zip(edge, edge[1:]):
                mid = ((a[0] + b[0]) / 2 - s * 0.20, 1.05, (a[2] + b[2]) / 2 - (0.02 if a == elbow else 0.0))
                verts += [a, mid]
            verts.append(edge[-1])
            for i in range(1, len(verts) - 1):
                faces.append((0, i, i + 1))
            mesh_obj('wing', verts, faces, skin, smooth=False)
            tube([shoulder, elbow, tips[0]], [0.11, 0.09, 0.015], gold)
            for t in tips[1:]:
                tube([elbow, t], [0.055, 0.012], rim)
                ball(t, 0.06, rim)
            spark(s * 1.55, 0.95, 2.55, 0.16, '#9ffcff')
            spark(s * 1.35, 0.95, 1.55, 0.12)
        return
    if kind == 'cape':
        red = mat('#d9302f', 0.55, sheen=0.5)
        nx, nz = 24, 12
        verts, faces = [], []
        for j in range(nz + 1):
            v = j / nz
            for i in range(nx + 1):
                u = i / nx * 2 - 1
                verts.append((u * (0.52 + 0.92 * v), 0.98 + 0.10 * math.sin(u * 9) * v, 1.50 - 1.36 * v - 0.10 * u * u * v))
        for j in range(nz):
            for i in range(nx):
                k = j * (nx + 1) + i
                faces.append((k, k + 1, k + nx + 2, k + nx + 1))
        mesh_obj('cape', verts, faces, red)
        tube([verts[nz * (nx + 1) + i] for i in range(0, nx + 1, 3)], 0.04, mat('#f6c02c', 0.25, metal=1))
    elif kind == 'wings':
        rim = mat('#2c1a63', 0.5)
        upper = mat('#38c6f4', 0.35, coat=0.5, emit=0.12, mottle='#7be3ff', mottle_scale=2.0)
        lower = mat('#c46bf0', 0.35, coat=0.5, emit=0.12, mottle='#f09adf', mottle_scale=2.0)
        for s in (-1, 1):
            butterfly_wing(s, [(0.25, 1.35), (0.55, 1.95), (1.00, 2.42), (1.55, 2.62), (1.70, 2.30), (1.55, 1.78), (1.20, 1.38), (0.70, 1.20)],
                           upper, rim, 1.00, [(1.47, 2.36, 0.085, '#ffffff'), (1.45, 2.02, 0.065, '#ffe36b'), (1.28, 1.68, 0.05, '#ffffff')])
            butterfly_wing(s, [(0.25, 1.15), (0.80, 1.22), (1.35, 1.10), (1.56, 0.76), (1.38, 0.38), (1.02, 0.28), (0.66, 0.55), (0.38, 0.85)],
                           lower, rim, 1.06, [(1.33, 0.72, 0.085, '#ffe36b'), (1.10, 0.50, 0.055, '#ffffff')])


def paws(kind):
    boots = kind == 'boots'
    col = mat('#ffc21f', 0.25, coat=0.8) if boots else mat('#3f86d6', 0.85, sheen=0.5, bump=0.5, bump_scale=34)
    trim = mat('#e4574f', 0.35, coat=0.6) if boots else mat('#fff6e0', 0.85, sheen=0.5)
    cuff = 0.43 if boots else 0.40

    def ring(x, y, z, rx, ry, thick):
        tube([(x + math.cos(a) * rx, y + math.sin(a) * ry, z) for a in [i * math.pi / 12 for i in range(24)]], thick, trim, cyclic=True)

    for s in (-1, 1):
        # front paw: a foot and a short leg of the sock or boot around her leg
        blob([((s * 0.292, -0.605, 0.155), (0.270, 0.330, 0.205)), ((s * 0.285, -0.485, 0.265), (0.232, 0.245, 0.170))],
             col, voxel=0.018, smooth=6)
        lathe([(0.232, 0.22), (0.236, cuff)], col, loc=(s * 0.282, -0.455, 0))
        ring(s * 0.282, -0.455, cuff, 0.240, 0.240, 0.040)
        if not boots:
            ring(s * 0.282, -0.458, cuff - 0.085, 0.240, 0.243, 0.020)
        # hind paw, sticking out at the side
        blob([((s * 0.665, -0.215, 0.155), (0.245, 0.395, 0.200))], col, voxel=0.018, smooth=6)
        ring(s * 0.665, -0.080, 0.300, 0.185, 0.165, 0.032)


def smooth_outline(points, steps=6):
    out, n = [], len(points)
    for i in range(n):
        p0, p1, p2, p3 = (points[(i + k - 1) % n] for k in range(4))
        for j in range(steps):
            t = j / steps
            out.append(tuple(0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
                                    + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3) for k in range(2)))
    return out


def butterfly_wing(side, outline, fill, rim, y, spots):
    """One wing: a coloured sheet with a dark edge, veins running out from her back, and spots."""
    pts = smooth_outline(outline)
    verts = [(side * x, y, z) for x, z in pts]
    mesh_obj('wing', verts, [tuple(range(len(verts)))], fill, False)
    tube([(x, y - 0.015, z) for x, _, z in verts[::2]], 0.045, rim, res=4, cyclic=True)
    root = outline[0]
    for x, z in outline[2:-1]:
        tube([(side * root[0], y - 0.02, root[1]), (side * (root[0] + (x - root[0]) * 0.55), y - 0.02, root[1] + (z - root[1]) * 0.62),
              (side * (root[0] + (x - root[0]) * 0.90), y - 0.02, root[1] + (z - root[1]) * 0.92)], [0.022, 0.016, 0.006], rim, res=6)
    for x, z, r, c in spots:
        ball((side * x, y - 0.04, z), (r, 0.015, r), mat(c, 0.4, emit=0.25), seg=20)


def dress(item):
    """Adds one wearable and returns its objects. None of them hides her collar or name tag."""
    before = set(bpy.data.objects)
    slot, kind = item.split('.')
    import rewards                                        # earned things live in their own file
    if item in rewards.WEARS:
        rewards.WEARS[item]()
        made = set(bpy.data.objects) - before
        for o in made:
            o['worn'] = True
            o['body'] = slot in BODY_ITEMS
        return made
    {'hat': hat, 'glasses': glasses, 'bow': bow, 'back': back, 'paws': paws}[slot](kind)
    made = set(bpy.data.objects) - before
    for o in made:
        o['worn'] = True
        o['body'] = slot in BODY_ITEMS
    return made


def rosy(font=None, collar=True):
    skin, strands, pale, ear_strands = FURS[FUR]
    base = mat(skin[0], 0.75, sheen=0.5)
    belly = mat(skin[1], 0.75, sheen=0.5)
    earm = mat(skin[2], 0.75, sheen=0.5)
    fur_body = [mat(c, 0.55, sheen=0.3) for c in strands]
    fur_pale = [mat(c, 0.55, sheen=0.3) for c in pale]
    fur_ear = [mat(c, 0.55, sheen=0.3) for c in ear_strands]

    body = blob([((0, 0.18, 0.82), (0.62, 0.62, 0.74)), ((0, 0.02, 1.28), (0.45, 0.42, 0.45)),
                 ((-0.44, 0.22, 0.45), (0.36, 0.46, 0.40)), ((0.44, 0.22, 0.45), (0.36, 0.46, 0.40))],
                base, voxel=0.035, smooth=6)
    chest = blob([((0, -0.34, 1.02), (0.36, 0.24, 0.50))], belly, voxel=0.03)
    limbs = []
    for s in (-1, 1):
        limbs.append(blob([((s * 0.27, -0.40, 0.75), (0.17, 0.17, 0.34)), ((s * 0.28, -0.46, 0.42), (0.17, 0.18, 0.30)),
                           ((s * 0.29, -0.58, 0.14), (0.22, 0.27, 0.15))], base, voxel=0.028))
        limbs.append(blob([((s * 0.66, -0.20, 0.14), (0.20, 0.34, 0.15))], base, voxel=0.028))
        for k in (-1, 0, 1):
            tube([(s * 0.29 + k * 0.075, -0.845, 0.17), (s * 0.29 + k * 0.082, -0.85, 0.07)], 0.010, mat('#8a5a2c', 0.8))
    tail = blob([((0.62, 0.45, 0.45), 0.20), ((0.86, 0.38, 0.66), 0.19), ((0.96, 0.30, 0.95), 0.15),
                 ((0.95, 0.24, 1.16), 0.10)], base, voxel=0.03)
    before_head = set(bpy.data.objects)
    head = blob([((0, -0.10, 2.08), (0.76, 0.66, 0.68)), ((-0.34, -0.38, 1.82), (0.36, 0.30, 0.30)),
                 ((0.34, -0.38, 1.82), (0.36, 0.30, 0.30))], base, voxel=0.028, smooth=10)
    muzzle = blob([((-0.14, -0.72, 1.83), (0.23, 0.20, 0.18)), ((0.14, -0.72, 1.83), (0.23, 0.20, 0.18)),
                   ((0, -0.66, 1.74), (0.22, 0.20, 0.16))], belly, voxel=0.02, smooth=6)
    ears = []
    for s in (-1, 1):
        ears.append(blob([((s * 0.64, -0.06, 2.50), (0.20, 0.17, 0.20)), ((s * 0.84, -0.14, 2.24), (0.23, 0.14, 0.32)),
                          ((s * 0.90, -0.22, 1.90), (0.24, 0.12, 0.30))], earm, voxel=0.028, smooth=6))

    if MOOD == 'perk':
        for o in ears:
            o.location = (0, 0, 0.20)

    ball((0, -0.915, 1.915), (0.135, 0.095, 0.092), mat('#3a241c', 0.25, coat=0.8, bump=0.2, bump_scale=70))
    ball((-0.035, -0.995, 1.945), (0.035, 0.015, 0.022), mat('#ffffff', 0.3, emit=0.6))
    tube([(0, -0.93, 1.85), (0, -0.925, 1.76)], 0.011, mat('#4a2a1e', 0.6))
    for s in (-1, 1):
        tube([(0, -0.925, 1.76), (s * 0.09, -0.91, 1.71), (s * 0.19, -0.85, 1.75)], [0.012, 0.012, 0.006], mat('#4a2a1e', 0.6))
    ball((0, -0.87, 1.66 - (0.04 if MOOD == 'happy' else 0)), (0.085 if MOOD != 'happy' else 0.12, 0.05, 0.085 if MOOD != 'happy' else 0.13), mat('#ef7f8c', 0.4, sss=0.04))
    lid_m = mat('#6b4020', 0.6)
    for s in (-1, 1):
        eye(s * 0.31, -0.69, 2.17, 0.17, '#6a3d1c', lid_m, closed=MOOD in ('happy', 'nap'))
        tube([(s * 0.18, -0.72, 2.43), (s * 0.31, -0.77, 2.49), (s * 0.45, -0.66, 2.43)], [0.015, 0.03, 0.015], lid_m)

    def clear_face(p):
        return not (p.y < -0.45 and any(math.hypot(p.x - s * 0.31, p.z - 2.17) < 0.215 for s in (-1, 1))) \
            and not (p.y < -0.80 and abs(p.x) < 0.24 and 1.62 < p.z < 2.02)

    def clear_tag(p):
        return not (p.y < -0.30 and abs(p.x) < 0.40 and 0.60 < p.z < 1.45)

    fur(head, fur_body, 26000, 0.085, 0.0058, keep=clear_face, seed=1)
    fur(muzzle, fur_pale, 5000, 0.050, 0.0045, keep=clear_face, seed=2)
    fur(body, fur_body, 22000, 0.105, 0.0065, keep=clear_tag, seed=3)
    fur(chest, fur_pale, 6000, 0.12, 0.0065, keep=clear_tag, seed=4)
    fur(tail, fur_body, 6000, 0.20, 0.007, flow=(0.5, 0, 0.3), seed=5)
    for i, o in enumerate(limbs):
        fur(o, fur_body, 3200, 0.055, 0.0055, seed=10 + i, keep=clear_tag)
    for i, o in enumerate(ears):
        fur(o, fur_ear, 6500, 0.115, 0.0062, curl=0.45, seed=20 + i)
    for k in range(3):  # little tuft on top
        tube([(0.06 * (k - 1), -0.14, 2.72), (0.10 * (k - 1), -0.20, 2.86), (0.17 * (k - 1) + 0.05, -0.30, 2.92)],
             [0.055, 0.035, 0.006], fur_body[k])

    if ITEM:
        dress(ITEM)
    if MOOD == 'nap':  # head droops to one side
        bpy.context.view_layer.update()
        turn = Matrix.Translation((0, -0.1, 1.55)) @ Matrix.Rotation(math.radians(15), 4, 'Y') @ Matrix.Translation((0, 0.1, -1.55 - 0.12))
        for o in set(bpy.data.objects) - before_head:
            pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
            if not o.get('body') and (max(q.z for q in pts) + min(q.z for q in pts)) / 2 > 1.5:
                o.matrix_world = turn @ o.matrix_world
        bpy.context.view_layer.update()
    if MOOD == 'cover':  # both paws over her eyes
        for s in (-1, 1):
            arm = blob([((s * 0.52, -0.48, 1.45), 0.19), ((s * 0.47, -0.70, 1.68), 0.18), ((s * 0.41, -0.84, 1.91), 0.18),
                        ((s * 0.33, -0.92, 2.15), (0.24, 0.17, 0.22))], base, voxel=0.028, smooth=5)
            fur(arm, fur_body, 2600, 0.055, 0.0055, seed=40 + s)
            for k in (-1, 0, 1):
                tube([(s * 0.33 + k * 0.08, -1.09, 2.30), (s * 0.33 + k * 0.085, -1.11, 2.19)], 0.011, mat('#8a5a2c', 0.8))
    if not collar:
        return
    # gold collar with a paw tag that carries her name
    gold = mat('#f4bb35', 0.22, metal=1)
    pts = [(math.cos(a) * 0.53, -0.04 + math.sin(a) * 0.51, 1.47 + math.sin(a) * 0.07)
           for a in [i * math.pi / 12 for i in range(24)]]
    tube(pts, 0.075, gold, cyclic=True)
    face = mat('#ffd35c', 0.35, metal=0.55)
    ty = -0.80
    tube([(0, -0.56, 1.40), (0, ty, 1.33)], 0.035, gold)
    pad = [((0, ty, 0.99), (0.37, 0.07, 0.27)), ((-0.19, ty, 0.91), (0.19, 0.07, 0.17)),
           ((0.19, ty, 0.91), (0.19, 0.07, 0.17))]
    toes = [((-0.30, ty, 1.26), (0.10, 0.065, 0.12)), ((-0.11, ty, 1.36), (0.10, 0.065, 0.12)),
            ((0.11, ty, 1.36), (0.10, 0.065, 0.12)), ((0.30, ty, 1.26), (0.10, 0.065, 0.12))]
    blob(pad, face, voxel=0.016, smooth=4)
    for loc, rr in toes:
        ball(loc, rr, face)
    text('Rosy', (0, ty - 0.085, 0.975), 0.27, mat('#5a2a12', 0.6), extrude=0.008, font=font)
    if ITEM:
        for o in bpy.data.objects:
            if o.type != 'LIGHT' and not o.get('worn'):
                o.is_holdout = True
