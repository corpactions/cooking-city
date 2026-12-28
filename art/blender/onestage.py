"""The one-screen kitchen. One footprint per kind of tool; what goes in decides what closes over it.
  blender -b -P onestage.py -- <outdir> [names...]
Pieces have no floor shadow of their own: the game lays one soft shadow under each, so nothing gets a boxy edge."""
import json, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
argv = sys.argv
sys.argv = argv[:argv.index('--') + 1] + [argv[argv.index('--') + 1], 'plate_none']
ns = {'__file__': os.path.join(HERE, 'stage_parts.py'), '__name__': 'parts'}
exec(open(os.path.join(HERE, 'stage_parts.py'), encoding='utf-8').read().split("args = sys.argv")[0], ns)
import bpy
from mathutils import Matrix, Vector
from lib import *
from lib import _mats
import food, more, extra2, sweets, characters
UP, FWD, E, PX, SHARP = ns['UP'], ns['FWD'], ns['E'], ns['PX'], 3

RED, STEEL, MINT = '#d94f45', '#d9dee6', '#57b8a6'


def steel(): return mat(STEEL, 0.2, metal=1)
def glassy(a=0.16): return mat('#e6f5ff', 0.03, coat=1, alpha=a)


# ---------- marble ----------
def marble_mat(base='#f1f3f5', soft='#d3d9e0', vein='#a3adb9'):
    """Quiet marble: broad pale clouds and a few long veins that run one way and fade in and out."""
    m = bpy.data.materials.new('marble'); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.75
    b.inputs['Specular IOR Level'].default_value = 0.1
    co = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (0, 0, math.radians(-32)); mp.inputs['Scale'].default_value = (0.32, 1.0, 1.0)
    nt.links.new(co.outputs['Object'], mp.inputs['Vector'])
    def noise_(s, detail, shift, vec=mp):
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Distortion'].default_value = s, detail, 0.25
        v = nt.nodes.new('ShaderNodeVectorMath'); v.inputs[1].default_value = (shift, shift * 0.7, shift)
        nt.links.new(vec.outputs[0], v.inputs[0]); nt.links.new(v.outputs[0], n.inputs['Vector'])
        return n.outputs['Fac']
    def ramp(fac, lo, hi, a=0.0, z=1.0):
        r = nt.nodes.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'
        for k, v in (('From Min', lo), ('From Max', hi), ('To Min', a), ('To Max', z)): r.inputs[k].default_value = v
        nt.links.new(fac, r.inputs['Value']); return r.outputs['Result']
    def math_(op, x, y):
        k = nt.nodes.new('ShaderNodeMath'); k.operation = op
        for i, v in enumerate((x, y)):
            if isinstance(v, (int, float)): k.inputs[i].default_value = v
            elif v is not None: nt.links.new(v, k.inputs[i])
        return k.outputs[0]
    def mix(fac, a, colour):
        x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; nt.links.new(fac, x.inputs['Factor'])
        if isinstance(a, tuple): x.inputs[6].default_value = a
        else: nt.links.new(a, x.inputs[6])
        x.inputs[7].default_value = srgb(colour); return x.outputs[2]
    line = lambda fac, w: ramp(math_('ABSOLUTE', math_('SUBTRACT', fac, 0.5), None), 0, w, 1, 0)
    c = mix(math_('MULTIPLY', ramp(noise_(0.30, 2, 3), 0.42, 0.68), 0.75), srgb(base), soft)
    fade = ramp(noise_(0.35, 1, 11), 0.46, 0.62)
    c = mix(math_('MULTIPLY', math_('MULTIPLY', line(noise_(0.30, 3.5, 21), 0.035), fade), 0.45), c, vein)
    c = mix(math_('MULTIPLY', math_('MULTIPLY', line(noise_(0.30, 3.5, 21), 0.006), fade), 0.7), c, vein)
    nt.links.new(c, b.inputs['Base Color'])
    return m


def worktop():
    """The whole counter in one picture: just the stone and a brass rail along the back."""
    for o in list(bpy.data.objects):                     # its own flat, even light: no glare and no yellow
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value, bg.inputs['Strength'].default_value = srgb('#fdfaf7'), 0.80
    light('SUN', (-4, -3, 9), 1.0, '#fff8ee', 30)
    brass = mat('#cfa552', 0.35, metal=0.7)
    y = lambda px: -(px - 758) / (PX * math.sin(E))      # screen height to depth on the counter
    box((0, 0, -0.5), (22, 24, 1.0), marble_mat(), 0)
    box((0, y(492) + 0.12, 0.10), (22, 0.24, 0.20), brass, 0.05)


