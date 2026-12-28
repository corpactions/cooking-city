"""Draws every item in art/menu.json, plus the tool states, at the kitchen's own camera angle.
  blender -b -P menu_art.py -- <outdir> <slice> <of>   |   -- <outdir> one <name>...
Skips anything already drawn, so it can be stopped and run again."""
import json, math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
ARGS = sys.argv[sys.argv.index('--') + 1:]
keep = sys.argv
sys.argv = keep[:keep.index('--') + 1] + [ARGS[0], 'none_at_all']
ns = {'__file__': os.path.join(HERE, 'onestage.py'), '__name__': 'one'}
exec(open(os.path.join(HERE, 'onestage.py'), encoding='utf-8').read().split("args = argv[argv.index('--') + 1:]")[0], ns)
sys.argv = keep
import bpy
from mathutils import Vector, Matrix
from lib import *
import food, more, extra2, sweets, parts, truck, soda, cupcake

MENU = json.load(open(os.path.join(HERE, '..', 'menu.json')))
BIG = {'pancake+cream+berry+blue', 'waffle+cream+choc+banana', 'waffle+cream+berry+pinkice', 'pancake+sprinkle+vanilla+pinkice',
       'waffle+banana+vanilla+pinkice', 'tower+cream+blue'}
FLAVOR = {'vanilla': 'vanilla', 'pinkice': 'pink'}
scoop, tumbler, stripes, DRINK = ns['scoop'], ns['tumbler'], ns['stripes'], ns['DRINK']
DRINK.update(choco=('#b07a4a', '#cf9c6c'), berrybanana=('#ff9a70', '#ffbb99'), berryblue=('#b0489a', '#d47cc0'),
             bluebanana=('#6fb6a4', '#a0d8c8'), chocobanana=('#d3a554', '#e8c586'))


def top_of(x, y):
    bpy.context.view_layer.update()
    hit, loc = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, 6)), Vector((0, 0, -1)))[:2]
    return loc.z if hit else 0.12


def cherry(x, y):
    z = top_of(x, y) + 0.10
    ball((x, y, z), 0.13, mat('#d9243c', 0.2, coat=0.9))
    tube([(x, y, z + 0.1), (x + 0.05, y, z + 0.26), (x + 0.15, y, z + 0.32)], 0.02, mat('#3f7a30', 0.5))


def gold_rim():
    lathe([(1.16, 0.19), (1.22, 0.175), (1.235, 0.16), (1.19, 0.215)], mat('#f4bb35', 0.22, metal=1))
    lathe([(1.02, 0.115), (1.07, 0.14), (1.10, 0.13)], mat('#f4bb35', 0.22, metal=1))


def slices(spots, lift=0.0, size=0.62):
    for i, (x, y, turn) in enumerate(spots):
        z = top_of(x, y)
        o = food.slice_mesh((i * 2 + 1) % 7)
        o.matrix_world = Matrix.Translation((x, y, z + 0.07 + lift)) @ Matrix.Rotation(math.radians(turn), 4, 'Z') @ Matrix.Rotation(math.radians(10), 4, 'X') @ Matrix.Scale(size, 4)


def berries(spots, r=0.13):
    for x, y in spots:
        ball((x, y, top_of(x, y) + r * 0.75), r, mat('#39479c', 0.35, coat=0.6))


def chips(spots, seed=1):
    rnd = random.Random(seed)
    for x, y in spots:
        z = top_of(x, y)
        lathe([(0, 0), (0.095, 0), (0.05, 0.085), (0, 0.125)], mat('#4a2412', 0.35, coat=0.5), loc=(x, y, z - 0.01),
              rot=(rnd.uniform(-25, 25), rnd.uniform(-25, 25), rnd.uniform(0, 360)))


def bananas(spots, size=0.86):
    rnd = random.Random(8)
    extra2.banana_on(rnd, spots, size)


def arc(n, r, a0=200, a1=340, cy=0.0):
    return [(math.cos(math.radians(a0 + (a1 - a0) * i / max(1, n - 1))) * r, cy + math.sin(math.radians(a0 + (a1 - a0) * i / max(1, n - 1))) * r) for i in range(n)]


def swirl(x, y, z, s):
    sweets._at(lambda: food.cream_swirl((0, 0, 0), 1.0), x, y, z, s)


