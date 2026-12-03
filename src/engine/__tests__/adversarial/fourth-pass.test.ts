// Adversarial review, fourth pass (docs/review/verdict-4.md): the V3/V4 limit definition checked
// independently on fixed plots. The builder's property test (limit.test.ts) reads the gains from
// `limit.effects`, which the engine computed itself, and re-applies the engine's own 1% cut-off, so it
// passes whatever those gains are (mutants M1, M2 in docs/review/limit-test-mutants.txt). This test
// relaxes each rule itself and never reads `effects`:
//   - each rules.json rule switched off alone with `active` (not the engine's groups);
//   - the height line also through its parameter (ratio 50);
//   - the fronting road widened by moving its centreline out (own geometry) to the next legal width;
//   - each design assumption by deleting its parameter.
// Ruled definition: a rule limits the plot if relaxing it alone grows Design A by more than 1%; every
// such rule is named; a named rule, relaxed alone, grows A by more than 1%.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../../engine'
import { paramsOf } from '../../formulas'
import { parameterDefaults } from '../../../rules/schema'
import raw from '../../../rules/rules.json'
import { rect, road, condo } from './helpers'
import type { Road, RuleId } from '../../types'

const ALL = ((raw as unknown as { rules: { id: string }[] }).rules).map((r) => r.id as RuleId)
const T = 0.01
const rear = (W: number, D: number, w: number): Road => ({ line: [[-100, D + w / 2], [W + 100, D + w / 2]], width: w, fronting: false })

type Case = { name: string; W: number; D: number; w: number; extra?: Road[]; o?: Record<string, unknown> }
const CASES: Case[] = [
  { name: '30 x 56.8 m condo, 12 m road (the builder\'s worked case)', W: 30, D: 56.8, w: 12 },
  { name: '70 x 24 m condo, 8 m road', W: 70, D: 24, w: 8 },
  { name: '60 x 50 m office, 8 m road, station 2 km (V3)', W: 60, D: 50, w: 8, o: { use: 'office', nearestStationM: 2000 } },
  { name: '73.8 x 25.9 m condo, 8 m road, 4 m road behind (V4)', W: 73.8, D: 25.9, w: 8, extra: [rear(73.8, 25.9, 4)] },
  { name: '40 x 60 m condo, 12 m road, 6 m road behind (S5 case)', W: 40, D: 60, w: 12, extra: [rear(40, 60, 6)] },
]

describe('V5 switching the height line off does not relax the fronting road\'s height line', () => {
  // engine.ts: the search places the front face with s.faceForHeight(h) (faceFor) whatever s.on('R-55-cl44')
  // says; only the other roads' planes are gated. So limitByRelaxation's 'height' run measures 0% wherever
  // the front road's line binds, and the sentence leaves the height line out.
  // The builder's worked case (REVIEW-2-FIXES.md): 30 x 56.8 m, 12 m road, A 20 floors, 63.0 m against a
  // 63.0 m line ("One more floor makes it 66 m, over the 63 m height line").
  const roads = [road(12)]
  const base = computeLocal(rect(30, 56.8), roads, condo)
  it('precondition: Design A stands exactly at the height line', () => {
    expect(base.designs[0].height).toBeCloseTo(63, 6)
  })
  it('with R-55-cl44 switched off, Design A is larger (relaxing the ratio gives 13,632 m2 = FAR)', () => {
    const off = computeLocal(rect(30, 56.8), roads, { ...condo, active: { 'R-55-cl44': false } })
    expect(off.designs[0].gfa).toBeGreaterThan(1.01 * base.designs[0].gfa) // engine: 11,268 m2, 63 m, unchanged
  })
  it('the limit names the height line', () => {
    expect(base.limit!.keys).toContain('height') // engine: boundary, road-18, planted; height measured 0.0%
  })
})

for (const c of CASES) {
  describe(`limit by relaxation, checked independently: ${c.name}`, () => {
    const o = { ...condo, ...(c.o ?? {}) }
    const front = (w: number) => road(w)
    const gfa = (roads: Road[], extra: Record<string, unknown> = {}, mut?: () => () => void) => {
      const undo = mut?.(); try { return computeLocal(rect(c.W, c.D), roads, { ...o, ...extra } as never).designs[0]?.gfa ?? 0 } finally { undo?.() }
    }
    const roads = [front(c.w), ...(c.extra ?? [])]
    const base = computeLocal(rect(c.W, c.D), roads, o as never)
    const A = base.designs[0].gfa
    const lim = base.limit!
    const height50 = () => { const p = paramsOf('R-55-cl44'); const r0 = p.ratio; p.ratio = 50; return () => { p.ratio = r0 } }
    // My own gain for each rule, relaxed alone.
    const mine: Record<string, number> = {}
    for (const id of ALL) mine[id] = gfa(roads, { active: { [id]: false } }, id === 'R-55-cl44' ? height50 : undefined) / A - 1
    const thr = [10, 18, ...((o.use as string) === 'office' ? [12] : [])].filter((x) => x > c.w + 1e-9).sort((a, b) => a - b)
    if (thr.length) mine[`road-${thr[0]}`] = gfa([front(thr[0]), ...(c.extra ?? [])]) / A - 1
    ;(c.extra ?? []).forEach((_, j) => { mine[`other-road-${j + 1}`] = gfa(roads.filter((__, k) => k !== j + 1)) / A - 1 })
    for (const k of ['minFloorPlate', 'maxSlenderness']) mine[`assume-${k}`] = gfa(roads, {}, () => { const v = parameterDefaults[k]; delete parameterDefaults[k]; return () => { parameterDefaults[k] = v } }) / A - 1
    const namedIds = new Set<string>([...lim.ruleIds, ...lim.keys.filter((k) => /^(road-|other-road-|assume-)/.test(k))])
    const roadNamed = lim.keys.some((k) => k.startsWith('road-'))
    const pct = (g: number) => `${(100 * g).toFixed(1)}%`

    it('every rule that grows Design A by more than 1% when I relax it alone is named', () => {
      const missed = Object.entries(mine).filter(([k, g]) => g > T && !namedIds.has(k) && !(k === 'R-33-road' && roadNamed)
        && !(k.startsWith('road-') && roadNamed)).map(([k, g]) => `${k} +${pct(g)}`)
      expect(missed, `named: ${lim.keys.join(', ')}`).toEqual([])
    })
    it('every named rule grows Design A by more than 1% when I relax it alone (or the pair, when "together")', () => {
      if (lim.together) {
        const ids = lim.ruleIds.filter((id) => !/^ROAD-OTHER/.test(id))
        expect(gfa(roads, { active: Object.fromEntries(ids.map((i) => [i, false])) }, ids.includes('R-55-cl44') ? height50 : undefined) / A - 1).toBeGreaterThan(T)
        return
      }
      const weak: string[] = []
      for (const k of lim.keys) {
        const e = lim.effects.find((x) => x.key === k)!
        const g = /^(road-|other-road-|assume-)/.test(k) ? mine[k]
          : gfa(roads, { active: Object.fromEntries(e.ruleIds.map((i) => [i, false])) }, e.ruleIds.includes('R-55-cl44' as RuleId) ? height50 : undefined) / A - 1
        if (!(g > T)) weak.push(`${k} ${pct(g ?? NaN)}`)
      }
      expect(weak).toEqual([])
    })
  })
}