# ---------- the cooker: one base, and whatever the food needs closes over it ----------
def raw_batter():
    lathe([(0, 0), (0.93, 0), (1.0, 0.05), (0.92, 0.12), (0.5, 0.14), (0, 0.145)], mat('#ffdc94', 0.5, coat=0.15), wobble=0.05, seed=3)
    rnd = random.Random(9)
    for i in range(16):
        a, k, r = i * 2.4, 0.78 * math.sqrt((i + 0.5) / 16), rnd.uniform(0.045, 0.085)
        ball((math.cos(a) * k, math.sin(a) * k, 0.135), (r, r, 0.03), mat('#fff0c4', 0.35, coat=0.4), seg=16)


def cooker(state):
    def build():
        body = mat(RED, 0.25, coat=0.8)
        lathe([(0, 0), (1.22, 0), (1.30, 0.08), (1.30, 0.30), (1.24, 0.38), (1.16, 0.38), (1.10, 0.20), (0, 0.20)], body)
        lathe([(1.23, 0.37), (1.25, 0.42), (1.17, 0.45), (1.12, 0.42)], steel())
        iron = mat('#3a3e46', 0.38, metal=0.7)
        lathe([(0, 0.34), (1.05, 0.34), (1.15, 0.43)], iron)
        ball((0, -1.28, 0.19), (0.16, 0.07, 0.10), mat('#fff6e6', 0.25, coat=0.6))
        def grid(z, r, m, w=0.07):
            for i in range(5):
                p = (i - 2) * 0.36 * r
                h = math.sqrt((0.98 * r) ** 2 - p * p)
                box((p, 0, z), (w, h * 2, 0.07), m, 0.025); box((0, p, z), (h * 2, w, 0.07), m, 0.025)
        def up(make, z, s=1.0):
            sweets._at(make, 0, 0, z, s)
        if state == 'raw': up(raw_batter, 0.35, 0.96)
        if state == 'pancake': up(lambda: food.pancake(0, 1.0, 1), 0.35, 0.96)
        if state == 'waffle_shut':
            lathe([(1.22, 0.44), (1.27, 0.50), (1.22, 0.57)], steel())
            lathe([(0, 0.92), (0.55, 0.90), (0.98, 0.78), (1.20, 0.58), (1.20, 0.46), (0, 0.46)], body)
            grid(0.90, 0.60, mat('#ffd98a', 0.35, coat=0.4), 0.09)
            tube([(-0.30, -1.08, 0.66), (-0.30, -1.42, 0.62), (0.30, -1.42, 0.62), (0.30, -1.08, 0.66)], 0.085, iron)
        if state == 'waffle':
            grid(0.38, 1.0, mat('#565c66', 0.4, metal=0.7))
            up(lambda: more.waffle(0, 0.90), 0.40)
        if state in ('muffin_bake', 'muffin'):
            lathe([(0, 0.36), (0.62, 0.36), (0.70, 0.52), (0.64, 0.52)], steel())
            up(lambda: sweets.muffin(0, 0, 0, 1.25), 0.38)
        if state == 'muffin_bake':
            lathe([(0, 0.37), (1.02, 0.37)], mat('#d9651f', 0.6, emit=0.35))
            lathe([(1.16, 0.44), (1.24, 0.50), (1.16, 0.58)], steel())
            lathe([(1.16, 0.52), (1.13, 0.92), (0.94, 1.38), (0.56, 1.66), (0, 1.76)], glassy(0.17))
            food.ring(0, 0, 1.70, 0.24, 0.05, steel())
            ball((0, 0, 1.86), 0.17, mat(RED, 0.25, coat=0.8))
    return build


# ---------- the cup: one glass on one base; a drink, or a lid that blends ----------
DRINK = {'juice': ('#ff9a1a', '#ffb94a'), 'cocoa': ('#6e3b1c', '#8a5230'), 'milk': ('#fff4e2', '#fffaf0'),
         'berry': ('#f2557f', '#ff86a4'), 'purple': ('#8d4fc4', '#b07fe0'), 'banana': ('#ffd95c', '#ffe68e')}


