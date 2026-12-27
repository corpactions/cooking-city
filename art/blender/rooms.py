"""The thirteen clean shop rooms and their marble counters, one look per theme.
  blender -b -P rooms.py -- <outdir> [theme...]
Rooms (768 x 520) are softened by tools/build.py; the game never shows them sharp."""
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
ARGS = sys.argv[sys.argv.index('--') + 1:]
keep = sys.argv
room = {'__file__': os.path.join(HERE, 'room.py'), '__name__': 'room'}
exec(open(os.path.join(HERE, 'room.py'), encoding='utf-8').read().split("ROOMS = {")[0], room)
one = {'__file__': os.path.join(HERE, 'onestage.py'), '__name__': 'one'}
sys.argv = keep[:keep.index('--') + 1] + [ARGS[0], 'none_at_all']
exec(open(os.path.join(HERE, 'onestage.py'), encoding='utf-8').read().split("args = argv[argv.index('--') + 1:]")[0], one)
sys.argv = keep
import bpy
from lib import *
import food

Z, X, start, shoot, shell, view, frame, outline = (room[k] for k in ('Z', 'X', 'start', 'shoot', 'shell', 'view', 'frame', 'outline'))

# wall, lower wall, window frame, sky top, sky bottom, hills, marble (stone, cloud, vein)
T = {
    'cozy':    ('#c4e4d6', '#e9f5ec', '#ffffff', '#9fd4ee', '#fff3d6', '#b9dfae', ('#f1f3f5', '#d3d9e0', '#a3adb9')),
    'rainbow': ('#dccdf6', '#f3ecfc', '#ffffff', '#b9dcf7', '#fff6dc', '#c7e8b4', ('#f5f1fb', '#ddd3f0', '#b4a4d6')),
    'beach':   ('#bfe6ee', '#f6edd8', '#ffffff', '#8fd2ee', '#fff0cc', '#7fc9dc', ('#f6f0e4', '#e2d6bc', '#c0ac84')),
    'candy':   ('#ffcfe6', '#fff0f7', '#ffffff', '#bfe4fb', '#ffe9f5', '#ff9ccb', ('#fdf2f7', '#f7d6e6', '#e29abb')),
    'space':   ('#474a86', '#6a6ea8', '#c9c4ff', '#1f2154', '#4a3f8c', '#2e2a66', ('#e6e6f6', '#c4c4e4', '#8f8cc0')),
    'jungle':  ('#c6e6b8', '#eaf5e2', '#fdf6e0', '#bfe8d8', '#f4f8d0', '#6fb86a', ('#eef3ea', '#d2dfc8', '#93ab84')),
    'winter':  ('#c9ddf2', '#eef4fb', '#ffffff', '#8fbce8', '#dceeff', '#ffffff', ('#f2f6fb', '#d8e4f2', '#9fb6d4')),
    'ocean':   ('#a9dde0', '#e0f4f4', '#f6e8bc', '#3f9fc8', '#a8e4e4', '#5fc0c4', ('#ebf6f6', '#cae6e8', '#82bcc0')),
    'farm':    ('#f7e2a6', '#fff5da', '#ffffff', '#aadcf2', '#fff2c8', '#b6d478', ('#f8f2e4', '#eadfc4', '#c4aa7c')),
    'castle':  ('#d3c9ea', '#efeaf8', '#fff3d0', '#b7c8f2', '#ffe9f2', '#b0a2d8', ('#f0eef6', '#d6d0e6', '#a197bc')),
    'sakura':  ('#ffd3e0', '#fff0f4', '#ffffff', '#a6d4f4', '#ffe8ee', '#ff9fc0', ('#fbf2f2', '#f3dadc', '#d69ca6')),
    'stand':   ('#f2dcae', '#fbefd2', '#c99a5f', '#7ecdee', '#e8f8ff', '#57b6d4', ('#f7f1e6', '#e6dabf', '#c2a97f')),
    'fair':    ('#6a579f', '#8c77bd', '#ffd66b', '#201c50', '#5a3f86', '#382c6a', ('#efeaf4', '#d9cfe8', '#a892c4')),
}


