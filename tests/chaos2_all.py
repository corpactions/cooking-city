"""The two-player bots, four at a time.  python chaos2_all.py SEED [SECONDS]"""
import os, subprocess, sys, pathlib, concurrent.futures as cf
here = pathlib.Path(__file__).resolve().parent
seed = int(sys.argv[1]); secs = sys.argv[2] if len(sys.argv) > 2 else '200'

def one(a):
    game, who, n = a
    log = here / 'sweep' / f'chaos_{game}_{who}_{n}.log'
    with open(log, 'w', encoding='utf-8') as out:
        try:
            code = subprocess.run([sys.executable, str(here / 'chaos2.py'), game, who, str(n), secs], cwd=here, stdout=out, stderr=subprocess.STDOUT,
                                  timeout=int(secs) + 100, env=dict(os.environ, PYTHONIOENCODING='utf-8'), stdin=subprocess.DEVNULL).returncode
        except subprocess.TimeoutExpired:
            code = 'TIMEOUT'
    text = log.read_text(encoding='utf-8', errors='replace').splitlines()
    print(f'{game} {who} exit {code}', ' | '.join(l[:220] for l in text if l.startswith(('BUG ', 'END', 'FAIL', 'Traceback'))), flush=True)

jobs = [(g, w, seed + i) for i, (g, w) in enumerate((g, w) for g in ('market', 'wars') for w in 'masher player quitter shopper idle'.split())]
with cf.ThreadPoolExecutor(4) as pool:
    list(pool.map(one, jobs))
print('ALL DONE')
