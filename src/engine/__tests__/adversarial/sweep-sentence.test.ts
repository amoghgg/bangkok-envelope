// Review pass 2 site-sentence sweep (opt-in, ~40 min for 500): SEED=4242 N=500 OUT=<file> npx vitest run sweep-sentence
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { computeLocal } from '../../engine'
import { siteSentence } from '../../display'
import { paramsOf } from '../../formulas'
import { parameterDefaults } from '../../../rules/schema'
import type { Ring, Road, RuleId, Use } from '../../types'
type P = [number, number]
let seed = Number(process.env.SEED ?? 777); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const rot = (r: P[], deg: number): P[] => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return r.map(([x, y]) => [x * c - y * s, x * s + y * c]) }
const OPEN: RuleId[] = ['Z10-OSR', 'R-55-cl33', 'BMA-52-1', 'R-33-cl6', 'Z10-PLANTED']
const SET: RuleId[] = ['R-55-cl41', 'R-SMALL-SIDE', 'BMA-55', 'R-33-cl4']
it.skipIf(!process.env.OUT)('site sentence vs what binds', () => {
  const N = Number(process.env.N ?? 500); const rows: string[] = []; const tally: Record<string, number> = {}
  let mismatches = 0, decided = 0, errors = 0
  for (let t = 0; t < N; t++) {
    const W = 15 + rnd() * 75, D = 20 + rnd() * 75, w = [6, 8, 9.99, 10, 12, 15, 18, 25][Math.floor(rnd() * 8)]
    const shape = rnd(); const deg = Math.floor(rnd() * 360)
    let ring: P[] = shape < 0.6 ? [[0, 0], [W, 0], [W, D], [0, D]] : shape < 0.8 ? [[0, 0], [W, 0], [W, D * 0.5], [W * 0.5, D * 0.5], [W * 0.5, D], [0, D]] : [[0, 0], [W, 0], [W * 0.85, D], [W * 0.1, D]]
    const use: Use = rnd() < 0.8 ? 'condo' : 'office'
    const st = use === 'office' ? (rnd() < 0.5 ? 2000 : 300) : null
    const road: Road = { line: [[-100, -w / 2], [100 + W, -w / 2]], width: w, fronting: true }
    ring = rot(ring, deg); const rr = [{ ...road, line: rot(road.line as P[], deg) as [P, P] }]
    const o = { use, units: null, nearestStationM: st, overrun: 3 }
    const base = computeLocal(ring as Ring, rr, o)
    if (base.error || !base.designs.length) { errors++; continue }
    const A = base.designs[0].gfa
    const run = (active: Partial<Record<RuleId, boolean>>, mut?: () => () => void) => { const undo = mut?.(); try { const r = computeLocal(ring as Ring, rr, { ...o, active }); return r.designs[0]?.gfa ?? 0 } finally { undo?.() } }
    const off = (ids: RuleId[]) => Object.fromEntries(ids.map((i) => [i, false]))
    const gain = {
      FAR: run(off(['Z10-FAR'])),
      CLASS: run(off(['R-33-road'])),
      OPEN: run(off(OPEN)),
      SETBACK: run(off(SET)),
      HEIGHTLINE: run({}, () => { const p = paramsOf('R-55-cl44'); const r0 = p.ratio; p.ratio = 50; return () => { p.ratio = r0 } }),
      OFFICE: use === 'office' ? run(off(['Z10-USE-OFFICE'])) : A,
      ASSUMPTIONS: run({}, () => { const a = parameterDefaults.minFloorPlate, b = parameterDefaults.maxSlenderness; delete parameterDefaults.minFloorPlate; delete parameterDefaults.maxSlenderness; return () => { parameterDefaults.minFloorPlate = a; parameterDefaults.maxSlenderness = b } }),
    } as Record<string, number>
    const g = Object.fromEntries(Object.entries(gain).map(([k, v]) => [k, v / A - 1]))
    const binding = base.capacity.binding
    const map: Record<string, string[]> = { FAR: ['FAR'], class: ['CLASS'], road: ['CLASS'], use: ['OFFICE'], envelope: ['SETBACK', 'HEIGHTLINE'] }
    const named = map[binding]
    const real = Object.entries(g).filter(([, v]) => v > 0.02).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}+${Math.round(v * 100)}%`)
    const namedGain = Math.max(...named.map((k) => g[k]))
    const plot = Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
    const far = 8 * plot
    if (real.length === 0) { tally['co-binding/undetermined'] = (tally['co-binding/undetermined'] ?? 0) + 1; continue }
    decided++
    const mis = namedGain <= 0.02
    if (mis) { mismatches++; const k = `${binding} named, binds: ${real[0].split('+')[0]}`; tally[k] = (tally[k] ?? 0) + 1 }
    rows.push(`${mis ? 'MISMATCH' : 'ok      '} plot ${plot.toFixed(0)} m2 ${W.toFixed(1)}x${D.toFixed(1)} shape${shape.toFixed(2)} rot${deg} road ${w} ${use}${st !== null ? ' stn' + st : ''} | A ${A.toFixed(0)} (FAR ${far.toFixed(0)}, ${(100 * A / far).toFixed(0)}% of FAR) floors ${base.designs[0].floors.length} H ${base.designs[0].height} | named: ${binding} | relaxing raises A: ${real.join(' ') || 'none'} | "${siteSentence(base, w)}"`)
  }
  const sum = `plots ${N}, errors/no design ${errors}, decided ${decided}, mismatches ${mismatches} (${(100 * mismatches / decided).toFixed(1)}%)\n` + Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${v}  ${k}`).join('\n')
  writeFileSync(process.env.OUT!, sum + '\n\n' + rows.join('\n'))
  console.log(sum)
})
