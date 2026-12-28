"""A crowd of neighbors: one body shape, mixed and matched. Everyone is original.
Each person is made from a fixed seed, so the same name always gives the same face."""
import math, random
from mathutils import Vector
from lib import *
import characters as ch

SKINS = [('#f9d5bc', '#e8908a'), ('#f1bd98', '#e88a7a'), ('#e6a97c', '#cf745f'), ('#d29365', '#bd6a54'),
         ('#b97d52', '#a8604a'), ('#9a6040', '#8f5142'), ('#7a4a30', '#8a463a'), ('#5c3524', '#7c3d34')]
HAIRS = ['#14100f', '#2a1a12', '#4a2c1a', '#7a3b1e', '#a8622a', '#d9a04a', '#e8c878', '#c2442a', '#8c8a90', '#e8e6e2']
BRIGHT = ['#e8455c', '#f28c28', '#f2c032', '#4caf50', '#2a9d9b', '#3f86d6', '#5a5fc8', '#8a5cc0', '#c65bb0', '#ef7fa0',
          '#2f6f4a', '#26365e', '#9c3d3d', '#57b7d6', '#a8c84a', '#7a6a5a']
EYES = ['#3b2416', '#5b3620', '#2e1c12', '#4f7d8c', '#3f7d4c', '#3f6f8c']
STYLES = ['part', 'bob', 'long', 'puffs', 'ponytail', 'braids', 'buzz', 'curls', 'afro', 'bun', 'swoop', 'pigtails', 'spikes', 'bald']
FLAT = ('part', 'bob', 'long', 'buzz', 'bald')              # hair a hat can sit on without poking through


def hair_of(style, col, rnd):
    hm = mat(col, 0.45, coat=0.1, bump=0.3, bump_scale=30)
    cap = [((0, 0.12, 2.90), (0.85, 0.75, 0.60)), ((0, 0.28, 2.55), (0.79, 0.54, 0.52))]

    def shape(parts, smooth=4):
        blob(parts, hm, voxel=0.028, smooth=smooth)

    def curls(centre, radius, n, size, face=False):
        for _ in range(n):
            d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
            p, big = centre + d * radius, rnd.uniform(size * 0.8, size * 1.15)
            if face and p.y < -0.30 and p.z < 3.08 and abs(p.x) < 0.66:       # keep the eyes and brows clear
                continue
            ball(p, big, hm, seg=10)
        if face:      # the filling behind sits further back, so it cannot show through over the face
            ball(centre + Vector((0, 0.18, 0.10)), radius * 0.86, hm)
        else:
            ball(centre, radius, hm)

    fringe = [((x, -0.50 + abs(x) * 0.14, 3.20 - abs(x) * 0.10), (0.24, 0.20, 0.17)) for x in (-0.46, -0.23, 0, 0.23, 0.46)]
    if style == 'bob':
        shape(cap + [((s * 0.78, -0.02, z), (0.20, 0.42, 0.34)) for s in (-1, 1) for z in (2.60, 2.30)] + fringe)
    elif style == 'long':
        shape(cap + [((s * 0.76, 0.02, z), (0.21, 0.40, 0.36)) for s in (-1, 1) for z in (2.55, 2.20, 1.85)]
              + [((0, 0.40, 2.05), (0.80, 0.34, 0.70)), ((-0.30, -0.44, 3.16), (0.46, 0.24, 0.20)), ((0.38, -0.40, 3.12), (0.34, 0.22, 0.20))])
    elif style == 'ponytail':
        shape(cap + [((-0.20, -0.42, 3.18), (0.52, 0.26, 0.22))])
        blob([((0.82, 0.16, 3.06), 0.24), ((1.04, 0.10, 2.80), 0.24), ((1.12, 0.06, 2.50), 0.20), ((1.10, 0.04, 2.24), 0.13)], hm, voxel=0.025)
        ball((0.80, 0.02, 3.12), 0.12, mat(rnd.choice(BRIGHT), 0.4))
    elif style == 'braids':
        shape(cap + [((-0.34, -0.45, 3.14), (0.42, 0.26, 0.20)), ((0.34, -0.45, 3.14), (0.42, 0.26, 0.20))])
        tie = mat(rnd.choice(BRIGHT), 0.4)
        for s in (-1, 1):
            for i, z in enumerate((2.42, 2.16, 1.90, 1.66, 1.43)):
                ball((s * (0.82 + i * 0.012), -0.16 - i * 0.07, z), (0.16 - i * 0.012, 0.14, 0.16), hm)
            ball((s * 0.87, -0.51, 1.24), (0.10, 0.09, 0.08), tie)
    elif style == 'pigtails':
        shape(cap + fringe)
        tie = mat(rnd.choice(BRIGHT), 0.4)
        for s in (-1, 1):
            blob([((s * 0.94, 0.06, 2.80), 0.27), ((s * 1.10, 0.02, 2.55), 0.22), ((s * 1.14, 0.0, 2.32), 0.15)], hm, voxel=0.025)
            ball((s * 0.82, -0.06, 2.94), 0.11, tie)
    elif style == 'puffs':
        shape(cap)
        for s in (-1, 1):
            curls(Vector((s * 0.72, 0.02, 3.40)), 0.36, 150, 0.085)
    elif style == 'afro':
        curls(Vector((0, 0.32, 3.00)), 0.98, 620, 0.12, face=True)
        for i in range(17):
            a = math.pi * i / 16
            ball((-math.cos(a) * 0.74, -0.44 - math.sin(a) * 0.10, 2.82 + math.sin(a) * 0.46), 0.13, hm, seg=12)
    elif style == 'bun':
        shape(cap + [((-0.34, -0.46, 3.14), (0.42, 0.26, 0.20)), ((0.34, -0.44, 3.17), (0.40, 0.26, 0.18)), ((0, 0.16, 3.62), (0.40, 0.38, 0.32))], 5)
    elif style == 'swoop':
        shape(cap + [((-0.16, -0.38, 3.34), (0.52, 0.32, 0.26)), ((0.26, -0.42, 3.44), (0.34, 0.22, 0.24))])
    elif style == 'spikes':
        shape(cap)
        for i, x in enumerate((-0.55, -0.28, 0, 0.28, 0.55)):
            for y, lift in ((-0.34, 0.0), (0.10, 0.10)):
                z = 3.34 + lift - abs(x) * 0.30
                tube([(x, y, z - 0.12), (x * 1.15, y - 0.05, z + 0.30)], [0.17, 0.02], hm)
    elif style == 'buzz':
        shape([((0, 0.08, 2.88), (0.83, 0.75, 0.57)), ((0, 0.24, 2.60), (0.80, 0.54, 0.48))], 6)
    elif style == 'bald':
        for s in (-1, 1):
            blob([((s * 0.76, 0.06, 2.72), 0.23), ((s * 0.68, 0.34, 2.60), 0.27)], hm, voxel=0.025, smooth=3)


