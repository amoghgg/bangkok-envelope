"""Mutation proof: apply a one-line break, run tests, save output, restore, run green.
usage: python3 -I scripts/proof.py <name> <file> <old> <new> <test paths...>"""
import subprocess, sys, os, re
name, f, old, new, *tests = sys.argv[1:]
env = dict(os.environ, PATH=os.path.expanduser('~/.nvm/versions/node/v25.6.0/bin') + ':' + os.environ['PATH'], FORCE_COLOR='0', NO_COLOR='1')
def run():
    p = subprocess.run(['npx', 'vitest', 'run', *tests], capture_output=True, text=True, env=env)
    out = re.sub(r'\x1b\[[0-9;]*m', '', p.stdout + p.stderr)
    keep = [l for l in out.splitlines() if re.search(r'(×|✓ |FAIL|Tests |Test Files|AssertionError|Expected|Received|expected .* to)', l)]
    return p.returncode, '\n'.join(keep[:60])
src = open(f).read()
assert src.count(old) == 1, f'mutation target not unique/found in {f}'
log = [f'# Proof: {name}', f'Mutation in {f}:', f'-  {old.strip()}', f'+  {new.strip()}', f'Tests: {" ".join(tests)}', '']
open(f, 'w').write(src.replace(old, new))
try:
    rc, out = run()
    log += ['## Broken run (exit %d)' % rc, out, '']
finally:
    open(f, 'w').write(src)
rc2, out2 = run()
log += ['## Restored run (exit %d)' % rc2, out2, '']
os.makedirs('docs/night', exist_ok=True)
path = f'docs/night/proof-{name}.txt'
open(path, 'a').write('\n'.join(log) + '\n')
print('\n'.join(log)); print('BROKEN_EXIT', rc, 'GREEN_EXIT', rc2)
