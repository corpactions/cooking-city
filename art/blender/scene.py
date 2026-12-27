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


def wall(theme=''):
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
    for cx, cz, r in ((-1.9, 4.05, 0.3), (-1.55, 4.15, 0.4), (-1.15, 4.05, 0.28), (1.5, 3.85, 0.26), (1.85, 3.95, 0.34)):
        ball((cx, Y + 2.3, cz), (r, 0.05, r * 0.65), glow(air['cloud'], 0.95))
    for hx, hz, rx, rz, c in ((-1.6, 1.2, 2.6, 1.25, air['hill'][0]), (1.9, 1.1, 2.9, 1.5, air['hill'][1])):
        ball((hx, Y + 1.9, hz), (rx, 0.1, rz), glow(c, 0.75))
    for tx, tz, r in ((-2.1, 2.25, 0.36), (0.25, 2.45, 0.3), (2.45, 2.3, 0.42)):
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