def glow(c, e=0.75):
    """A flat colour that the lights cannot bleach: what is out of the window looks as painted."""
    k = 'flat%s%.2f' % (c, e)
    if k not in bpy.data.materials:
        m = bpy.data.materials.new(k); m.use_nodes = True; nt = m.node_tree
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = srgb(c); em.inputs['Strength'].default_value = min(1.15, 0.45 + e * 0.75)
        nt.links.new(em.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return bpy.data.materials[k]


def disc(x, y, z, r, c, e=0.75, squash=1.0):
    ball((x, y, z), (r, 0.03, r * squash), glow(c, e))


def scenery(theme, cx, wide):
    """A few big, simple shapes in a window. Nothing small: it is blurred behind faces."""
    rnd = random.Random(sum(map(ord, theme)) + int(cx * 10))
    y, z = 2.78, Z(270)
    hw = wide / 2 - 0.25
    if theme in ('space', 'fair'):
        for _ in range(int(wide * 9)):
            disc(cx + rnd.uniform(-hw, hw), y, Z(rnd.uniform(195, 300)), rnd.uniform(0.018, 0.035), '#fff4b0', 2.0)
    if theme == 'space':
        disc(cx - 0.25, y - 0.03, Z(245), 0.28, '#ff9a5c'); tube([(cx - 0.72, y - 0.1, Z(256)), (cx + 0.22, y - 0.1, Z(234))], 0.035, glow('#ffe0a0'))
    if theme == 'fair':
        for k in range(10):
            a = k * math.pi / 5
            tube([(cx, y, Z(300)), (cx + math.cos(a) * 0.6, y, Z(300) + math.sin(a) * 0.6)], 0.02, glow('#ffd66b'))
            disc(cx + math.cos(a) * 0.6, y - 0.03, Z(300) + math.sin(a) * 0.6, 0.085, ('#ff5f87', '#4dd0ff', '#ffe36b', '#7be38a')[k % 4], 1.4)
    if theme == 'rainbow':
        for i, c in enumerate(('#ff7b8a', '#ffb86b', '#ffe36b', '#9fe08a', '#7fc4f4', '#b79cf0')):
            r = 0.85 - i * 0.09
            tube([(cx + math.cos(math.pi * k / 16) * r, y - 0.01 * i, Z(345) + math.sin(math.pi * k / 16) * r) for k in range(17)], 0.047, glow(c))
    if theme in ('beach', 'stand', 'farm', 'ocean') and theme != 'ocean':
        disc(cx + hw * 0.55, y, Z(225), 0.22, '#ffd04a', 1.1)
    if theme in ('beach', 'stand'):
        box((cx, y + 0.01, Z(318)), (wide - 0.1, 0.04, 0.42), glow('#4fb4d8'), 0.02)
        box((cx, y, Z(345)), (wide - 0.1, 0.04, 0.24), glow('#f4dfa8'), 0.02)
    if theme == 'candy':
        for x, h, c in ((-0.55, 250, '#ff7ab8'), (0.05, 280, '#7fd6c0'), (0.55, 240, '#ffd04a')):
            box((cx + x, y, Z((h + 350) / 2)), (0.07, 0.04, (350 - h) / 100), glow('#ffffff'), 0.02)
            disc(cx + x, y - 0.03, Z(h), 0.25, c); disc(cx + x, y - 0.06, Z(h), 0.13, '#ffffff')
    if theme == 'jungle':
        for _ in range(14):
            side = rnd.choice((-1, 1))
            ball((cx + side * rnd.uniform(hw * 0.55, hw), y, Z(rnd.uniform(215, 345))), (0.34, 0.03, 0.12), glow(rnd.choice(('#4f9f4a', '#6fbe5c', '#3f8a52')), 0.7),
                 rot=(0, rnd.uniform(-60, 60), 0))
    if theme == 'winter':
        for x in (-hw * 0.6, hw * 0.45):
            for k, r in enumerate((0.34, 0.27, 0.19)):
                lathe([(0, 0), (r, 0), (0, r * 1.25)], glow('#4f8a7a', 0.6), loc=(cx + x, y, Z(345) + k * 0.20), scale=(1, 0.15, 1))
        for _ in range(26):
            disc(cx + rnd.uniform(-hw, hw), y - 0.1, Z(rnd.uniform(195, 320)), 0.032, '#ffffff', 1.1)
    if theme == 'ocean':
        for x, h, c, s in ((-0.45, 250, '#ffb347', 1), (0.40, 300, '#ff6f91', -1), (0.20, 225, '#ffe36b', 1)):
            ball((cx + x, y, Z(h)), (0.20, 0.03, 0.12), glow(c))
            mesh_obj('tail', [(cx + x - s * 0.17, y, Z(h)), (cx + x - s * 0.34, y, Z(h) + 0.11), (cx + x - s * 0.34, y, Z(h) - 0.11)], [(0, 1, 2)], glow(c), smooth=False)
        for _ in range(9):
            disc(cx + rnd.uniform(-hw, hw), y, Z(rnd.uniform(195, 320)), rnd.uniform(0.03, 0.06), '#e8fbff', 0.9)
    if theme == 'farm':
        box((cx - 0.35, y, Z(320)), (0.62, 0.04, 0.46), glow('#d9584c', 0.7), 0.02)
        mesh_obj('roof', [(cx - 0.74, y - 0.03, Z(297)), (cx + 0.04, y - 0.03, Z(297)), (cx - 0.35, y - 0.03, Z(268))], [(0, 1, 2)], glow('#a03c34'), smooth=False)
        box((cx - 0.35, y - 0.04, Z(330)), (0.18, 0.03, 0.26), glow('#fff2d8'), 0.01)
    if theme == 'castle':
        for x, h in ((-0.45, 280), (0.0, 250), (0.45, 290)):
            box((cx + x, y, Z((h + 350) / 2)), (0.30, 0.04, (350 - h) / 100), glow('#cbb8e4', 0.6), 0.02)
            mesh_obj('spire', [(cx + x - 0.19, y - 0.03, Z(h)), (cx + x + 0.19, y - 0.03, Z(h)), (cx + x, y - 0.03, Z(h - 36))], [(0, 1, 2)], glow('#8a6fc0'), smooth=False)
    if theme == 'sakura':
        tube([(cx - hw - 0.2, y, Z(215)), (cx - 0.2, y, Z(245)), (cx + 0.35, y, Z(232))], [0.06, 0.035, 0.012], glow('#8a5a50', 0.6))
        for _ in range(30):
            t = rnd.random()
            disc(cx - hw + t * (hw * 1.5) + rnd.uniform(-.1, .1), y - 0.04, Z(rnd.uniform(212, 262)), rnd.uniform(0.05, 0.09), rnd.choice(('#ff9fc0', '#ffc4d8', '#ffffff')), 0.85)


def make(theme):
    wall, low, trim, top, bottom, hill, _ = T[theme]
    start(False); shell(wall, low, trim)

    def sky(cx, w, z0, h, r):
        pts = outline(cx, z0, w, h, r, 2.82)
        mesh_obj('view', pts, [tuple(range(len(pts)))], glow(bottom, 0.55), smooth=False)
        for i in range(6):                                  # the sky deepens upward in soft bands
            za = z0 + h * (0.22 + i * 0.13)
            k = (i + 1) / 6
            mix = '#%02x%02x%02x' % tuple(round(int(bottom[j:j + 2], 16) * (1 - k) + int(top[j:j + 2], 16) * k) for j in (1, 3, 5))
            band = [p for p in pts if p[2] >= za]
            if len(band) > 2:
                x0, x1 = min(p[0] for p in band), max(p[0] for p in band)
                band = [(x0, 2.815 - i * 0.001, za), (x1, 2.815 - i * 0.001, za)] + [(p[0], 2.815 - i * 0.001, p[2]) for p in band]
                mesh_obj('band', band, [tuple(range(len(band)))], glow(mix, 0.55), smooth=False)
        if theme not in ('space', 'fair', 'ocean'):
            for dx, rr in ((-0.25, 0.20), (0.0, 0.28), (0.26, 0.18)):
                ball((cx - w * 0.16 + dx, 2.80, Z(232)), (rr, 0.02, rr * 0.55), glow('#ffffff', 0.8))
        if theme not in ('space', 'ocean', 'beach', 'stand', 'rainbow'):
            for dx, rx, rz in ((-w * 0.22, w * 0.34, 0.40), (w * 0.22, w * 0.36, 0.52)):
                hump = [(max(cx - w / 2, min(cx + w / 2, cx + dx + math.cos(math.pi * k / 20) * rx)), 2.79 - 0.001 * (dx > 0), z0 + math.sin(math.pi * k / 20) * rz) for k in range(21)]
                mesh_obj('hill', hump, [tuple(range(len(hump)))], glow(hill, 0.6), smooth=False)
        scenery(theme, cx, w)

    if theme in ('stand', 'fair', 'beach', 'ocean'):                    # one wide window
        sky(0, 7.1, Z(362), 1.80, 0.30); frame(0, 7.1, Z(362), 1.80, 0.30, 2.70, mat(trim, 0.6), 2)
    else:
        for cx in (X(192), X(576)):
            sky(cx, 2.1, Z(350), 1.68, 1.05); frame(cx, 2.1, Z(350), 1.68, 1.05, 2.70, mat(trim, 0.6))
    shoot('room_' + theme)


def counter(theme):
    stone, cloud, vein = T[theme][6]
    plain = one['marble_mat']
    one['marble_mat'] = lambda *a: plain(stone, cloud, vein)
    one['PARTS']['worktop_' + theme] = (one['worktop'], 1)
    one['render']('worktop_' + theme, ARGS[0])
    one['marble_mat'] = plain


for theme in ARGS[1:] or list(T):
    make(theme)
    counter(theme)
