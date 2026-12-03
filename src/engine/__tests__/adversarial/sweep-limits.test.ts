// Review pass 3 (verdict-3.md): S4/S5 re-attacked on new random plots (opt-in, ~30-60 min for 500):
//   SEED=9191 N=500 OUT=<file> npx vitest run sweep-limits
// The sentence now says "limited by <rules>: Design A is the largest design that keeps to them".
// Check that claim from outside: switch off every named rule (and named design assumption) at once and
// search again. If Design A does not grow by more than 0.5%, the named rules are not what stop it.
// Half the plots carry a second public road (rear or side), for S5. Also checks the S5 invariants:
// allowed space is never below Design A, and FAR is named only when A is within 1% of it.
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { computeLocal } from '../../engine'
import { siteSentence } from '../../display'
import { paramsOf } from '../../formulas'
import { parameterDefaults } from '../../../rules/schema'
import type { Ring, Road, RuleId, Use } from '../../types'
type P = [number, number]
let seed = Number(process.env.SEED ?? 9191); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const rot = (r: P[], deg: number): P[] => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return r.map(([x, y]) => [x * c - y * s, x * s + y * c]) }

it.skipIf(!process.env.OUT)('named limits vs what stops Design A', () => {
  const N = Number(process.env.N ?? 500); const rows: string[] = []; const tally: Record<string, number> = {}
  let checked = 0, wrong = 0, errors = 0, capBelowA = 0, farNamedFar = 0
  for (let t = 0; t < N; t++) {
    const W = 15 + rnd() * 75, D = 20 + rnd() * 75, w = [6, 8, 9.99, 10, 12, 15, 18, 25][Math.floor(rnd() * 8)]
    const shape = rnd(); const deg = Math.floor(rnd() * 360)
    let ring: P[] = shape < 0.6 ? [[0, 0], [W, 0], [W, D], [0, D]] : shape < 0.8 ? [[0, 0], [W, 0], [W, D * 0.5], [W * 0.5, D * 0.5], [W * 0.5, D], [0, D]] : [[0, 0], [W, 0], [W * 0.85, D], [W * 0.1, D]]
    const use: Use = rnd() < 0.8 ? 'condo' : 'office'
    const st = use === 'office' ? (rnd() < 0.5 ? 2000 : 300) : null
    const roads: Road[] = [{ line: [[-100, -w / 2], [100 + W, -w / 2]], width: w, fronting: true }]
    const second = rnd(); const w2 = [4, 6, 8, 10, 12][Math.floor(rnd() * 5)]
    let tag = ''
    if (shape < 0.6 && second < 0.25) { roads.push({ line: [[-100, D + w2 / 2], [100 + W, D + w2 / 2]], width: w2, fronting: false }); tag = ` +rear ${w2}` }
    else if (shape < 0.6 && second < 0.5) { roads.push({ line: [[-w2 / 2, -100], [-w2 / 2, D + 100]], width: w2, fronting: false }); tag = ` +side ${w2}` }
    ring = rot(ring, deg); const rr = roads.map((r) => ({ ...r, line: rot(r.line as P[], deg) as [P, P] }))
    const o = { use, units: null, nearestStationM: st, overrun: 3 }
    const base = computeLocal(ring as Ring, rr, o)
    if (base.error || !base.designs.length || !base.limit) { errors++; continue }
    const A = base.designs[0].gfa
    if (base.capacity.byEnvelope < A - 0.01) capBelowA++
    const ids = base.limit.ruleIds as RuleId[], as = base.limit.assumptions
    if (ids.includes('Z10-FAR' as RuleId) && A < 0.99 * base.capacity.byFar) farNamedFar++
    if (!ids.length && !as.length) { tally['nothing named'] = (tally['nothing named'] ?? 0) + 1; continue }
    // Switch off every named rule and assumption together.
    const p44 = paramsOf('R-55-cl44'); const r44 = p44.ratio
    const saved = as.map((k) => [k, parameterDefaults[k]] as const)
    if (ids.includes('R-55-cl44' as RuleId)) p44.ratio = 50
    for (const k of as) delete parameterDefaults[k]
    let relaxed = 0
    try { relaxed = computeLocal(ring as Ring, rr, { ...o, active: Object.fromEntries(ids.map((i) => [i, false])) }).designs[0]?.gfa ?? 0 }
    finally { p44.ratio = r44; for (const [k, v] of saved) parameterDefaults[k] = v }
    checked++
    const gain = relaxed / A - 1
    const bad = gain <= 0.005
    const key = [...ids, ...as].sort().join('+')
    if (bad) { wrong++; tally[key] = (tally[key] ?? 0) + 1 }
    const plot = Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
    rows.push(`${bad ? 'WRONG' : 'ok   '} plot ${plot.toFixed(0)} m2 ${W.toFixed(1)}x${D.toFixed(1)} shape${shape.toFixed(2)} rot${deg} road ${w}${tag} ${use}${st !== null ? ' stn' + st : ''} | A ${A.toFixed(0)} (${(100 * A / (8 * plot)).toFixed(0)}% of FAR) H ${base.designs[0].height} | named ${key} | named off: ${relaxed.toFixed(0)} (${gain >= 0 ? '+' : ''}${(100 * gain).toFixed(1)}%) | "${siteSentence(base, w)}"`)
  }
  const sum = `plots ${N}, error/no design ${errors}, checked ${checked}, named rules do not stop A ${wrong} (${(100 * wrong / Math.max(1, checked)).toFixed(1)}%), allowed space below A ${capBelowA}, FAR named with A under 99% ${farNamedFar}\n`
    + Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${v}  ${k}`).join('\n')
  writeFileSync(process.env.OUT!, sum + '\n\n' + rows.join('\n'))
  console.log(sum)
}, 7_200_000)