def cake(base, tops):
    """A pancake or waffle. Plain pairs are the familiar dropped-on pictures. With ice cream, cream makes a bed for the
    scoop and the rest sits round the front; pairs that hid each other are laid out here so both show."""
    scoops = [t for t in tops if t in FLAVOR]
    rest = [t for t in tops if t not in FLAVOR]
    own = set(tops) >= {'berry', 'banana'} or set(tops) >= {'berry', 'blue', 'cream'} or set(tops) >= {'blue', 'choc'}
    if not scoops and not own:
        more.topped(base, rest)()
        return
    food.plate()
    if base == 'waffle': more.waffle(0.11)
    else: food.pancake(0.11, 1.05, 1)
    z = top_of(0.0, 0.0)
    two = len(scoops) == 2
    if 'cream' in rest:
        swirl(0.0, 0.08, z - 0.05, 0.92)
    high = top_of(0.0, 0.16) if 'cream' in rest else z
    for i, t in enumerate(scoops):
        x = 0.0 if not two else (-0.31 if i == 0 else 0.31)
        scoop(x, 0.20, high - (0.16 if 'cream' in rest else 0.04), 0.33 if two else 0.40, FLAVOR[t])
    if not scoops:
        if 'berry' in rest and 'banana' in rest:
            slices([(-0.46, 0.20, -75), (-0.36, -0.30, -30), (0.02, 0.34, 0)], size=0.66)
            bananas([(0.40, 0.16), (0.46, -0.24), (0.08, -0.42)], 0.95)
        elif 'blue' in rest and 'choc' in rest:
            berries([(-0.46, 0.14), (-0.22, -0.30), (-0.14, 0.24), (-0.50, -0.20), (0.02, -0.02), (-0.20, 0.0)], 0.14)
            chips([(0.26, 0.26), (0.50, 0.02), (0.30, -0.30), (0.52, -0.26), (0.20, 0.02), (0.06, -0.40), (0.42, 0.22), (0.08, 0.36)], 3)
        elif 'berry' in rest and 'blue' in rest:
            slices([(-0.34, -0.10, -50), (0.34, -0.10, 50), (0.0, 0.30, 180)], size=0.64)
            berries(arc(7, 0.62, 195, 345) + [(-0.55, 0.30), (0.55, 0.30)], 0.12)
        return
    for t in rest:
        if t == 'berry': slices([(-0.55, -0.16, -60), (-0.02, -0.52, 0), (0.55, -0.16, 60)])
        if t == 'blue': berries([(-0.58, 0.0), (-0.46, -0.28), (-0.66, -0.26), (0.58, 0.0), (0.46, -0.28), (0.66, -0.26), (-0.12, -0.50), (0.12, -0.52)])
        if t == 'choc': chips([(x + dx, y + dy) for x, y in ((-0.56, -0.14), (0.56, -0.14), (0.0, -0.52)) for dx, dy in ((0, 0), (0.13, 0.05), (-0.11, 0.08), (0.04, -0.12), (0.02, 0.14))], 3)
        if t == 'banana': bananas(arc(4, 0.60, 196, 344, 0.02), 0.92)
        if t == 'sprinkle': extra2.sprinkles_on(random.Random(3), 70, 0.82, 1.05)


def muffin_dish(tops):
    food.plate()
    sweets.muffin(0, 0, 0.10, 1.30)
    z = 0.92
    if 'cream' in tops: swirl(0, 0, z - 0.04, 0.70)
    for t in tops:
        if t in FLAVOR: scoop(0, 0, z - 0.06, 0.40, FLAVOR[t])
    if 'choc' in tops: chips([(0.0, -0.06)] + arc(7, 0.30, 0, 308) + arc(10, 0.48, 190, 350), 4)
    if 'sprinkle' in tops: extra2.sprinkles_on(random.Random(5), 60, 0.56, 1.05)
    if 'berry' in tops:
        h = top_of(0, 0)
        food.strawberry((0.02, -0.06, h - 0.20), 0.46, 0.25)
        slices([(-0.68, -0.34, -40), (0.68, -0.30, 50)], size=0.55)