def tumbler(drink=None, level=0.9):
    r = lambda z: 0.52 + 0.18 * z / 1.65
    lathe([(0, 0.02), (0.52, 0.02), (0.70, 1.65)], glassy())
    food.ring(0, 0, 1.65, 0.70, 0.035, mat('#f4fbff', 0.05, coat=1))
    if drink:
        a, b = DRINK[drink]
        z = 0.10 + 1.42 * level
        lathe([(0, 0.08), (0.49, 0.08), (r(z) - 0.03, z), (0, z)], mat(a, 0.2, coat=0.6, emit=0.12))
        lathe([(0, z + 0.004), (r(z) - 0.035, z + 0.004)], mat(b, 0.3, emit=0.1))
        return z


def stripes(x0, z0, x1, z1):
    a, b = Vector((x0, 0.05, z0)), Vector((x1, 0.05, z1))
    for i in range(7):
        tube([tuple(a.lerp(b, i / 7)), tuple(a.lerp(b, (i + 1) / 7))], 0.065, mat(RED if i % 2 else '#fffaf0', 0.3, coat=0.5))


def scoop(x, y, z, r, flavor):
    m = mat(sweets.CREAM[flavor], 0.55, sss=0.05, bump=0.3, bump_scale=14)
    skirt = [((x + math.cos(i * 0.9) * r * 0.86, y + math.sin(i * 0.9) * r * 0.86, z + r * 0.22), r * 0.26) for i in range(7)]
    blob([((x, y, z + r * 0.70), (r, r, r * 0.92))] + skirt, m, voxel=0.025, smooth=4)


def cup(state):
    def build():
        base = mat(MINT, 0.3, coat=0.7)
        lathe([(0, 0), (0.92, 0), (0.98, 0.08), (0.94, 0.24), (0.78, 0.30), (0, 0.30)], base)
        lathe([(0.76, 0.29), (0.78, 0.33), (0.70, 0.35)], steel())
        ball((0, -0.94, 0.16), (0.13, 0.06, 0.08), mat('#fff6e6', 0.25, coat=0.6))
        def body():
            if state == 'empty': tumbler()
            elif state == 'blend':
                tumbler('berry', 0.82)
                rnd = random.Random(4)
                for i in range(16):
                    a, z = rnd.uniform(math.pi, 2 * math.pi), rnd.uniform(0.25, 1.1)
                    rr = 0.50 + 0.18 * z / 1.65 - 0.02
                    ball((math.cos(a) * rr, math.sin(a) * rr, z), 0.05, mat('#ffd3df', 0.3))
                lathe([(0.76, 1.60), (0.80, 1.66), (0.76, 1.80)], steel())
                lathe([(0, 2.06), (0.30, 2.05), (0.66, 1.94), (0.77, 1.76), (0.77, 1.64), (0, 1.64)], base)
                lathe([(0, 2.04), (0.22, 2.04), (0.20, 2.22), (0, 2.25)], mat('#fff6e6', 0.25, coat=0.6))
            else:
                z = tumbler(state if state in DRINK else {'float': 'juice', 'cocoafloat': 'cocoa'}[state])
                if state == 'juice': food.ice_cube((-0.18, -0.1, z - 0.02), 0.28, (18, 24, 30)); food.ice_cube((0.2, 0.1, z - 0.04), 0.26, (-12, 14, 50))
                if state == 'berry': stripes(0.05, 0.6, 0.42, 2.35); food.strawberry((-0.62, -0.16, 1.50), 0.52, 0.3)
        sweets._at(body, 0, 0, 0.30, 1.0)
    return build