def hat_of(kind, rnd):
    col = rnd.choice(BRIGHT)
    cloth = mat(col, 0.8, sheen=0.4, bump=0.4, bump_scale=55)
    trim = mat(rnd.choice([c for c in BRIGHT if c != col]), 0.6)

    def ring(z, rx, ry, thick, m, y=0.08):
        tube([(math.cos(a) * rx, y + math.sin(a) * ry, z) for a in [i * math.pi / 14 for i in range(28)]], thick, m, cyclic=True)

    if kind == 'beanie':
        lathe([(0.93, 3.10), (0.90, 3.36), (0.72, 3.60), (0.40, 3.74), (0, 3.78)], cloth, loc=(0, 0.08, 0), scale=(1, 0.90, 1))
        ring(3.12, 0.93, 0.84, 0.09, trim)
        ball((0, 0.08, 3.84), 0.17, trim)
    elif kind == 'cap':
        lathe([(0.93, 3.10), (0.88, 3.40), (0.62, 3.62), (0, 3.70)], cloth, loc=(0, 0.08, 0), scale=(1, 0.90, 1))
        ball((0, -0.80, 3.14), (0.55, 0.36, 0.055), cloth, rot=(8, 0, 0))
        ball((0, 0.08, 3.71), 0.08, trim)
    elif kind == 'sunhat':
        straw = mat('#eccb7a', 0.75, bump=0.7, bump_scale=45)
        lathe([(1.32, 3.12), (1.30, 3.18), (0.94, 3.20), (0.86, 3.52), (0.62, 3.70), (0, 3.74)], straw, loc=(0, 0.08, 0), scale=(1, 0.90, 1))
        ring(3.27, 0.93, 0.84, 0.07, cloth)