def ice_dish(tops):
    food.plate()
    waffle = mat('#d9962e', 0.5, coat=0.2, bump=0.5, bump_scale=18)
    lathe([(0, 0.34), (0.46, 0.29), (0.64, 0.56), (0.58, 0.60), (0.48, 0.40), (0, 0.42)], waffle, loc=(0, 0, -0.14))
    scoops = [t for t in tops if t in FLAVOR]
    if len(scoops) == 2:
        scoop(-0.25, 0.04, 0.40, 0.38, 'vanilla'); scoop(0.26, 0.0, 0.40, 0.38, 'pink')
    else:
        scoop(0, 0, 0.38, 0.52, FLAVOR[scoops[0]])
    if 'choc' in tops: chips(more.scatter(random.Random(6), 13, 0.42, 0.15), 6)
    if 'sprinkle' in tops: extra2.sprinkles_on(random.Random(9), 75, 0.46, 1.05)
    if 'berry' in tops:
        slices([(-0.72, -0.42, -50), (0.0, -0.80, 0), (0.72, -0.42, 50)])
        food.strawberry((0.0, -0.04, top_of(0, 0) - 0.08), 0.52, 0.3)
    if 'banana' in tops: bananas([(-0.70, -0.36), (-0.26, -0.70), (0.30, -0.68), (0.72, -0.32)], 1.15)


def drink(kind, tops):
    """A glass as the kitchen pours it, with what was added where you can see it."""
    if kind == 'soda':                                  # the fountain glass, foaming and heaped with ice
        soda.glass(0.90, full=True); soda.lettering()
        return
    if kind == 'lemonade':                              # the same glass, yellow, a lemon wheel on the rim
        soda.glass(0.90, full=True, flavour='lemonade')
        lathe([(0, 0), (0.30, 0), (0.30, 0.09), (0, 0.09)], mat('#ffd21f', 0.4), loc=(0.62, -0.20, soda.TALL + 0.02), rot=(78, 0, 28))
        lathe([(0, -0.01), (0.23, -0.01), (0.23, 0.10), (0, 0.10)], mat('#fff6a6', 0.3, coat=0.6, emit=0.15), loc=(0.62, -0.20, soda.TALL + 0.02), rot=(78, 0, 28))
        return
    scoops = [t for t in tops if t in FLAVOR]
    colour = {'lemon': 'juice', 'cocoa': 'cocoa'}.get(kind)
    if kind == 'milk':
        key = '+'.join(tops)
        colour = {'berry': 'berry', 'blue': 'purple', 'banana': 'banana', 'choc': 'choco', 'berry+banana': 'berrybanana',
                  'berry+blue': 'berryblue', 'blue+banana': 'bluebanana', 'choc+banana': 'chocobanana'}[key]
    z = tumbler(colour, 0.80 if scoops else 0.90)
    if scoops:
        scoop(0, 0, z - 0.12, 0.50, FLAVOR[scoops[0]]); cherry(0.02, -0.05); stripes(0.1, 0.6, 0.62, 2.45)
        return
    if kind == 'lemon':
        food.ice_cube((-0.18, -0.1, z - 0.02), 0.26, (18, 24, 30))
        food.lemon_wheel((-0.66, -0.16, 1.62), 0.34, 0.3)
    if kind == 'cocoa' and not tops:
        for x, y, t in ((-0.2, -0.08, 20), (0.2, 0.1, 50), (0.05, -0.28, 5)):
            box((x, y, z + 0.06), (0.24, 0.24, 0.17), mat('#fff6ea', 0.5, sss=0.06), 0.05, (6, -6, t))
    if 'cream' in tops: swirl(0, 0, z - 0.10, 0.80)
    if kind == 'milk' or tops:
        stripes(0.12, 0.6, 0.55, 2.45)
    two = len([t for t in tops if t in ('berry', 'blue', 'banana', 'choc')]) == 2
    for i, t in enumerate([t for t in tops if t in ('berry', 'blue', 'banana', 'choc', 'sprinkle')]):
        side = -1 if i == 0 else 1
        if t == 'berry': food.strawberry((side * 0.66, -0.18, 1.45), 0.58, 0.35 * -side)
        if t == 'blue':
            tube([(side * 0.30, -0.25, z - 0.2), (side * 0.92, -0.30, 2.30)], 0.03, mat('#c99a5b', 0.6))
            a, b = Vector((side * 0.30, -0.25, z - 0.2)), Vector((side * 0.92, -0.30, 2.30))
            for k in (0.62, 0.80, 0.98):
                ball(tuple(a.lerp(b, k)), 0.165, mat('#4453b4', 0.3, coat=0.7))
        if t == 'banana':
            o = extra2.banana_slice(1.9)
            o.location, o.rotation_euler = (side * 0.72, -0.22, 1.72), (math.radians(78), 0.2, side * 0.3)
        if t == 'choc':
            bar = mat('#5a2d16', 0.3, coat=0.6)
            box((side * 0.56, -0.20, 1.92), (0.42, 0.12, 0.90), bar, 0.04, (0, side * 22, 0))
            for dz in (-0.22, 0.02, 0.26):
                box((side * (0.56 + 0.40 * dz), -0.27, 1.92 + dz), (0.32, 0.03, 0.18), mat('#6e3a1e', 0.3, coat=0.6), 0.02, (0, side * 22, 0))
        if t == 'sprinkle':
            rnd = random.Random(12)
            for j in range(60):
                x, y = rnd.uniform(-0.55, 0.55), rnd.uniform(-0.55, 0.55)
                if x * x + y * y < 0.3:
                    a = rnd.uniform(0, 6.28)
                    h = top_of(x, y)
                    tube([(x - math.cos(a) * .06, y - math.sin(a) * .06, h + .02), (x + math.cos(a) * .06, y + math.sin(a) * .06, h + .02)], 0.03,
                         mat(extra2.RAINBOW[j % 6], 0.3, coat=0.6, emit=0.15))


