"""Runs the bot players four at a time.  python chaos_all.py SEED [SECONDS] [START ...]"""
import os, subprocess, sys, pathlib, concurrent.futures as cf
here = pathlib.Path(__file__).resolve().parent
logs = here / 'sweep'; logs.mkdir(exist_ok=True)
seed = int(sys.argv[1]); secs = sys.argv[2] if len(sys.argv) > 2 else '200'
starts = sys.argv[3:] or ['new', '12', '28']
WHO = 'masher quitter saver spender skipper slow fast bad wanderer'.split()

def one(a):
    who, start, n = a
    log = logs / f'chaos_{who}_{start}_{n}.log'
    with open(log, 'w', encoding='utf-8') as out:
        try:
            code = subprocess.run([sys.executable, str(here / 'chaos.py'), who, start, str(n), secs], cwd=here, stdout=out, stderr=subprocess.STDOUT,
                                  timeout=int(secs) + 100, env=dict(os.environ, PYTHONIOENCODING='utf-8'), stdin=subprocess.DEVNULL).returncode
        except subprocess.TimeoutExpired:
            code = 'TIMEOUT'
    text = log.read_text(encoding='utf-8', errors='replace').splitlines()
    print(f'{who} {start} exit {code}', ' | '.join(l[:220] for l in text if l.startswith(('BUG ', 'END', 'FAIL', 'Traceback'))), flush=True)

jobs = [(w, s, seed + i) for i, (s, w) in enumerate((s, w) for s in starts for w in WHO)]
with cf.ThreadPoolExecutor(4) as pool:
    list(pool.map(one, jobs))
print('ALL DONE')