# ---------- what goes in: three mixes in bowls, three drinks in jugs ----------
def mix(kind):
    col, top, line = {'pancake': ('#3f8fd2', '#ffe2a0', '#ffd47e'), 'waffle': ('#f2a63b', '#f5cd7c', '#e5b054'), 'muffin': ('#a56cc8', '#f6dcae', '#e8c58c')}[kind]
    def build():
        lathe([(0, 0), (0.62, 0), (0.95, 0.20), (1.16, 0.52), (1.22, 0.80), (1.13, 0.82), (1.05, 0.6), (0, 0.5)], mat(col, 0.18, coat=0.9))
        lathe([(0, 0.72), (0.7, 0.71), (1.10, 0.67)], mat(top, 0.3, sss=0.06, coat=0.4), wobble=0.02)
        if kind == 'pancake':
            sweets._at(lambda: food.pancake(0, 1.0, 1), 0.02, 0, 0.74, 0.60)
        if kind == 'waffle':
            sweets._at(lambda: more.waffle(0, 1.0), 0.02, 0, 0.74, 0.62)
        if kind == 'muffin':
            sweets._at(lambda: sweets.muffin(0, 0, 0, 1.15), 0, 0, 0.66, 0.95)
    return build


def jug(kind):
    a, b = DRINK[kind]
    def build():
        r = lambda z: 0.80 - 0.10 * z
        lathe([(0, 0), (0.80, 0), (0.86, 0.10), (0.68, 1.30), (0.74, 1.55)], glassy(0.09))
        lathe([(0, 0.04), (0.82, 0.04), (0.845, 0.11), (0.69, 1.22), (0, 1.22)], mat(a, 0.16, coat=0.8, emit=0.05))
        lathe([(0, 1.225), (0.68, 1.225)], mat(b, 0.3, emit=0.1))
        food.ring(0, 0, 1.55, 0.74, 0.045, mat('#f4fbff', 0.05, coat=1))
        tube([(0.72, 0, 1.35), (1.18, 0, 1.25), (1.18, 0, 0.60), (0.80, 0, 0.35)], 0.09, mat('#f4fbff', 0.1, coat=1))
        if kind == 'juice': food.lemon_wheel((-0.60, -0.45, 1.50), 0.42, 0.3)
        if kind == 'cocoa':                              # one big marshmallow just inside the rim, like the orange slice
            lathe([(0, -0.27), (0.25, -0.27), (0.33, -0.26), (0.365, -0.235), (0.375, -0.18), (0.375, 0.18), (0.365, 0.235), (0.33, 0.26), (0.25, 0.27), (0, 0.27)],
                  mat('#fff6ef', 0.8, sheen=0.5), loc=(-0.31, -0.23, 1.55), rot=(26, -10, 0))
        if kind == 'milk':
            food.strawberry((-0.44, -0.33, 1.20), 0.72, 0.3)
    return build


# ---------- recipes that belong together ----------
def dish(kind):
    def build():
        cherry = lambda x, y, z: (ball((x, y, z), 0.13, mat('#d9243c', 0.2, coat=0.9)), tube([(x, y, z + 0.1), (x + 0.05, y, z + 0.26), (x + 0.14, y, z + 0.32)], 0.02, mat('#3f7a30', 0.5)))
        if kind == 'alamode':                            # waffle, vanilla, chocolate
            more.topped('waffle', ['choc'])(); scoop(0, 0.05, 0.36, 0.44, 'vanilla')
        if kind == 'split':                              # waffle, banana, strawberry ice cream, cream
            food.plate(); more.waffle(0.11)
            rnd = random.Random(3)
            extra2.banana_on(rnd, ((-0.58, 0.05), (-0.42, -0.42), (0.05, -0.60), (0.48, -0.40), (0.60, 0.08)), 0.95, spread=1.0)
            scoop(-0.20, 0.22, 0.38, 0.36, 'pink'); scoop(0.26, 0.20, 0.38, 0.36, 'vanilla'); cherry(0.03, 0.12, 1.02)
        if kind == 'party':                              # muffin, cream, sprinkles
            food.plate(); sweets.muffin(0, 0, 0.10, 1.30)
            sweets._at(lambda: food.cream_swirl((0, 0, 0), 0.72), 0, 0, 0.90, 1.0)
            rnd = random.Random(7)
            for i in range(60):
                t, a = rnd.random(), rnd.uniform(0, 6.28)
                rr, zz = 0.72 * 0.68 * (1 - t) ** 0.85 + 0.07, 0.90 + 0.72 * (0.22 + t * 0.82)
                p = Vector((math.cos(a) * rr, math.sin(a) * rr, zz)); d = Vector((math.cos(a + 1.6), math.sin(a + 1.6), rnd.uniform(-.4, .4))) * 0.06
                tube([tuple(p - d), tuple(p + d)], 0.03, mat(extra2.RAINBOW[i % 6], 0.3, coat=0.6, emit=0.15))
        if kind == 'tower':                              # two pancakes, blueberries, cream
            food.plate(); food.pancake(0.11, 1.05, 1); food.pancake(0.36, 0.98, 2)
            sweets._at(lambda: food.cream_swirl((0, 0, 0), 0.72), 0, 0.02, 0.60, 1.0)
            for i in range(11):
                a = i * 2 * math.pi / 11
                ball((math.cos(a) * 0.70, math.sin(a) * 0.70, 0.74), 0.14, mat('#39479c', 0.35, coat=0.6))
            cherry(0, 0.02, 1.36)
        if kind in ('float', 'cocoafloat'):
            z = tumbler({'float': 'juice', 'cocoafloat': 'cocoa'}[kind], 0.80)
            scoop(0, 0, z - 0.12, 0.50, 'vanilla' if kind == 'float' else 'pink'); cherry(0.02, -0.05, z + 0.86); stripes(0.1, 0.6, 0.62, 2.45)
        if kind == 'purple':
            z = tumbler('purple'); stripes(0.1, 0.6, 0.45, 2.45); food.strawberry((-0.64, -0.16, 1.50), 0.55, 0.3)
            for i in range(6): ball((-0.12 + 0.24 * math.cos(i * 1.05), -0.05 + 0.24 * math.sin(i * 1.05), z + 0.10), 0.13, mat('#39479c', 0.35, coat=0.6))
    return build