def tower(tops):
    food.plate(); food.pancake(0.11, 1.05, 1); food.pancake(0.36, 0.98, 2)
    z = top_of(0, 0)
    if 'cream' in tops: swirl(0, 0.02, z - 0.05, 0.72)
    if 'blue' in tops: berries([(math.cos(i * 2 * math.pi / 11) * 0.70, math.sin(i * 2 * math.pi / 11) * 0.70) for i in range(11)], 0.14)


def dish(item):
    def build():
        base, tops = item.split('+')[0], item.split('+')[1:]
        if base in ('pancake', 'waffle'): cake(base, tops)
        elif base == 'taco': truck.taco(*tops, plate=food.plate)
        elif base == 'muffin': muffin_dish(tops)
        elif base == 'cupcake':
            food.plate(); sweets._at(cupcake.cupcake(*(tops + [None])[:2]), 0, 0, 0.10, 1.34)
        elif base in FLAVOR: ice_dish([base] + tops)
        elif base == 'tower': tower(tops)
        else: drink(base, tops)
        if item in BIG:
            if base not in ('lemon', 'cocoa', 'milk'):
                gold_rim()
                cherry(0.0, 0.0 if base == 'tower' else 0.06)
    return build


def name_of(item):
    return 'p_' + item.replace('+', '_')


# ---------- the tools, at every stage ----------
RED = '#d94f45'