def extras(sk, kind, rnd):
    col = mat(rnd.choice(BRIGHT), 0.4, coat=0.4)
    if kind == 'headband':
        tube([(math.cos(a) * 0.82, -0.12 - math.sin(a) * 0.30, 2.62 + math.sin(a) * 0.80) for a in [i * math.pi / 16 for i in range(17)]], 0.065, col)
    elif kind == 'bow':
        for s in (-1, 1):
            ball((0.46 + s * 0.17, -0.54, 3.36), (0.19, 0.09, 0.13), col, rot=(0, s * -24, 0))
        ball((0.46, -0.60, 3.36), 0.09, col)
    elif kind == 'flower':
        for k in range(5):
            a = 2 * math.pi * k / 5
            ball((-0.64 + math.cos(a) * 0.12, -0.48, 3.18 + math.sin(a) * 0.12), 0.095, col)
        ball((-0.64, -0.55, 3.18), 0.075, mat('#ffd23a', 0.4))
    elif kind == 'headphones':
        dark = mat('#32343c', 0.4)
        tube([(math.cos(a) * 0.98, 0.0, 2.55 + math.sin(a) * 1.10) for a in [i * math.pi / 16 for i in range(17)]], 0.07, dark)
        for s in (-1, 1):
            ball((s * 0.93, -0.04, 2.48), (0.19, 0.25, 0.29), col)
    elif kind == 'earrings':
        for s in (-1, 1):
            ball((s * 0.84, -0.07, 2.26), 0.07, mat('#f2c94c', 0.2, metal=1))


def outfit(kind, sm, rnd):
    col = rnd.choice(BRIGHT)
    am = mat(col, 0.75, sheen=0.3)
    white = mat('#fbf7f0', 0.7)
    if kind == 'buttons':
        for z in (1.34, 1.02, 0.70):
            ball((0, -0.55, z), 0.065, white)
    elif kind == 'collar':
        for s in (-1, 1):
            ball((s * 0.20, -0.34, 1.67), (0.25, 0.10, 0.10), white, rot=(0, s * 30, 0))
    elif kind == 'stripes':
        # bands that hug the sweater: the body narrows toward the shoulders, so the band follows its width at that height
        for z, rad in ((1.22, 0.778), (0.92, 0.797)):
            pts = []
            for i in range(25):
                a = math.radians(-78 + 156 * i / 24)
                pts.append((rad * math.sin(a), -0.66 * rad * math.cos(a), z))
            tube(pts, [0.012] + [0.05] * 23 + [0.012], am)
    elif kind == 'overalls':
        for s in (-1, 1):
            tube([(s * 0.34, -0.45, 1.62), (s * 0.32, -0.58, 1.05)], 0.07, am)
            ball((s * 0.32, -0.63, 1.08), 0.065, mat('#f2c94c', 0.4))
        box((0, -0.54, 0.62), (0.96, 0.12, 0.90), am, 0.08)
    elif kind == 'necklace':
        tube([(-0.40, -0.18, 1.68), (0, -0.52, 1.40), (0.40, -0.18, 1.68)], 0.04, white)
        ball((0, -0.56, 1.36), 0.095, mat(col, 0.15, coat=1))
    elif kind == 'scarf':
        tube([(math.cos(a) * 0.40, math.sin(a) * 0.36, 1.74) for a in [i * math.pi / 10 for i in range(20)]], 0.14, am, cyclic=True)
        tube([(0.20, -0.40, 1.70), (0.28, -0.62, 1.35), (0.27, -0.64, 1.00)], [0.13, 0.12, 0.11], am)
    elif kind == 'tie':
        ball((0, -0.56, 1.58), (0.09, 0.06, 0.07), am)
        tube([(0, -0.58, 1.52), (0, -0.62, 1.12), (0, -0.62, 0.82)], [0.045, 0.11, 0.02], am)
    elif kind == 'star':
        ch.pale_star(0.30, -0.64, 1.18, 0.20, mat('#ffe36b', 0.35, emit=0.15))
    elif kind == 'pocket':
        box((0, -0.55, 0.62), (0.80, 0.10, 0.42), am, 0.05)


