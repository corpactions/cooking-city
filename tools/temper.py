"""Writes js/crowd.js: who lives in the neighborhood and how patient each one is.
Patience follows something the player can SEE (never skin, body or wheelchair), so the player can learn the pattern:
  patient: silver hair, headphones, bears pandas koalas pigs
  hurried: spiky hair, neckties, foxes mice bunnies frogs
Run after changing art/blender/crowd.py:  python tools/temper.py"""
import json, pathlib, random, sys, types

root = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / 'art' / 'blender'))
seen = {}
stub = types.ModuleType('characters')
stub.person = lambda **kw: (seen.update(hair=kw['hair']), (0, 0, 0))[1]
stub.beard = stub.arms = lambda *a, **kw: None
sys.modules.update(characters=stub, lib=types.ModuleType('lib'), mathutils=types.SimpleNamespace(Vector=None))
import crowd
crowd.hair_of = lambda style, *a: seen.update(style=style)
crowd.hat_of = lambda *a: None
crowd.extras = lambda sk, kind, rnd: seen.update(extra=kind)
crowd.outfit = lambda kind, *a: seen.update(wear=kind)

SILVER = ('#8c8a90', '#e8e6e2')
patient, hurried = ['grandma', 'grandpa', 'bear', 'panda', 'koala', 'pig', 'polar', 'hamster'], ['bunny', 'fox', 'mouse', 'frog', 'monkey', 'deer']
numbered = []
for i in range(1, 274):
    seen.clear()
    crowd.neighbor(i)
    name = 'n%02d' % i
    numbered.append(name)
    if seen['hair'] in SILVER or seen.get('extra') == 'headphones':
        patient.append(name)
    elif seen['style'] == 'spikes' or seen['wear'] == 'tie':
        hurried.append(name)

people = ['grandma', 'boy', 'girl', 'man', 'woman', 'cat', 'grandpa', 'mei', 'zuri', 'leo', 'sam', 'bunny',
          'bear', 'panda', 'fox', 'mouse', 'pig', 'koala', 'frog',
          'tiger', 'polar', 'raccoon', 'lion', 'hamster', 'wolf', 'monkey', 'deer'] + numbered
(root / 'js' / 'crowd.js').write_text(
    '/* Made by tools/temper.py. */\n(function (root) {\n  root.CROWD = ' +
    json.dumps({'people': people, 'patient': patient, 'hurried': hurried}) + ';\n})(this);\n', encoding='utf-8')
print(len(people), 'people,', len(patient), 'patient,', len(hurried), 'hurried')