def cooker(state):
    """onestage's cooker covers the ordinary stages; these are the ones in between and the mistakes."""
    def build():
        base = ns['cooker']
        dark = mat('#8a4a16', 0.5, mottle='#5f2f0c', mottle_scale=3)
        burnt = mat('#241a16', 0.75, bump=0.5, bump_scale=14)
        steel = mat('#d9dee6', 0.2, metal=1)
        if state in ('dark', 'burnt'):
            base('empty')()
            m = dark if state == 'dark' else burnt
            lathe([(0, 0.35), (0.90, 0.35), (0.97, 0.42), (0.92, 0.52), (0.5, 0.57), (0, 0.58)], m, wobble=0.035, seed=2)
        if state == 'waffle_raw':
            base('empty')()
            for i in range(5):
                p = (i - 2) * 0.36
                h = math.sqrt(0.96 - p * p)
                box((p, 0, 0.38), (0.07, h * 2, 0.07), mat('#565c66', 0.4, metal=0.7), 0.025); box((0, p, 0.38), (h * 2, 0.07, 0.07), mat('#565c66', 0.4, metal=0.7), 0.025)
            lathe([(0, 0.40), (0.78, 0.40), (0.82, 0.45), (0.70, 0.50), (0, 0.52)], mat('#ffdc94', 0.45, coat=0.2), wobble=0.10, seed=7)
        if state in ('waffle_dark', 'waffle_burnt'):
            base('empty')()
            m = dark if state == 'waffle_dark' else burnt
            box((0, 0, 0.47), (1.5, 1.5, 0.2), m, 0.14)
            for i in range(5):
                p = (i - 2) * 0.32
                box((p, 0, 0.60), (0.09, 1.38, 0.1), m, 0.04); box((0, p, 0.60), (1.38, 0.09, 0.1), m, 0.04)
        if state == 'muffin_raw':
            base('empty')()
            lathe([(0, 0.36), (0.62, 0.36), (0.70, 0.52), (0.64, 0.52)], steel)
            lathe([(0, 0.38), (0.44, 0.38), (0.56, 0.84), (0, 0.84)], mat('#4aa3d8', 0.5, coat=0.3))
            lathe([(0, 0.84), (0.40, 0.90), (0.53, 0.83)], mat('#ffdc94', 0.4, coat=0.3), wobble=0.04)
        if state == 'muffin_burnt':
            base('empty')()
            lathe([(0, 0.36), (0.62, 0.36), (0.70, 0.52), (0.64, 0.52)], steel)
            sweets._at(lambda: sweets.muffin(0, 0, 0, 1.25, burnt=True), 0, 0, 0.38, 1.0)
    return build


def cup(kind, level):
    def build():
        tumbler(kind, level)
    return build


def cupbase():
    base = mat('#57b8a6', 0.3, coat=0.7)
    lathe([(0, 0), (0.92, 0), (0.98, 0.08), (0.94, 0.24), (0.78, 0.30), (0, 0.30)], base)
    lathe([(0.76, 0.29), (0.78, 0.33), (0.70, 0.35)], mat('#d9dee6', 0.2, metal=1))
    ball((0, -0.94, 0.16), (0.13, 0.06, 0.08), mat('#fff6e6', 0.25, coat=0.6))


def blendlid(colour, frame):
    def build():
        base = mat('#57b8a6', 0.3, coat=0.7)
        tumbler(colour, 0.82)
        rnd = random.Random(4 + frame)
        for i in range(16):
            a, z = rnd.uniform(math.pi, 2 * math.pi), rnd.uniform(0.25, 1.1)
            rr = 0.50 + 0.18 * z / 1.65 - 0.02
            ball((math.cos(a) * rr, math.sin(a) * rr, z), 0.05, mat('#ffffff', 0.3, alpha=0.8))
        lathe([(0.76, 1.60), (0.80, 1.66), (0.76, 1.80)], mat('#d9dee6', 0.2, metal=1))
        lathe([(0, 2.06), (0.30, 2.05), (0.66, 1.94), (0.77, 1.76), (0.77, 1.64), (0, 1.64)], base)
        lathe([(0, 2.04), (0.22, 2.04), (0.20, 2.22), (0, 2.25)], mat('#fff6e6', 0.25, coat=0.6))
    return build


TOOLS = {}
for s in ('dark', 'burnt', 'waffle_raw', 'waffle_dark', 'waffle_burnt', 'muffin_raw', 'muffin_burnt'):
    TOOLS['cook_' + s] = cooker(s)
TOOLS['cupbase'] = cupbase
for c in cupcake.FROST:
    TOOLS['frost_' + c] = cupcake.bag(c)
for c in cupcake.TOPPERS:
    TOOLS['deco_' + c] = (lambda k: lambda: cupcake.topper(k))(c)


# ---------- the taco truck ----------
def griddled(state):
    """A tortilla on the cooker: pale dough, golden, toasted too far, burnt."""
    def build():
        ns['cooker']('empty')()
        if state == 'raw':
            sweets._at(lambda: truck.tortilla(False), 0, 0, 0.28, 0.88)
            rnd = random.Random(9)
            for i in range(12):
                a, k, r = i * 2.4, 0.66 * math.sqrt((i + 0.5) / 12), rnd.uniform(0.045, 0.08)
                ball((math.cos(a) * k, math.sin(a) * k, 0.45), (r, r, 0.025), mat('#fff3cf', 0.3, coat=0.5), seg=16)
        elif state == 'ready':
            sweets._at(lambda: truck.tortilla(True), 0, 0, 0.28, 0.90)
        else:
            look = mat('#a4601f', 0.55, mottle='#6b370f', mottle_scale=3) if state == 'dark' else mat('#241a16', 0.75, bump=0.5, bump_scale=14)
            lathe([(0, 0.35), (0.92, 0.35), (0.99, 0.40), (0.92, 0.46), (0, 0.47)], look, wobble=0.045, seed=2)
    return build