PARTS = {'worktop': (worktop, 1)}
for s in ('empty', 'raw', 'pancake', 'waffle_shut', 'waffle', 'muffin_bake', 'muffin'): PARTS['cook_' + s] = (cooker(s), 1)
for s in ('empty', 'juice', 'cocoa', 'milk', 'berry', 'blend'): PARTS['cup_' + s] = (cup(s), 1)
for s in ('pancake', 'waffle', 'muffin'): PARTS['mix_' + s] = (mix(s), 1)
for s in ('juice', 'cocoa', 'milk'): PARTS['jug_' + s] = (jug(s), 1)
for s in ('alamode', 'split', 'party', 'tower', 'float', 'cocoafloat', 'purple'): PARTS['dish_' + s] = (dish(s), 1)
for s, f in (('cream', food.cream_bowl), ('berry', food.strawberries), ('blue', more.blue_bowl), ('choc', more.choc_bowl), ('banana', extra2.banana_bowl),
             ('sprinkle', extra2.sprinkle_bowl), ('vanilla', sweets.tub('vanilla')), ('pink', sweets.tub('pink'))): PARTS['top_' + s] = (f, 1)
PARTS['plate'] = (food.plate, 1)
PARTS['bin'] = (food.bin_, 1)


def render(name, out):
    reset(); _mats.clear(); characters.MOOD = 'idle'
    studio(); render_setup(samples=48)
    PARTS[name][0]()
    sc = bpy.context.scene
    if name.startswith('worktop'):
        x0, x1, y1, y0 = -8.0, 8.0, (758 - 484) / PX, (758 - 1024) / PX
        sc.render.film_transparent = False
    else:
        pts = ns['points']()
        us, vs = [p.x for p in pts], [p.dot(UP) for p in pts]
        x0, x1, y0, y1 = min(us) - .06, max(us) + .06, min(vs) - .06, max(vs) + .06
    w, h = x1 - x0, y1 - y0
    cam = bpy.data.cameras.new('c'); cam.type, cam.ortho_scale = 'ORTHO', max(w, h)
    co = link(bpy.data.objects.new('c', cam))
    co.location = Vector(((x0 + x1) / 2, 0, 0)) + UP * ((y0 + y1) / 2) - FWD * 40
    co.rotation_euler = (math.radians(90) - E, 0, 0)
    sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = round(w * PX * SHARP), round(h * PX * SHARP)
    sc.render.filepath = os.path.join(out, 'k_' + name + '.png')
    bpy.ops.render.render(write_still=True)
    json.dump([round(x0 * PX, 1), round(-y1 * PX, 1), round(w * PX, 1), round(h * PX, 1)], open(os.path.join(out, 'k_' + name + '.json'), 'w'))
    print('DONE', name)


args = argv[argv.index('--') + 1:]
for n in args[1:] or list(PARTS):
    render(n, args[0])