def neighbor(i):
    rnd = random.Random(9000 + i)
    kid = i % 5 in (1, 3)
    skin, blush = SKINS[(i * 3 + i // 8) % len(SKINS)]
    style = STYLES[(i * 5 + i // 14) % len(STYLES)]
    if kid and style == 'bald':
        style = 'buzz'
    old = not kid and i % 9 == 4
    hair = rnd.choice(('#8c8a90', '#e8e6e2')) if old else HAIRS[rnd.randrange(8)]
    shirt = BRIGHT[(i * 7 + 2) % len(BRIGHT)]
    beard = not kid and style in ('part', 'buzz', 'bald', 'swoop', 'curls') and rnd.random() < 0.55
    glasses = rnd.random() < 0.22
    hat = rnd.choice(('beanie', 'cap', 'sunhat')) if style in FLAT and rnd.random() < 0.5 else ''
    extra = '' if hat else rnd.choice(('', '', 'headband', 'bow', 'flower', 'headphones', 'earrings'))
    if extra == 'headband' and style in ('afro', 'spikes', 'swoop', 'bald', 'bun'):
        extra = 'earrings'
    if extra in ('bow', 'flower') and (beard or style in ('afro', 'bald', 'spikes')):
        extra = ''
    if extra == 'headphones' and style in ('afro', 'puffs', 'bun', 'pigtails', 'ponytail'):
        extra = ''
    wear = rnd.choice(('buttons', 'collar', 'stripes', 'overalls', 'necklace', 'scarf', 'tie', 'star', 'pocket', ''))
    if beard and wear in ('scarf', 'necklace', 'collar'):
        wear = 'buttons'
    sk, sm, am = ch.person(skin=skin, blush=blush, hair=hair, style='none', shirt=shirt, iris=rnd.choice(EYES), kid=kid,
                           brow=hair if hair not in ('#e8e6e2', '#e8c878') else '#8a6a4a', glasses=glasses,
                           frame_col=rnd.choice(('#3d3a36', '#d9453f', '#3f86d6', '#7a3f5e')),
                           mouth=rnd.choice(('smile', 'smile', 'open')), moustache=beard and rnd.random() < 0.7,
                           head=(rnd.uniform(0.96, 1.05), rnd.uniform(0.96, 1.04)))
    hair_of(style, hair, rnd)
    if beard:
        ch.beard(hair)
    if hat:
        hat_of(hat, rnd)
    if extra:
        extras(sk, extra, rnd)
    outfit(wear, sm, rnd)
    ch.arms(sk, sm, thick=0.9 if kid else 1.0, hand=0.9 if kid else 1.0)


# ---------- a few animal neighbors ----------
ANIMALS = {
    # fur, muzzle, inner ear, shirt, ears, patches
    'bear': ('#9a6a40', '#e8c89a', '#d9a878', '#3f8a4a', 'round', None),
    'panda': ('#f4f1ec', '#ffffff', '#2a2628', '#e8455c', 'round', '#2a2628'),
    'fox': ('#e2762c', '#fbf0e0', '#3a241c', '#2a9d9b', 'point', None),
    'mouse': ('#b8b2b6', '#ece8ea', '#f2a7b0', '#f2c032', 'big', None),
    'pig': ('#f0a8b0', '#f7c0c6', '#e07f8c', '#3f86d6', 'point', None),
    'koala': ('#9aa0aa', '#d8dce2', '#f2d4da', '#8a5cc0', 'big', None),
    'frog': ('#6cc04a', '#c8e89a', '#6cc04a', '#f28c28', 'none', None),
}


def animal(kind):
    col, pale, inner, shirt, ears, patch = ANIMALS[kind]
    base, light = mat(col, 0.7, sheen=0.4), mat(pale, 0.7, sheen=0.4)
    top = mat(shirt, 0.85, sheen=0.4, bump=0.5, bump_scale=50)
    dark = mat('#2a1c18', 0.4, coat=0.4)
    lathe([(0, 0), (0.72, 0), (0.72, 0.7), (0.56, 1.35), (0.30, 1.75), (0, 1.8)], top, scale=(1, 0.7, 1))
    frog = kind == 'frog'
    head = blob([((0, -0.05, 2.36), (0.82, 0.68, 0.64)), ((-0.40, -0.30, 2.16), (0.38, 0.30, 0.30)),
                 ((0.40, -0.30, 2.16), (0.38, 0.30, 0.30))], base, voxel=0.028, smooth=10)
    if not frog:
        blob([((-0.13, -0.66, 2.12), (0.22, 0.18, 0.17)), ((0.13, -0.66, 2.12), (0.22, 0.18, 0.17))], light, voxel=0.02)
    for s in (-1, 1):
        if ears == 'round':
            ball((s * 0.62, 0.02, 2.94), (0.27, 0.16, 0.27), mat(patch or col, 0.7))
            ball((s * 0.62, -0.13, 2.94), (0.13, 0.05, 0.13), mat(inner, 0.6))
        elif ears == 'big':
            ball((s * 0.80, 0.06, 2.86), (0.42, 0.14, 0.42), base)
            ball((s * 0.80, -0.08, 2.86), (0.28, 0.05, 0.28), mat(inner, 0.6))
        elif ears == 'point':
            lathe([(0.32, 0), (0.20, 0.30), (0.07, 0.52), (0, 0.55)], base, loc=(s * 0.50, 0.02, 2.80), rot=(0, s * 24, 0), scale=(1, 0.55, 1))
            lathe([(0.18, 0), (0.10, 0.24), (0, 0.36)], mat(inner, 0.6), loc=(s * 0.50, -0.16, 2.88), rot=(0, s * 24, 0), scale=(1, 0.3, 1))
        if frog:
            ball((s * 0.40, -0.14, 2.92), 0.34, base)
        if patch:
            ball((s * 0.30, -0.58, 2.44), (0.24, 0.12, 0.28), mat(patch, 0.7), rot=(0, s * 28, 0))
        ey, ez, ex = (-0.44, 2.94, 0.40) if frog else (-0.68 if patch else -0.62, 2.46, 0.29)
        ch.eye(s * ex, ey, ez, 0.17, '#3b2416', dark, lid=0.6 if ch.MOOD == 'impatient' else 0.0, closed=ch.MOOD == 'happy')
        ball((s * 0.50, -0.62, 2.16), (0.13, 0.04, 0.08), mat('#e8807a', 0.6, alpha=0.6), rot=(0, 0, s * 28))
        tube([(s * 0.55, 0, 1.30), (s * 0.80, -0.20, 0.82), (s * 0.45, -0.60, 0.64)], [0.20, 0.17, 0.15], top)
        ball((s * 0.36, -0.66, 0.64), (0.16, 0.13, 0.12), mat(patch, 0.7) if patch else light)
    if kind == 'pig':
        ball((0, -0.84, 2.16), (0.22, 0.10, 0.16), mat('#e88c98', 0.5))
        for s in (-1, 1):
            ball((s * 0.08, -0.94, 2.16), (0.035, 0.02, 0.055), dark)
    elif not frog:
        big = kind == 'koala'
        ball((0, -0.86, 2.20 + (0.05 if big else 0)), (0.17, 0.08, 0.21) if big else (0.10, 0.065, 0.075), dark)
    y, z = (-0.78, 2.12) if frog else (-0.80, 1.98)
    if ch.animal_face(0.40 if frog else 0.29, 3.34 if frog else 2.76, -0.50 if frog else -0.80, z, y):
        pass
    elif ch.MOOD == 'happy':
        ball((0, y + 0.02, z - 0.02), (0.16 if frog else 0.11, 0.05, 0.09), mat('#c4525f', 0.5))
    elif ch.MOOD == 'impatient':
        tube([(-0.14, y, z - 0.04), (0, y - 0.03, z + 0.03), (0.14, y, z - 0.04)], 0.018, dark)
    else:
        wide = 0.32 if frog else 0.15
        tube([(-wide, y + 0.04, z + 0.06), (0, y - 0.02, z - 0.03), (wide, y + 0.04, z + 0.06)], 0.018, dark)

    def clear(p):
        return not (p.y < -0.40 and any(math.hypot(p.x - s * 0.29, p.z - 2.46) < (0.30 if patch else 0.22) for s in (-1, 1))) \
            and not (p.y < -0.66 and abs(p.x) < 0.30 and 1.85 < p.z < 2.34)
    if not frog and kind != 'pig':
        fur(head, [mat(col, 0.55)], 11000, 0.07, 0.0055, keep=clear, seed=51)


# more animal neighbors
ANIMALS.update({
    'tiger': ('#f0962c', '#fff0d8', '#3a241c', '#3f86d6', 'round', None),
    'polar': ('#eef4fa', '#ffffff', '#f2c4cc', '#e8455c', 'round', None),
    'raccoon': ('#8f8a94', '#e8e4ea', '#3a343c', '#4caf50', 'point', '#3a343c'),
    'lion': ('#e8b04a', '#fbe8c0', '#b8702a', '#8a5cc0', 'round', None),
    'hamster': ('#e0a060', '#fff0dc', '#f2a7b0', '#2a9d9b', 'round', None),
    'wolf': ('#8d93a4', '#e6e8ee', '#c8a0a8', '#c65bb0', 'point', None),
    'monkey': ('#8a5a3a', '#f0cda4', '#f0cda4', '#f2c032', 'big', None),
    'deer': ('#c08a52', '#f6e2c0', '#f2b8b0', '#2f6f4a', 'point', None),
})
CROWD = {'n%02d' % i: (lambda i=i: neighbor(i)) for i in range(1, 274)}
CROWD.update({k: (lambda k=k: animal(k)) for k in ANIMALS})
