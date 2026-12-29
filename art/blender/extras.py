"""The logo and the three app icon choices."""
import math
import bpy
from mathutils import Vector
from lib import *
import characters, food

FONT = r'C:\Windows\Fonts\comicbd.ttf'


def word(body, z, size, col, edge):
    for ch_y, off, colr, ext in ((0.0, 0.0, col, 0.16), (0.14, 0.055, edge, 0.14), (0.30, 0.11, '#5a2a12', 0.10)):
        o = text(body, (0, ch_y, z), size, mat(colr, 0.28, coat=0.6), extrude=ext, bold=False, font=FONT)
        o.data.offset = size * 0.016 + off
        o.data.bevel_depth = 0.035
        o.data.bevel_resolution = 4


def logo():
    word('Cooking', 1.0, 1.25, '#ffcf3f', '#fff6e0')
    word('City', -0.42, 1.55, '#ff6b57', '#fff6e0')
    # a little city skyline behind the words
    cols = ('#4fb3cf', '#9a7fe0', '#5dbd6d', '#ffb43c', '#f2728c')
    for i, h in enumerate((1.2, 1.9, 1.5, 2.6, 2.1, 2.9, 2.2, 2.5, 1.4, 1.8, 1.1)):
        x = -3.0 + i * 0.6
        box((x, 0.9, -0.9 + h / 2), (0.57, 0.2, h), mat(cols[i % 5], 0.6), 0.07)
        for dz in (0.22, 0.58):
            box((x, 0.76, -0.9 + h - dz), (0.22, 0.05, 0.18), mat('#fff3b0', 0.5, emit=0.5), 0.03)


def icon(bg, mood='idle'):
    def build():
        sc = bpy.context.scene
        sc.render.film_transparent = False
        sc.render.image_settings.color_mode = 'RGB'
        characters.MOOD = mood
        characters.rosy(font=FONT, collar=False)
        for o in list(bpy.data.objects):  # the icon is the player's face: drop what is below the neck
            if o.type != 'LIGHT':
                pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
                if max(p.z for p in pts) < 1.75:
                    bpy.data.objects.remove(o)
        white = mat('#fffdf8', 0.7, sheen=0.4)
        lathe([(0, 0), (0.56, 0), (0.58, 0.34), (0, 0.36)], white, loc=(0.02, 0.02, 2.66), rot=(0, 7, 0))
        blob([((0.06, 0, 3.24), (0.50, 0.42, 0.34)), ((-0.38, 0, 3.16), 0.33), ((0.50, 0, 3.18), 0.33),
              ((0.06, 0, 3.42), 0.30)], white, voxel=0.03, smooth=5)
        before = set(bpy.data.objects)
        food.pancake(0, 0.70, 2)
        food.butter(0.02)
        bpy.context.view_layer.update()
        from mathutils import Matrix
        move = Matrix.Translation((0.0, -1.0, 0.90)) @ Matrix.Rotation(math.radians(30), 4, 'X')
        for o in set(bpy.data.objects) - before:
            o.matrix_world = move @ o.matrix_world
        box((0, 3.0, 2.0), (30, 0.1, 30), mat(bg, 1.0, emit=0.38), 0)
    return build


SPRITES = {
    'logo': (logo, 8, 900),
    'icon_sky': (icon('#35b4ee'), 8, 512),
    'icon_sun': (icon('#ffa81f', 'happy'), 8, 512),
    'icon_berry': (icon('#f2577f'), 8, 512),
}


def square(out, width):
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = 2.95
    co = link(bpy.data.objects.new('c', cam))
    co.location = (0, -30, 2.22)
    co.rotation_euler = (math.radians(90), 0, 0)
    sc.camera = co
    sc.render.resolution_x = sc.render.resolution_y = width
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
