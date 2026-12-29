"""Runs a list of checks one after another, each with a time limit, and prints one summary line or few for each."""
import pathlib, subprocess, sys, time, re, os
here = pathlib.Path(__file__).resolve().parent
logs = here / 'sweep'; logs.mkdir(exist_ok=True)
env = dict(os.environ, PYTHONIOENCODING='utf-8')
for name in sys.argv[1:]:
    f = here / name
    cmd = ['node', str(f)] if name.endswith('.js') else [sys.executable, str(here / 'unblock.py'), str(f)]
    t = time.time(); log = logs / (name.replace('/', '_') + '.log')
    with open(log, 'w', encoding='utf-8') as out:
        try:
            code = subprocess.run(cmd, cwd=here.parent if name.endswith('.js') else f.parent, stdout=out, stderr=subprocess.STDOUT, timeout=int(os.environ.get('LIMIT', 600)), env=env, stdin=subprocess.DEVNULL).returncode
        except subprocess.TimeoutExpired:
            code = 'TIMEOUT'
    lines = [l for l in log.read_text(encoding='utf-8', errors='replace').splitlines() if re.match(r'(problems|errors|missing|broken|FAIL|fail|Traceback|\w*Error)', l) and not re.search(r'(none|\[\])\s*$', l)]
    print(f'{name} exit {code} {int(time.time() - t)}s', ' || '.join(x[:200] for x in lines[:4]), flush=True)
print('SWEEP DONE', flush=True)
