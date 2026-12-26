"""Render sprites:  blender -b -P render.py -- <outdir> <name[@mood]> ..."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from lib import reset, studio, render_setup, frame, _mats
import characters, food, extras

FONT = r'C:\Windows\Fonts\comicbd.ttf'
# name: (builder, camera elevation in degrees, width in pixels)
SPRITES = {n: (getattr(characters, n), 6, 400) for n in ('grandma', 'boy', 'man', 'woman', 'girl', 'cat', 'banker')}
SPRITES['rosy'] = (characters.rosy, 8, 420)
SPRITES.update(food.SPRITES)
SPRITES.update(extras.SPRITES)

args = sys.argv[sys.argv.index('--') + 1:]
outdir, names = args[0], args[1:]
for entry in names:
    name, _, mood = entry.partition('@')
    characters.MOOD = mood or 'idle'
    reset()
    _mats.clear()
    build, elev, width = SPRITES[name]
    studio()
    render_setup(samples=int(os.environ.get('SAMPLES', '64')))
    build()
    out = os.path.join(outdir, name + (('_' + mood) if mood else '') + '.png')
    if name.startswith('icon_'):
        extras.square(out, width)
    else:
        frame(elev, width, out=out)
    print('DONE', entry)
