"""The two backdrops: the shop wall (soft focus) and the wooden counter and worktop."""
import os, sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import bpy
from lib import *
from lib import _mats

OUT = sys.argv[sys.argv.index('--') + 1]
FONT = r'C:\Windows\Fonts\comicbd.ttf'


def camera_front(width, height_px, width_px, z_mid, dist=None, fstop=None):
    cam = bpy.data.cameras.new('c')
    co = link(bpy.data.objects.new('c', cam))
    if dist:
        cam.lens = 36 * dist / width
        cam.sensor_width = 36
        co.location = (0, -dist, z_mid)
    else:
        cam.type = 'ORTHO'
        cam.ortho_scale = max(width, width * height_px / width_px)
        co.location = (0, -30, z_mid)
    co.rotation_euler = (math.radians(90), 0, 0)
    if fstop:
        cam.dof.use_dof = True
        cam.dof.focus_distance = dist
        cam.dof.aperture_fstop = fstop
    sc = bpy.context.scene
    sc.camera = co
    sc.render.resolution_x = width_px
    sc.render.resolution_y = height_px


def shoot(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('DONE', name)


def plant(x, y, z, s, seed):
    rnd = random.Random(seed)
    lathe([(0, 0), (0.26 * s, 0), (0.36 * s, 0.42 * s), (0.39 * s, 0.50 * s), (0.30 * s, 0.50 * s), (0, 0.44 * s)],
          mat('#c8673f', 0.6), loc=(x, y, z))
    greens = [mat(c, 0.45, sss=0.03) for c in ('#3f8f3c', '#5fae46', '#2f7a44')]
    for i in range(int(46 * s)):
        a, h = rnd.uniform(0, 6.28), rnd.uniform(0.0, 1.0)
        rr = rnd.uniform(0.1, 0.48) * s * (1 - h * 0.4)
        ball((x + math.cos(a) * rr, y + math.sin(a) * rr * 0.6, z + (0.55 + h * 0.65) * s),
             (0.17 * s, 0.035 * s, 0.10 * s), rnd.choice(greens),
             rot=(rnd.uniform(-40, 40), rnd.uniform(-60, 60), rnd.uniform(-60, 60)), seg=14)


def mug(x, y, z, col):
    m = mat(col, 0.2, coat=0.8)
    lathe([(0, 0), (0.15, 0), (0.18, 0.34), (0.15, 0.34), (0, 0.30)], m, loc=(x, y, z))
    tube([(x + 0.16, y, z + 0.27), (x + 0.29, y, z + 0.19), (x + 0.16, y, z + 0.08)], 0.035, m)


# colours of the shop for each decorating theme
THEMES = {
    '': dict(plaster=('#e8a878', '#dd9a6c'), wood=('#8a5230', '#95592f'), rail='#6f3f22', awning=('#e4574f', '#fff1d8'),
             lamp='#2f8f8a', lights=('#ffd36b', '#ffb37a', '#fff0b0'), top=('#8f5128', '#7c4320'), trim='#f4bb35',
             planks=(('#d99a5b', '#c9874a'), ('#d29052', '#c58246'), ('#dfa464', '#cf9052'))),
    'rainbow': dict(plaster=('#c9b4ee', '#bda6e6'), wood=('#e4738a', '#f0905a'), rail='#7b5cc0', awning=('#7b5cc0', '#ffd23a'),
                    lamp='#e4574f', lights=('#ff7b8a', '#7fd6ff', '#b6ff8a'), top=('#7b5cc0', '#6a4bb0'), trim='#ffd23a',
                    planks=(('#f7b267', '#f0a055'), ('#f29ca8', '#e98795'), ('#f9d56e', '#f0c658'))),
    'beach': dict(plaster=('#a9dcea', '#9bd2e2'), wood=('#f3ead6', '#e6d9bd'), rail='#2b7f9e', awning=('#2fa3c9', '#fff8e8'),
                  lamp='#e8a35c', lights=('#fff0b0', '#bff3ff', '#ffd9a0'), top=('#2b7f9e', '#246d89'), trim='#f2d290',
                  planks=(('#e9d3a4', '#dcc28c'), ('#f1e0b8', '#e4cea0'), ('#ddc08a', '#cfae75'))),
    'candy': dict(plaster=('#ffc4e0', '#ffb4d6'), wood=('#8fe3d0', '#ffffff'), rail='#ff6fae', awning=('#ff6fae', '#ffffff'),
                  lamp='#7b5cc0', lights=('#ff9ac8', '#9fe8ff', '#fff29a'), top=('#ff7ab8', '#f566a8'), trim='#ffffff',
                  planks=(('#ffd9ec', '#ffcbe4'), ('#fff0c8', '#ffe6ac'), ('#cdeeff', '#bce6fc'))),
    'space': dict(plaster=('#33356e', '#2a2c60'), wood=('#4a4f9a', '#555aa8'), rail='#9a7cf0', awning=('#3f6fe0', '#e8ecff'),
                  lamp='#36e0b0', lights=('#7ff0ff', '#ff9aef', '#fff6a0'), top=('#2c2f66', '#242758'), trim='#9ae8ff',
                  planks=(('#7a7fc4', '#6c71b6'), ('#878cd0', '#797ec2'), ('#6e73b8', '#6065aa'))),
    'jungle': dict(plaster=('#9fd48a', '#8fca7a'), wood=('#8a5a30', '#96663a'), rail='#4a7a2a', awning=('#3f8a4a', '#ffe08a'),
                   lamp='#e8a03a', lights=('#ffe36b', '#c8ff8a', '#ffc070'), top=('#5a7a2a', '#4e6c22'), trim='#ffd36b',
                   planks=(('#c99a5a', '#b9894a'), ('#bf8f4f', '#af7f40'), ('#d2a566', '#c29556'))),
    'winter': dict(plaster=('#b8d4ee', '#a9c8e4'), wood=('#7a5a48', '#86644f'), rail='#4a6a8a', awning=('#3f86d6', '#ffffff'),
                   lamp='#c8362f', lights=('#ffffff', '#a6d8ff', '#ffe36b'), top=('#5a7a9a', '#4c6c8c'), trim='#eef4fa',
                   planks=(('#d8c0a0', '#c8b090'), ('#ceb696', '#bea686'), ('#e2caaa', '#d2ba9a'))),
    'ocean': dict(plaster=('#8ed0d8', '#7fc4cc'), wood=('#8a6a48', '#96744f'), rail='#1f7a80', awning=('#2a9d9b', '#f6e2a8'),
                  lamp='#f28c28', lights=('#7fe3ff', '#ffffff', '#ffc98a'), top=('#2a7a80', '#226c72'), trim='#f6e2a8',
                  planks=(('#d8b47a', '#c8a46a'), ('#ceaa70', '#be9a60'), ('#e2be84', '#d2ae74'))),
    'farm': dict(plaster=('#f2d48a', '#e8c87c'), wood=('#8a4a30', '#96543a'), rail='#8a2a20', awning=('#d9453f', '#ffffff'),
                 lamp='#4a7a2a', lights=('#ffd36b', '#ffb37a', '#fff0b0'), top=('#a83a30', '#94302a'), trim='#fff6e0',
                 planks=(('#c98a50', '#b97a42'), ('#bf8046', '#af7038'), ('#d2945a', '#c2844a'))),
    'castle': dict(plaster=('#c4b4e4', '#b8a8da'), wood=('#6a4a5a', '#745264'), rail='#4a3a7a', awning=('#7b5cc0', '#ffd36b'),
                   lamp='#c8362f', lights=('#ffe36b', '#d8b4ff', '#ffc98a'), top=('#5a3a7a', '#4e306c'), trim='#f4bb35',
                   planks=(('#b8a090', '#a89080'), ('#ae9686', '#9e8676'), ('#c2aa9a', '#b29a8a'))),
    'sakura': dict(plaster=('#ffc4d8', '#f7b6cc'), wood=('#8a5a50', '#96645a'), rail='#a84a6a', awning=('#ff8fb4', '#fff6fb'),
                   lamp='#3f8a6a', lights=('#ffffff', '#ffc4d8', '#ffe36b'), top=('#a85a70', '#944c62'), trim='#ffe3a6',
                   planks=(('#e2b496', '#d2a486'), ('#d8aa8c', '#c89a7c'), ('#ecbea0', '#dcae90'))),
    'stand': dict(plaster=('#9fd8f0', '#90cfe8'), wood=('#c9975a', '#b9844a'), rail='#8a5a2c', awning=('#ff7a59', '#fff6e0'),
                  lamp='#2fa3c9', lights=('#fff0b0', '#ffd9a0', '#bff3ff'), top=('#c4873f', '#b0752f'), trim='#f2d290',
                  planks=(('#d9ac6c', '#c99a58'), ('#e4bb7c', '#d5a968'), ('#cd9c5c', '#bd8a4a'))),
    'fair': dict(plaster=('#5b4a9a', '#54448e'), wood=('#e4574f', '#fff1d8'), rail='#8a2c3c', awning=('#e4343c', '#ffd23a'),
                 lamp='#36e0b0', lights=('#ffd23a', '#ff7b8a', '#7fd6ff'), top=('#c0283c', '#a81f32'), trim='#ffd23a',
                 planks=(('#b5443c', '#a63a34'), ('#f0d9a8', '#e4ca94'), ('#c25048', '#b4463e'))),
}


# the customers' side of each theme: pale and cool against the warm kitchen
def _air(wall, panel, trim, door, sky, hill, tree='#8fcf8a', cloud='#ffffff'):
    return dict(wall=wall, panel=panel, trim=trim, door=door, sky=sky, hill=hill, tree=tree, cloud=cloud)


SKY = ('#9fd6fb', '#b8e2fc', '#d2eefd', '#e8f7fe')
HILL = ('#b9e2b0', '#a6d9a4')
AIR = {
    '': _air('#b4deee', ('#f2f8fa', '#e6f1f5'), '#4a97b8', '#3f87ad', SKY, HILL),
    'rainbow': _air('#d9ccf6', ('#faf6ff', '#efe8fc'), '#8a6fd0', '#7b5cc0', SKY, HILL),
    'beach': _air('#a5e4dc', ('#fffaf0', '#f6efdf'), '#2aa39a', '#1f9089', SKY, ('#f6e3b0', '#8fd6e8'), '#5fc08a'),
    'candy': _air('#ffd3ea', ('#fff6fb', '#ffeaf5'), '#ff6fae', '#f2579b', ('#f59bd2', '#f9b1dc', '#fbc6e6', '#fedcf0'), ('#a5e6cc', '#f79ac8'), '#ffa8d0'),
    'space': _air('#2b3270', ('#3d4690', '#444d9a'), '#9a7cf0', '#4f5ab8', ('#141a44', '#1b2355', '#242e66', '#2d3877'), ('#4a4f9a', '#5a5fae'), '#36c9a8', '#8f9ae8'),
    'jungle': _air('#bfe6ac', ('#f4f9ea', '#e9f2db'), '#4f8f3a', '#3f7a30', SKY, ('#7fc46a', '#5fae52'), '#4a9a3f'),
    'winter': _air('#cfe2f6', ('#ffffff', '#eef5fc'), '#5f86b8', '#3f6f9e', ('#a9c4ea', '#bdd3f0', '#d2e2f6', '#e8f1fb'), ('#ffffff', '#eef5fc'), '#6fa88a'),
    'ocean': _air('#9fd8e8', ('#f4fcfd', '#e6f6f8'), '#1f8a9a', '#1a7a8a', ('#2f86c0', '#3f9cd0', '#56b4dc', '#7acbe8'), ('#f6e3b0', '#f0d99a'), '#3f9e7a'),
    'farm': _air('#fbe0a8', ('#fff8ea', '#fbefd8'), '#b8473a', '#a83a30', SKY, ('#a6d86a', '#8cc852')),
    'castle': _air('#ddd0f4', ('#f8f4ff', '#eee8fc'), '#6a4fa8', '#5a3f98', ('#b9a0e0', '#c9b4ea', '#dac8f2', '#ecdcf8'), ('#a9d69a', '#8fc684'), '#5fa86a'),
    'sakura': _air('#ffd8e6', ('#fff8fb', '#ffeef4'), '#d96a90', '#c85a80', SKY, ('#c4e6a6', '#aed890'), '#ffa8c8'),
}


def scenery(theme, th, air, Y, x0, x1, z0, z1, glow):
    """What makes each theme's window its own. Detail stays at the sides and along the top, not behind faces."""
    rnd = random.Random(len(theme) + 5)
    back, front = Y + 1.6, Y + 1.0

    def house(x, z, w, h, wall_c, roof_c):
        box((x, back, z + h / 2), (w, 0.2, h), glow(wall_c, 0.72), 0.04)
        mesh_obj('roof', [(x - w * 0.65, back - 0.12, z + h), (x + w * 0.65, back - 0.12, z + h), (x, back - 0.12, z + h + w * 0.45)],
                 [(0, 1, 2)], glow(roof_c, 0.6), False)
        for dx in (-0.2, 0.2):
            box((x + dx * w, back - 0.14, z + h * 0.55), (w * 0.2, 0.05, w * 0.24), glow('#fff6c8', 0.95), 0.02)

    def star(x, z, r, c, y=None):
        ball((x, y or Y + 2.2, z), (r, 0.02, r), glow(c, 1.3))

    if theme == '':
        house(-1.75, 1.6, 0.85, 1.05, '#ffd9c2', '#d9695a')
        house(2.2, 1.6, 0.95, 1.25, '#ffeab0', '#5f86b8')
        for bx, bz in ((-0.7, 3.9), (-0.35, 4.02), (0.9, 4.15)):          # birds
            tube([(bx - 0.14, Y + 2.0, bz + 0.06), (bx, Y + 2.0, bz), (bx + 0.14, Y + 2.0, bz + 0.06)], 0.02, glow('#4a6b88', 0.5))
    elif theme == 'rainbow':
        for i, c in enumerate(('#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa')):
            r = 2.45 - i * 0.14
            tube([(0.2 + r * math.cos(a / 20 * math.pi), Y + 2.1, 2.05 + r * 0.9 * math.sin(a / 20 * math.pi)) for a in range(21)],
                 0.075, glow(c, 0.85))
    elif theme == 'beach':
        box((0.2, Y + 1.85, 1.95), (9, 0.1, 0.9), glow('#4fc3df', 0.75), 0)      # sea
        for i in range(9):
            tube([(-2.4 + i * 0.62, Y + 1.7, 2.1 + 0.12 * (i % 2)), (-2.15 + i * 0.62, Y + 1.7, 2.1 + 0.12 * (i % 2))], 0.022, glow('#ffffff', 0.9))
        box((0.2, Y + 1.6, 1.5), (9, 0.15, 0.55), glow('#f7e2ad', 0.8), 0)       # sand
        star(-1.85, 4.0, 0.34, '#ffd94a')
        for i in range(8):                                                     # umbrella
            a0, a1 = math.pi * i / 8, math.pi * (i + 1) / 8
            mesh_obj('um', [(2.2, front, 3.0), (2.2 + 0.7 * math.cos(a0), front, 2.55 + 0.3 * math.sin(a0)), (2.2 + 0.7 * math.cos(a1), front, 2.55 + 0.3 * math.sin(a1))],
                     [(0, 1, 2)], glow(('#ff6b6b', '#ffffff')[i % 2], 0.75), False)
        tube([(2.2, front, 3.0), (2.2, front, 1.6)], 0.035, glow('#8a6a4a', 0.6))
        mesh_obj('sail', [(-1.5, back, 2.35), (-1.5, back, 3.25), (-0.95, back, 2.35)], [(0, 1, 2)], glow('#ffffff', 0.9), False)
        box((-1.35, back, 2.24), (0.75, 0.1, 0.16), glow('#e4574f', 0.7), 0.06)
    elif theme == 'candy':
        for x, z, r, c in ((-1.95, 3.0, 0.45, '#ff6fae'), (2.3, 3.1, 0.52, '#7bd8c4'), (1.55, 2.45, 0.3, '#ffc23a'), (-1.15, 2.35, 0.26, '#a98cf5')):
            tube([(x, front, z), (x, front, 1.5)], 0.045, glow('#ffffff', 0.85))
            ball((x, front, z), (r, 0.08, r), glow(c, 0.8))
            tube([(x + (r * 0.85) * (t / 40) * math.cos(t / 40 * 14), front - 0.12, z + (r * 0.85) * (t / 40) * math.sin(t / 40 * 14)) for t in range(41)],
                 0.028, glow('#ffffff', 0.9))
        for i in range(60):                                                    # sprinkles in the sky
            x, z = rnd.uniform(-2.4, 2.8), rnd.uniform(3.2, 4.45)
            tube([(x, Y + 2.0, z), (x + rnd.uniform(-0.08, 0.08), Y + 2.0, z + 0.07)], 0.018,
                 glow(rnd.choice(('#ff6fae', '#ffc23a', '#7bd8c4', '#a98cf5')), 0.9))
    elif theme == 'space':
        for i in range(90):
            star(rnd.uniform(-2.5, 2.9), rnd.uniform(1.8, 4.5), rnd.uniform(0.012, 0.035), rnd.choice(('#ffffff', '#fff3a6', '#a6e8ff')))
        ball((-1.65, back, 3.55), (0.52, 0.1, 0.52), glow('#ff9a5c', 0.85))
        tube([(-1.65 + 0.85 * math.cos(a / 30 * 6.283), back - 0.2, 3.55 + 0.2 * math.sin(a / 30 * 6.283) + 0.12 * math.cos(a / 30 * 6.283)) for a in range(31)],
             0.035, glow('#ffe3a6', 0.9))
        ball((2.3, back, 3.9), (0.34, 0.1, 0.34), glow('#dfe6ff', 0.8))
        rx, rz = 1.75, 2.5                                                     # rocket
        ball((rx, front, rz), (0.2, 0.15, 0.48), glow('#f4f6ff', 0.8))
        ball((rx, front - 0.16, rz + 0.12), (0.09, 0.03, 0.09), glow('#36c9e8', 1.0))
        for dx in (-0.22, 0.22):
            mesh_obj('fin', [(rx + dx * 0.6, front, rz - 0.15), (rx + dx * 1.5, front, rz - 0.55), (rx + dx * 0.6, front, rz - 0.42)], [(0, 1, 2)], glow('#e4574f', 0.75), False)
        ball((rx, front, rz - 0.6), (0.09, 0.05, 0.2), glow('#ffb52e', 1.3))
    elif theme == 'jungle':
        for x, z, lean in ((-1.95, 3.35, 0.12), (2.35, 3.55, -0.18)):
            tube([(x + lean * 2, front, 1.5), (x + lean, front, 2.4), (x, front, z)], 0.1, glow('#a9774a', 0.6))
            for k in range(7):
                a = -0.5 + k * 0.67
                ball((x + math.cos(a) * 0.42, front - 0.05 * k, z + math.sin(a) * 0.3), (0.46, 0.04, 0.13), glow(('#3f9e4a', '#58b85a')[k % 2], 0.65),
                     rot=(0, -math.degrees(a) * 0.7, 0))
        for vx in (-2.35, -0.9, 1.1, 2.7):                                      # vines
            pts = [(vx + 0.08 * math.sin(k), Y - 0.45, z1 - k * 0.16) for k in range(rnd.randint(4, 7))]
            tube(pts, 0.022, mat('#3f7a30', 0.7))
            for px, py, pz in pts[1:]:
                ball((px + 0.08, py - 0.03, pz), (0.09, 0.02, 0.055), mat('#5fae46', 0.6), rot=(0, rnd.uniform(-40, 40), 0))
    elif theme == 'winter':
        for i in range(70):
            ball((rnd.uniform(-2.5, 2.9), Y + 0.9, rnd.uniform(1.9, 4.5)), (0.035, 0.01, 0.035), glow('#ffffff', 0.95))
        for x, z, r in ((-1.9, 2.4, 0.55), (2.35, 2.5, 0.62)):
            for k, f in enumerate((1.0, 0.76, 0.52)):
                zz = z + k * r * 0.72
                mesh_obj('pine', [(x - r * f, front, zz), (x + r * f, front, zz), (x, front, zz + r * 1.05)], [(0, 1, 2)], glow('#3f7a5a', 0.6), False)
                ball((x, front - 0.06, zz + r * 0.82), (r * f * 0.34, 0.03, r * 0.13), glow('#ffffff', 0.9))
        house(1.3, 1.75, 0.8, 0.95, '#c8655a', '#5a6f9e')
    elif theme == 'ocean':
        box((0.2, Y + 1.6, 1.6), (9, 0.15, 0.7), glow('#f7e2ad', 0.75), 0)
        for x, z, c, s in ((-1.8, 3.3, '#f28c28', 1), (2.25, 2.8, '#ef7fa0', -1), (-1.2, 2.45, '#ffd23a', 1), (1.7, 4.0, '#8a5cc0', -1), (-2.0, 4.1, '#4cd964', 1)):
            ball((x, front, z), (0.3, 0.04, 0.18), glow(c, 0.85))
            mesh_obj('tail', [(x - 0.24 * s, front, z), (x - 0.5 * s, front, z + 0.18), (x - 0.5 * s, front, z - 0.18)], [(0, 1, 2)], glow(c, 0.85), False)
            ball((x + 0.15 * s, front - 0.08, z + 0.04), (0.035, 0.02, 0.035), glow('#1a1a22', 0.3))
        for x in (-2.3, -1.5, 1.95, 2.7):
            tube([(x + 0.1 * math.sin(k * 1.7), front, 1.6 + k * 0.22) for k in range(6)], 0.06, glow('#3f9e6a', 0.65))
        for i in range(26):
            x, z, r = rnd.uniform(-2.4, 2.8), rnd.uniform(2.6, 4.4), rnd.uniform(0.03, 0.08)
            tube([(x + r * math.cos(a / 10 * 6.283), Y + 1.4, z + r * math.sin(a / 10 * 6.283)) for a in range(11)], 0.008, glow('#ffffff', 0.9))
    elif theme == 'farm':
        house(-1.7, 1.6, 1.1, 0.95, '#d9453f', '#8a2a20')
        for x in (-1.93, -1.47):
            box((x, back - 0.17, 1.9), (0.06, 0.04, 0.55), glow('#fff6e0', 0.9), 0.01)
        star(2.25, 4.0, 0.34, '#ffd94a')
        for i in range(12):
            x = 0.55 + i * 0.2
            box((x, front, 1.95), (0.07, 0.05, 0.55), glow('#fff6e0', 0.85), 0.02)
        box((1.65, front - 0.04, 2.05), (2.35, 0.04, 0.08), glow('#fff6e0', 0.85), 0.02)
        ball((2.0, back, 2.45), (0.45, 0.1, 0.32), glow('#f2c84a', 0.75))
    elif theme == 'castle':
        for x, h in ((-2.05, 1.7), (-1.55, 1.25), (-1.05, 1.55), (2.15, 1.9), (2.65, 1.35)):
            box((x, back, 1.5 + h / 2), (0.42, 0.2, h), glow('#dcd8e4', 0.72), 0.03)
            mesh_obj('cone', [(x - 0.3, back - 0.14, 1.5 + h), (x + 0.3, back - 0.14, 1.5 + h), (x, back - 0.14, 2.05 + h)], [(0, 1, 2)], glow('#d9453f', 0.65), False)
            box((x, back - 0.14, 1.5 + h * 0.65), (0.1, 0.04, 0.22), glow('#5a3f98', 0.6), 0.03)
        for x, z, r in ((-1.3, 4.1, 0.07), (0.2, 4.3, 0.05), (1.6, 4.05, 0.08)):
            star(x, z, r, '#fff3a6')
    elif theme == 'sakura':
        for x, z, lean in ((-1.95, 3.3, 1), (2.35, 3.45, -1)):
            tube([(x - 0.3 * lean, front, 1.5), (x, front, 2.5), (x + 0.15 * lean, front, z)], 0.11, glow('#8a5a48', 0.6))
            for i in range(26):
                a, d = rnd.uniform(0, 6.283), rnd.uniform(0, 0.75)
                ball((x + math.cos(a) * d, front - 0.02 * i, z + math.sin(a) * d * 0.7), (0.24, 0.04, 0.2), glow(rnd.choice(('#ff9fc0', '#ffc4d8', '#f77fa8')), 0.8))
        for i in range(40):
            ball((rnd.uniform(-2.4, 2.8), Y + 0.9, rnd.uniform(1.9, 4.4)), (0.045, 0.01, 0.03), glow('#ffb8d0', 0.9), rot=(0, rnd.uniform(-60, 60), 0))
    # bunting under the awning, and a box of flowers along the sill
    flags = th['lights'] if theme != '' else ('#ff6b6b', '#ffd23a', '#4dabf7', '#69db7c')
    n = 18
    for i in range(n):
        x = x0 + 0.12 + i * (x1 - x0 - 0.24) / (n - 1)
        z = z1 - 0.1 - 0.2 * math.sin(math.pi * (i % 6) / 5)
        mesh_obj('flag', [(x - 0.1, Y - 0.5, z), (x + 0.1, Y - 0.5, z), (x, Y - 0.5, z - 0.22)], [(0, 1, 2)], mat(flags[i % len(flags)], 0.6, emit=0.35), False)
    box(((x0 + x1) / 2, Y - 0.36, z0 - 0.2), (x1 - x0 - 0.5, 0.24, 0.22), mat(air['door'], 0.5), 0.05)
    for i in range(34):
        x = x0 + 0.42 + i * (x1 - x0 - 0.84) / 33
        ball((x, Y - 0.45, z0 - 0.05 + rnd.uniform(-0.02, 0.05)), (0.09, 0.05, 0.06), mat('#4f9e45', 0.6))
        if i % 2 == 0:
            ball((x, Y - 0.52, z0 + 0.04 + rnd.uniform(-0.02, 0.06)), 0.065, mat(flags[i // 2 % len(flags)], 0.5, emit=0.3))


def place(theme):
    """Where the shop moves to as it grows: a stand on the beach, then a stall at the fair. Open air, no door."""
    th = THEMES[theme]
    reset(); _mats.clear()
    render_setup(samples=128, transparent=False)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = srgb('#e8f4ff')
    bg.inputs['Strength'].default_value = 0.38
    light('SUN', (-3, -6, 7), 1.5, '#fffaf0', 30)
    rnd = random.Random(len(theme) * 7)

    def glow(c, e=0.75):
        return mat(c, 1.0, emit=e)
    night = theme == 'fair'
    sky = ('#2b2f6e', '#4a3f8a', '#8a55a0', '#e88a8a') if night else ('#7cc8f8', '#9fd8fb', '#c4e8fd', '#e8f7fe')
    for c, zz, tall in zip(sky, (6.0, 3.7, 2.7, 0.4), (3.6, 1.15, 1.15, 3.7)):
        box((0, 5.6, zz), (20, 0.1, tall), glow(c, 0.66), 0)
    if night:
        for i in range(60):
            ball((rnd.uniform(-5, 5), 5.3, rnd.uniform(3.2, 5.2)), 0.02, glow('#fff6c8', 2.0))
        cx, cz, r = 2.5, 2.7, 1.7                       # the big wheel
        for ring_r in (r, r * 0.55):
            tube([(cx + math.cos(a) * ring_r, 5.0, cz + math.sin(a) * ring_r) for a in [i * math.pi / 20 for i in range(40)]], 0.035, glow('#ffd9f0'), cyclic=True)
        for i in range(10):
            a = i * math.pi / 5
            tube([(cx, 5.0, cz), (cx + math.cos(a) * r, 5.0, cz + math.sin(a) * r)], 0.022, glow('#ffd9f0'))
            box((cx + math.cos(a) * r, 4.9, cz + math.sin(a) * r - 0.12), (0.30, 0.1, 0.24), glow(('#ff6b6b', '#ffd23a', '#4dabf7', '#69db7c')[i % 4]), 0.08)
        for x, wd, h, c in ((-3.0, 1.9, 1.9, '#e4574f'), (-0.7, 1.4, 1.5, '#3f8fd2')):      # tents
            for k in range(6):
                mesh_obj('tent', [(x - wd / 2 + k * wd / 6, 4.6, h), (x - wd / 2 + (k + 1) * wd / 6, 4.6, h), (x, 4.6, h + wd * 0.55)], [(0, 1, 2)],
                         glow(c if k % 2 else '#fff1d8', 0.6), False)
            box((x, 4.7, h / 2), (wd * 0.94, 0.1, h), glow('#8a5a9a', 0.5), 0.02)
        box((0, 3.9, -0.45), (20, 0.2, 3.5), glow('#6a4a6a', 0.45), 0.05)
    else:
        ball((-2.4, 5.2, 4.3), (0.5, 0.05, 0.5), glow('#ffe36b', 1.5))
        for cx, cz, r in ((-0.6, 4.3, 0.34), (-0.25, 4.4, 0.45), (0.15, 4.3, 0.3), (2.9, 4.0, 0.3), (3.25, 4.05, 0.38)):
            ball((cx, 5.0, cz), (r, 0.05, r * 0.62), glow('#ffffff', 0.95))
        box((0, 4.8, 1.75), (16, 0.1, 1.3), glow('#2f9fd0', 0.6), 0)
        for i in range(26):
            box((rnd.uniform(-5, 5), 4.7, rnd.uniform(1.3, 2.3)), (rnd.uniform(0.2, 0.55), 0.02, 0.03), glow('#d8f6ff', 0.9), 0.01)
        mesh_obj('sail', [(1.45, 4.5, 2.35), (2.0, 4.5, 2.35), (1.45, 4.5, 3.05)], [(0, 1, 2)], glow('#ffffff', 0.9), False)
        tube([(1.42, 4.5, 2.3), (1.42, 4.5, 3.1)], 0.03, glow('#8a5a48'))
        box((1.6, 4.5, 2.22), (0.8, 0.1, 0.18), glow('#e4574f'), 0.08)
        box((0, 3.9, -0.45), (20, 0.2, 3.5), glow('#f4dca0', 0.62), 0.05)
        for side in (-1, 1):                             # palms at the edges
            x = side * 3.4
            tube([(x + side * 0.2, 3.2, 0.6), (x, 3.2, 2.2), (x - side * 0.25, 3.2, 3.55)], [0.19, 0.15, 0.11], mat('#a9743f', 0.7, emit=0.25))
            for k in range(7):
                a = math.pi * (k / 6)
                tube([(x - side * 0.25, 3.1, 3.55), (x - side * 0.25 + math.cos(a) * 0.55, 3.05, 3.65 + math.sin(a) * 0.45),
                      (x - side * 0.25 + math.cos(a) * 1.05, 3.0, 3.35 + math.sin(a) * 0.32)], [0.11, 0.15, 0.02], mat('#3f9e58', 0.6, emit=0.3))
            ball((x - side * 0.25, 3.0, 3.42), 0.14, mat('#8a5a30', 0.6, emit=0.2))
    for x in (-3.72, 3.72):                             # the stall: two posts, a striped roof edge and lights
        box((x, 2.2, 2.6), (0.22, 0.22, 5.4), mat(th['wood'][0], 0.5, coat=0.3), 0.06)
    for i in range(16):
        x = -3.8 + (i + 0.5) * 7.6 / 16
        c = mat(th['awning'][i % 2], 0.7, emit=0.2)
        box((x, 2.0, 5.02), (7.6 / 16, 0.3, 0.36), c, 0.03)
        ball((x, 1.86, 4.84), (7.6 / 32, 0.06, 0.17), c)
    for i in range(27):
        x = -4.6 + i * 0.355
        sag = 0.14 * math.sin((i % 9) / 8 * math.pi)
        ball((x, 1.6, 4.55 - sag), 0.055, mat(th['lights'][i % 3], 0.5, emit=4))
    camera_front(7.68, 1040, 1536, 2.6, dist=14.0, fstop=0.28)
    shoot('bg_wall_' + theme)


def wall(theme=''):
    if theme in ('stand', 'fair'):
        return place(theme)
    """The customers' side: pale, cool and calm, so faces and order bubbles stand out from the warm kitchen.
    Picture space is 768 x 520 px = 7.68 x 5.2 units; z = 5.2 is the top."""
    th = THEMES[theme]
    air = AIR[theme]
    reset(); _mats.clear()
    render_setup(samples=128, transparent=False)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = srgb('#e8f4ff')
    bg.inputs['Strength'].default_value = 0.38
    light('SUN', (-3, -6, 7), 1.5, '#fffaf0', 30)

    Y = 3.0
    x0, x1, z0, z1 = hole = (-1.0, 2.95, 1.55, 4.55)          # one shop window, leaving bare wall by the door for a picture
    plaster = mat(air['wall'], 1.0, emit=0.42)              # self-lit, so it is one even colour
    for ax0, ax1, az0, az1 in ((-6, x0, z0, z1), (x1, 6, z0, z1), (-6, 6, -1, z0), (-6, 6, z1, 7)):     # whole strips, so no patches
        box(((ax0 + ax1) / 2, Y + 0.2, (az0 + az1) / 2), (ax1 - ax0, 0.4, az1 - az0), plaster, 0)
    for i in range(34):                                        # pale panelling
        box((-6 + i * 0.36, Y - 0.04, 0.45), (0.345, 0.08, 1.7), mat(air['panel'][i % 2], 0.7), 0.02)
    box((0, Y - 0.08, 1.34), (12, 0.18, 0.12), mat(air['trim'], 0.45), 0.04)

    def glow(c, e=0.9):
        return mat(c, 1.0, emit=e)
    # the street: sky, two soft hills, round trees. No small detail behind faces.
    for c, zz in zip(air['sky'], (4.45, 3.6, 2.75, 1.9)):
        box((0.2, Y + 2.6, zz), (9, 0.1, 0.9), glow(c, 0.62), 0)
    before = set(bpy.data.objects)                              # the view, drawn wide, then drawn in to fit the window
    for cx, cz, r in ((-1.9, 4.05, 0.3), (-1.55, 4.15, 0.4), (-1.15, 4.05, 0.28), (1.5, 3.85, 0.26), (1.85, 3.95, 0.34)) if theme != 'ocean' else ():       # no clouds or trees under the sea
        ball((cx, Y + 2.3, cz), (r, 0.05, r * 0.65), glow(air['cloud'], 0.95))
    for hx, hz, rx, rz, c in ((-1.6, 1.2, 2.6, 1.25, air['hill'][0]), (1.9, 1.1, 2.9, 1.5, air['hill'][1])):
        ball((hx, Y + 1.9, hz), (rx, 0.1, rz), glow(c, 0.75))
    for tx, tz, r in ((-2.1, 2.25, 0.36), (0.25, 2.45, 0.3), (2.45, 2.3, 0.42)) if theme != 'ocean' else ():
        box((tx, Y + 1.5, tz - r - 0.15), (0.09, 0.05, 0.5), glow('#a9805c', 0.6), 0.02)
        ball((tx, Y + 1.45, tz), (r, 0.1, r), glow(air['tree'], 0.7))

    scenery(theme, th, air, Y, -2.55, x1, z0, z1, glow)
    view = bpy.data.objects.new('view', None); bpy.context.scene.collection.objects.link(view)
    for o in set(bpy.data.objects) - before - {view}:
        if o.parent is None:
            o.parent = view
    view.scale.x = 0.76
    view.location.x = (x0 + x1) / 2 - (-2.55 + x1) / 2 * 0.76

    frame_m = mat('#ffffff', 0.45)
    cx, cz, ww, hh = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    for loc, size in (((cx, Y - 0.05, z1), (ww + 0.3, 0.28, 0.16)), ((cx, Y - 0.1, z0), (ww + 0.4, 0.4, 0.14)),
                      ((x0, Y - 0.05, cz), (0.16, 0.28, hh)), ((x1, Y - 0.05, cz), (0.16, 0.28, hh))):
        box(loc, size, frame_m, 0.04)
    for i in range(11):                                        # striped awning
        x = x0 + (i + 0.5) * ww / 11
        c = mat(th['awning'][i % 2], 0.7)
        box((x, Y - 0.3, z1 + 0.2), (ww / 11, 0.5, 0.12), c, 0.03, (24, 0, 0))
        ball((x, Y - 0.56, z1 + 0.06), (ww / 22, 0.06, 0.15), c)

    # the front door at the left, where people come in
    dx = -3.33
    box((dx, Y - 0.1, 2.05), (1.12, 0.14, 4.1), mat(air['door'], 0.4, coat=0.5), 0.06)
    box((dx, Y - 0.19, 2.85), (0.78, 0.06, 1.9), glow(air['sky'][1], 0.85), 0.04)
    box((dx, Y - 0.22, 2.85), (0.07, 0.04, 1.9), frame_m, 0.01)
    box((dx, Y - 0.19, 0.95), (0.78, 0.05, 1.2), mat(air['door'], 0.55), 0.06)
    ball((dx + 0.38, Y - 0.24, 1.75), 0.08, mat('#f4bb35', 0.25, metal=1))
    lathe([(0.16, 0), (0.13, 0.08), (0.08, 0.18), (0, 0.2)], mat('#f4bb35', 0.3, metal=1), loc=(dx, Y - 0.4, 4.22))

    for i in range(27):                                        # string of little lights along the top
        x = -4.6 + i * 0.355
        sag = 0.14 * math.sin((i % 9) / 8 * math.pi)
        ball((x, Y - 0.7, 5.08 - sag), 0.05, mat(th['lights'][i % 3], 0.5, emit=4))

    camera_front(7.68, 1040, 1536, 2.6, dist=14.0, fstop=0.28)
    shoot('bg_wall' + ('_' + theme if theme else ''))


def counter(theme=''):
    th = THEMES[theme]
    reset(); _mats.clear()
    render_setup(samples=96, transparent=True)
    studio(strength=0.5)
    # 7.68 x 5.90 units = 768 x 590 px on screen. z = 5.9 is the top edge.
    top = 5.9
    wood = [mat(c, 0.42, coat=0.15, mottle=d, mottle_scale=1.3, bump=0.12, bump_scale=25)
            for c, d in th['planks']]
    for i in range(8):
        box((0, 0.35, top - 1.0 - i * 0.68), (8.2, 0.3, 0.665), wood[i % 3], 0.035)
    box((0, 0.55, top - 3.55), (8.2, 0.1, 5.9), mat('#8a5028', 0.6), 0)
    box((0, 0.30, top - 0.62), (8.2, 0.4, 0.62), mat('#a5602f', 0.45, mottle='#935326', mottle_scale=1.5), 0.04)
    # serving ledge the customers stand behind
    box((0, -0.15, top - 0.27), (8.2, 1.1, 0.34), mat(th['top'][0], 0.3, coat=0.5, mottle=th['top'][1], mottle_scale=1.5), 0.12)
    box((0, -0.72, top - 0.47), (8.2, 0.12, 0.10), mat(th['trim'], 0.3, metal=1), 0.04)
    camera_front(7.68, 1180, 1536, top - 2.95)
    shoot('counter' + ('_' + theme if theme else ''))


def cushion():
    reset(); _mats.clear()
    render_setup(samples=96, transparent=True)
    studio()
    lathe([(0, 0), (1.25, 0), (1.55, 0.22), (1.45, 0.50), (1.12, 0.56), (0.95, 0.36), (0, 0.32)],
          mat('#3f8fd2', 0.85, sheen=0.5, bump=0.5, bump_scale=40))
    lathe([(0, 0.34), (0.85, 0.34), (0.96, 0.40), (0.8, 0.46), (0, 0.48)], mat('#fff0d2', 0.85, sheen=0.5, bump=0.4, bump_scale=40))
    frame(24, 420, out=os.path.join(OUT, 'cushion.png'))


for job in (sys.argv[sys.argv.index('--') + 2:] or ['wall', 'counter', 'cushion']):
    name, _, theme = job.partition(':')
    if name == 'cushion':
        cushion()
    else:
        {'wall': wall, 'counter': counter}[name](theme)