for s, n in (('raw', 'taco_raw'), ('ready', 'taco'), ('dark', 'taco_dark'), ('burnt', 'taco_burnt')):
    TOOLS['cook_' + n] = griddled(s)
TOOLS['mix_taco'] = truck.mix_tortilla
for n, c in (('beans', '#e8707c'), ('lettuce', '#f2a63b'), ('tomato', '#3fae9a'), ('cheese', '#3f8fd2')):
    TOOLS['top_' + n] = truck.bowl_of(n, c)


def melt():
    """Ice cream that waited too long: a cone adrift in its own puddle."""
    food.plate()
    for x, y, r, c in ((0, 0, 0.66, '#ffe6b8'), (-0.42, -0.18, 0.40, '#ffd9e6'), (0.46, -0.10, 0.34, '#ffe6b8'), (0.12, 0.34, 0.42, '#ffd9e6'), (0.30, -0.42, 0.26, '#ffe6b8')):
        ball((x, y, 0.13), (r, r * 0.9, 0.06), mat(c, 0.18, coat=0.9, sss=0.05))
    lathe([(0, 0), (0.05, 0), (0.30, 0.62), (0.26, 0.64), (0, 0.58)], mat('#d9962e', 0.5, bump=0.5, bump_scale=18), loc=(-0.45, 0.02, 0.28), rot=(0, 96, 0))
    ball((0.14, -0.04, 0.24), (0.36, 0.34, 0.16), mat('#ffe6b8', 0.3, sss=0.05))


TOOLS['p_melt'] = melt
for k in ('juice', 'cocoa', 'milk'):
    for i, lv in enumerate((0.3, 0.6, 0.9)):
        TOOLS['fill_%s_%d' % (k, i + 1)] = cup(k, lv)
TOOLS['fill_empty'] = cup(None, 0)


def soda_cup(level, flavour='soda'):
    def build():
        soda.glass(level, flavour=flavour)
        if flavour == 'soda' and level is not None:
            soda.lettering()
    return build


for i, lv in enumerate((0.3, 0.6, 0.9)):
    TOOLS['fill_soda_%d' % (i + 1)] = soda_cup(lv)
    TOOLS['fill_lemonade_%d' % (i + 1)] = soda_cup(lv, 'lemonade')
TOOLS['fill_soda_0'] = soda_cup(None)
TOOLS['jug_soda'] = lambda: soda.fountain('soda')
TOOLS['jug_lemonade'] = lambda: soda.fountain('lemonade')
TOOLS['jug_flip'] = lambda: soda.switch()
for k in ('berry', 'purple', 'banana', 'choco'):
    for f in (0, 1):
        TOOLS['blend_%s_%d' % (k, f)] = blendlid(k, f)

EVERY = [(name_of(i), dish(i)) for i in MENU] + list(TOOLS.items())


SIDE_ON = 22                                           # the truck's soda things are seen from lower down than the kitchen


def draw(name, build):
    if os.path.exists(os.path.join(ARGS[0], 'k_' + name + '.json')) and ARGS[1] != 'one':
        return
    ns['PARTS'][name] = (build, 1)
    was = ns['E'], ns['UP'], ns['FWD']
    if 'soda' in name or 'lemonade' in name:
        e = math.radians(SIDE_ON)
        fwd = Vector((0, math.cos(e), -math.sin(e)))
        ns['E'], ns['UP'], ns['FWD'] = e, Vector((1, 0, 0)).cross(fwd), fwd
    ns['render'](name, ARGS[0])
    ns['E'], ns['UP'], ns['FWD'] = was


if ARGS[1] == 'one':
    have = dict(EVERY)
    for n in ARGS[2:]:
        draw(n, have[n])
else:
    for n, b in EVERY[int(ARGS[1])::int(ARGS[2])]:
        draw(n, b)
