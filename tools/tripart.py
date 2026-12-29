"""Writes js/trip_art.js: which pictures a trip draws from the two-player folders, and where they sit."""
import json, pathlib, re
root = pathlib.Path(__file__).resolve().parents[1]
def stage(p): return json.loads(re.search(r'window\.STAGE\s*=\s*(\{.*\})', p.read_text(encoding='utf-8'), re.S).group(1))
base, out = stage(root / 'js/stage.js'), {}
for kind, folder, var in (('beach', 'wars', None), ('night', 'market', 'NIGHT')):
    page = (root / folder / 'index.html').read_text(encoding='utf-8')
    names = json.loads(re.search(r'var [A-Z]+ = (\{"[^;]*\});', page).group(1))
    own = stage(root / folder / 'stage.js')
    out[kind] = {'dir': folder + '/assets/', 'has': sorted(names), 'stage': {n: own[n] for n in own if own[n] != base.get(n)}}
(root / 'js/trip_art.js').write_text('/* Made by tools/tripart.py. */\nwindow.TRIPART = ' + json.dumps(out, separators=(',', ':')) + ';\n', encoding='utf-8')
for k, v in out.items(): print(k, len(v['has']), len(v['stage']), [n for n in v['has'] if not (root / v['dir'] / (n + '.webp')).exists()])
