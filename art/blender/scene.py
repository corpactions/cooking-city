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


def wall(theme=''):
    th = THEMES[theme]
    reset(); _mats.clear()
    render_setup(samples=128, transparent=False)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = srgb('#ffdcb8')
    bg.inputs['Strength'].default_value = 0.45
    light('SUN', (-3, -6, 7), 1.7, '#fff0d8', 30)
    light('AREA', (-1.5, 1.6, 3.6), 60, '#ffe9c2', 3.0, (-1.5, 0, 1.0))

    Y = 3.0
    hole = (-4.0, 0.75, 1.25, 4.35)  # window x0, x1, z0, z1
    x0, x1, z0, z1 = hole
    plaster = mat(th['plaster'][0], 0.9, mottle=th['plaster'][1], mottle_scale=0.8, bump=0.3, bump_scale=9)
    for ax0, ax1, az0, az1 in ((-6, x0, -1, 7), (x1, 6, -1, 7), (x0, x1, -1, z0), (x0, x1, z1, 7)):
        box(((ax0 + ax1) / 2, Y + 0.2, (az0 + az1) / 2), (ax1 - ax0, 0.4, az1 - az0), plaster, 0)
    # wooden wainscot
    for i in range(34):
        box((-6 + i * 0.36, Y - 0.04, 0.35), (0.34, 0.1, 1.7), mat(th['wood'][i % 2], 0.55), 0.03)
    box((0, Y - 0.08, 1.20), (12, 0.2, 0.14), mat(th['rail'], 0.45), 0.05)

    # street outside
    def glow(c, e=0.9):
        return mat(c, 1.0, emit=e)
    for i, (c, zz) in enumerate((('#8fd0f5', 4.6), ('#a9dcf8', 3.6), ('#c6e9fb', 2.8), ('#e0f3fc', 2.0))):
        box((-1.6, Y + 2.6, zz), (9, 0.1, 1.05), glow(c, 0.85), 0)
    for cx, cz, r in ((-3.3, 4.0, 0.34), (-2.9, 4.12, 0.46), (-2.45, 4.0, 0.32), (-0.3, 3.7, 0.26), (0.05, 3.8, 0.36)):
        ball((cx, Y + 2.3, cz), (r, 0.05, r * 0.7), glow('#ffffff', 1.0))
    for hx, wd, ht, c, roof in ((-3.6, 1.3, 2.1, '#f7b7a3', '#b65545'), (-2.1, 1.2, 2.55, '#ffe0a0', '#8a5ca8'),
                                (-0.7, 1.35, 1.9, '#b8dcc0', '#3f7f8c'), (0.7, 1.1, 2.4, '#c9c2f0', '#b65545')):
        box((hx, Y + 1.9, ht / 2), (wd, 0.3, ht), glow(c, 0.62), 0.04)
        mesh_obj('roof', [(hx - wd * 0.6, Y + 1.72, ht), (hx + wd * 0.6, Y + 1.72, ht), (hx, Y + 1.72, ht + 0.55)],
                 [(0, 1, 2)], glow(roof, 0.55), False)
        for dx in (-0.26, 0.26):
            for dz in (0.4, 0.95):
                box((hx + dx * wd, Y + 1.72, ht - dz), (0.24, 0.05, 0.32), glow('#fff6cf', 0.9), 0.03)
    for tx in (-2.9, -0.1):
        for dx, dz, r in ((0, 1.75, 0.42), (-0.28, 1.55, 0.3), (0.28, 1.52, 0.3)):
            ball((tx + dx, Y + 1.3, dz), r, glow('#77bf5e', 0.55))

    frame_m = mat('#fdf1da', 0.45)
    cx, cz, ww, hh = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    for loc, size in (((cx, Y - 0.05, z1), (ww + 0.3, 0.28, 0.18)), ((cx, Y - 0.12, z0), (ww + 0.45, 0.45, 0.16)),
                      ((x0, Y - 0.05, cz), (0.18, 0.28, hh)), ((x1, Y - 0.05, cz), (0.18, 0.28, hh)),
                      ((cx, Y, cz), (0.09, 0.1, hh)), ((cx, Y, cz + 0.55), (ww, 0.1, 0.09))):
        box(loc, size, frame_m, 0.04)
    # striped awning
    for i in range(9):
        x = x0 + (i + 0.5) * ww / 9
        c = mat(th['awning'][i % 2], 0.7)
        box((x, Y - 0.35, z1 + 0.28), (ww / 9, 0.55, 0.14), c, 0.03, (24, 0, 0))
        ball((x, Y - 0.62, z1 + 0.12), (ww / 18, 0.06, 0.17), c)
    plant(x0 + 0.55, Y - 0.35, z0 + 0.08, 0.85, 3)

    # chalkboard menu with pictures
    bx, bz = 2.55, 3.55
    box((bx, Y - 0.08, bz), (2.75, 0.14, 2.05), mat('#a9713d', 0.5), 0.07)
    box((bx, Y - 0.17, bz), (2.50, 0.06, 1.80), mat('#2e4a40', 0.85, mottle='#34534a', mottle_scale=2), 0.02)
    chalk = mat('#f6f1e4', 0.9, emit=0.25)
    text('MENU', (bx, Y - 0.23, bz + 0.62), 0.38, chalk, font=FONT)
    for i in range(3):  # pancakes drawn in chalk
        ball((bx - 0.60, Y - 0.22, bz - 0.25 + i * 0.17), (0.42, 0.02, 0.085), mat('#f2bd62', 0.9, emit=0.3))
    ball((bx - 0.60, Y - 0.24, bz + 0.22), (0.11, 0.02, 0.07), mat('#ffe66d', 0.9, emit=0.4))
    tube([(bx + 0.38, Y - 0.23, bz + 0.18), (bx + 0.47, Y - 0.23, bz - 0.38), (bx + 0.82, Y - 0.23, bz - 0.38),
          (bx + 0.91, Y - 0.23, bz + 0.18)], 0.028, chalk, res=1)
    box((bx + 0.645, Y - 0.22, bz - 0.14), (0.36, 0.02, 0.38), mat('#ffd93b', 0.9, emit=0.35), 0.03)
    tube([(bx + 0.66, Y - 0.24, bz), (bx + 0.93, Y - 0.24, bz + 0.40)], 0.03, mat('#ff7b8a', 0.8, emit=0.3))

    # shelf with mugs and jars
    box((2.6, Y - 0.25, 2.05), (2.9, 0.55, 0.11), mat('#7a4526', 0.45), 0.03)
    for i, c in enumerate(('#e4574f', '#4a8fd4', '#f2c94c', '#6fbf8b')):
        mug(1.4 + i * 0.48, Y - 0.3, 2.11, c)
    plant(3.72, Y - 0.35, 2.10, 0.62, 9)
    plant(4.0, Y - 1.0, -0.4, 1.5, 12)

    # hanging lamps and a string of little lights
    for lx in (-1.55, 1.05):
        tube([(lx, 1.6, 6.5), (lx, 1.6, 5.05)], 0.02, mat('#3b2a22', 0.6))
        lathe([(0.52, 0), (0.46, 0.16), (0.24, 0.40), (0.07, 0.48), (0, 0.48)], mat(th['lamp'], 0.3, coat=0.6), loc=(lx, 1.6, 4.62))
        ball((lx, 1.6, 4.66), 0.17, mat('#ffd98a', 0.5, emit=7))
        light('POINT', (lx, 1.4, 4.35), 45, '#ffc877', 0.25)
    for i in range(27):
        x = -4.6 + i * 0.355
        sag = 0.22 * math.sin((i % 9) / 8 * math.pi)
        ball((x, Y - 0.6, 5.35 - sag), 0.055, mat(th['lights'][i % 3], 0.5, emit=5))

    camera_front(7.68, 1040, 1536, 2.6, dist=14.0, fstop=0.32)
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
