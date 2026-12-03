#!/usr/bin/env python3
"""Search fix tables (gates a, b, d, g) from the raw files.
usage: search-fix-tables.py <ref glob> <compare jsonl>
  ref: extended finer search rows (scripts/finer-search-ext.test.ts): seed, A (old search), fine
  compare: old vs new search rows (scripts/search-fix-compare.test.ts): id, old, new
"""
import glob, json, statistics, sys

ref = {}
for f in glob.glob(sys.argv[1]):
    for l in open(f):
        x = json.loads(l)
        ref[str(x['seed'])] = x
cmp = {}
for l in open(sys.argv[2]):
    x = json.loads(l)
    cmp[x['id']] = x

ids = sorted(set(ref) & set(cmp))
print(f'plots: {len(ids)} (reference {len(ref)}, compare {len(cmp)})')

# Gate a: never worse; no failing check on new A; old A from the compare file matches the reference's old A.
worse, fails, mism = [], [], []
for i in sorted(cmp):
    o, n = cmp[i]['old'], cmp[i]['new']
    if o['A'] and (not n['A'] or n['A']['gfa'] < o['A']['gfa'] - 1e-6):
        worse.append((i, o['A']['gfa'], n['A']['gfa'] if n['A'] else None))
    if n['A'] and any(s == 'fail' for _, s in n['A']['checks']):
        fails.append(i)
    if o['A'] and n['A']:
        os_ = {r: s for r, s in o['A']['checks']}
for i in ids:
    ra = ref[i]['A']; oa = cmp[i]['old']['A']
    if (ra['gfa'] if ra else None) != (oa['gfa'] if oa else None):
        mism.append((i, ra and ra['gfa'], oa and oa['gfa']))
print(f'gate a: new A below old A on {len(worse)} plots; worst {min([n - o for _, o, n in worse], default=0):.3f} m2; {worse}')
print(f'        new A with a failing check: {len(fails)} {fails}')
print(f'        old A (compare, LEGACY_RESOLUTION) differs from the old code (reference run): {len(mism)} {mism[:5]}')

# Gate g: Design B gained / lost.
gain = [i for i in cmp if cmp[i]['new']['B'] and not cmp[i]['old']['B']]
lost = [i for i in cmp if cmp[i]['old']['B'] and not cmp[i]['new']['B']]
print(f'gate g: Design B gained on {len(gain)} {gain}, lost on {len(lost)} {lost}')

# Gate b: gap between the extended finer search and the new A (and the old A).
def table(key):
    gaps = []
    nodesign = 0
    for i in ids:
        A = cmp[i][key]['A']
        f = ref[i]['fine']
        if not A:
            if f: print(f'  {i}: no {key} A but the finer search has {f["gfa"]:.1f}')
            nodesign += 1
            continue
        best = max(A['gfa'], f['gfa'] if f else 0)
        gaps.append(((best - A['gfa']) / A['gfa'] * 100, i, A['gfa'], f and f['gfa'], f and f['kind']))
    g = [x[0] for x in gaps]
    print(f'gate b ({key} A): plots {len(ids)}, with design {len(gaps)}, matched within 0.01% {sum(1 for x in g if x <= 0.01)}, '
          f'>1% {sum(1 for x in g if x > 1)}, >2% {sum(1 for x in g if x > 2)}, worst {max(g, default=0):.2f}%, mean {statistics.mean(g) if g else 0:.3f}%')
    for x in sorted(gaps, reverse=True)[:8]:
        if x[0] > 0.01: print(f'   {x[1]}: A {x[2]:.1f}, finer {x[3]:.1f} ({x[4]}), +{x[0]:.2f}%')
table('old')
table('new')
moe = max((ref[i]['maxOverEstimate'] for i in ids), default=0)
print(f'branch and bound: largest exact/estimate ratio {moe:.4f} (bound 1/0.92 = {1 / 0.92:.4f})')

# Gate d (as loaded; the quiet-window figures are separate): result time old vs new.
def pct(v, p):
    v = sorted(v); return v[min(len(v) - 1, int(round(p * (len(v) - 1))))]
for key in ('ms', 'limitMs'):
    o = [cmp[i]['old'][key] for i in cmp if cmp[i]['old'].get(key) is not None]
    n = [cmp[i]['new'][key] for i in cmp if cmp[i]['new'].get(key) is not None]
    if o and n:
        print(f'gate d {key}: old median {statistics.median(o):.0f} p95 {pct(o, .95):.0f} worst {max(o):.0f}; new median {statistics.median(n):.0f} p95 {pct(n, .95):.0f} worst {max(n):.0f}')
