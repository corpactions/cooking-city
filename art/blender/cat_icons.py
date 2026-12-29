"""The picture on each round button in Rosy's shop: the thing itself, with no puppy.
  blender -b -P cat_icons.py -- <outdir>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from lib import *
from lib import _mats
import characters

out = sys.argv[sys.argv.index('--') + 1]


def pompoms():
    """Three tufts in three of the player's coats."""
    for i, (x, z, coat) in enumerate(((-0.52, 0.45, 'gold'), (0.52, 0.45, 'berry'), (0.0, 1.22, 'mint'))):
        skin, strands = characters.FURS[coat][0], characters.FURS[coat][1]
        o = characters.blob([((x, 0, z), 0.44)], mat(skin[0], 0.75, sheen=0.5), voxel=0.03)
        characters.fur(o, [mat(c, 0.55, sheen=0.3) for c in strands], 5000, 0.10, 0.007, seed=i + 1)


for name, item in (('fur', None), ('hat', 'hat.chef'), ('glasses', 'glasses.stars'), ('bow', 'bow.rainbow'),
                   ('back', 'back.wings'), ('apron', 'apron.cook'), ('paws', 'paws.boots')):
    characters.MOOD = 'idle'; characters.ITEM = ''; characters.FUR = 'gold'
    reset(); _mats.clear()
    studio(); render_setup(samples=48)
    if item:
        characters.dress(item)
    else:
        pompoms()
    for o in bpy.context.scene.objects:
        if o.type in ('MESH', 'CURVE'):
            o.is_holdout = False
    frame(6, 300, out=os.path.join(out, 'kind_%s.png' % name))
    print('DONE', name)
