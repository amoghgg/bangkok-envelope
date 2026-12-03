// Adversarial review, fourth pass (docs/review/verdict-4.md): is each space-shaping rule's off switch
// honoured in the search and in the allowed-space figure? Checked against an independent route: the
// rule neutralised through its own rules.json parameters (paramsOf, restored after), never through
// `active`. Where the neutralised rule binds (Design A grows by more than 1%), switching the rule off
// must give the same Design A and the same allowed space, within 1%.
// rule-off-audit.test.ts (builder) checks that the row reads 'off' and that nothing gets smaller; it
// passes when a switch is ignored in the search or in the allowed space (planted bugs R1-R4,
// docs/review/planted-4.txt). This file is the check that fails for them.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../../engine'
import { paramsOf } from '../../formulas'
import { rect, road, condo } from './helpers'
import type { Road, RuleId } from '../../types'

type P = Record<string, unknown>
const rear = (W: number, D: number, w: number): Road => ({ line: [[-100, D + w / 2], [W + 100, D + w / 2]], width: w, fronting: false })
/** Set params of `id` for the duration of `f`, then restore (deep copy). */
function withParams<T>(id: RuleId, edit: (p: P) => void, f: () => T): T {
  const p = paramsOf(id) as P
  const saved = JSON.parse(JSON.stringify(p))
  try { edit(p); return f() } finally { for (const k of Object.keys(p)) delete p[k]; Object.assign(p, saved) }
}
const NEUTRAL: [RuleId, (p: P) => void][] = [
  ['R-33-cl4', (p) => { p.distance = 0 }],
  ['R-SMALL-SIDE', (p) => { p.distance = 0 }],
  ['BMA-55', (p) => { p.distance = 0 }],
  ['R-55-cl41', (p) => { (p.general as P).roadUnder = 0; (p.tallTrigger as P).storeysOver = 1e6; (p.tallTrigger as P).heightOver = 1e6 }],
  ['BMA-52-1', (p) => { p.share = 0 }],
  ['R-55-cl44', (p) => { p.ratio = 50 }],
]
const PLOTS: { name: string; W: number; D: number; roads: Road[] }[] = [
  { name: '30 x 56.8, 12 m', W: 30, D: 56.8, roads: [road(12)] },
  { name: '40 x 42.6, 8 m', W: 40, D: 42.6, roads: [road(8)] },
  { name: '70 x 24, 8 m', W: 70, D: 24, roads: [road(8)] },
  { name: '40 x 60, 12 m + 6 m behind', W: 40, D: 60, roads: [road(12), rear(40, 60, 6)] },
  { name: '25 x 70, 15 m', W: 25, D: 70, roads: [road(15)] },
  { name: '60 x 50, 10 m', W: 60, D: 50, roads: [road(10)] },
  // Narrow, deep, small-class plots: where the 3 m side distance, the 1 m road setback (tall band,
  // 9.99 m road) and BMA-55's 2 m above 15 m bind without the open ground binding first.
  { name: '16 x 90, 9.99 m', W: 16, D: 90, roads: [road(9.99)] },
  { name: '15 x 60, 8 m', W: 15, D: 60, roads: [road(8)] },
  { name: '40 x 42.6, 9.99 m', W: 40, D: 42.6, roads: [road(9.99)] },
  { name: '20 x 80, 6 m', W: 20, D: 80, roads: [road(6)] },
]
const T = 0.01
const out = (W: number, D: number, roads: Road[], active?: Record<string, boolean>) => {
  const o = computeLocal(rect(W, D), roads, { ...condo, ...(active ? { active } : {}) })
  return { A: o.designs[0]?.gfa ?? 0, space: o.capacity.byEnvelope }
}

describe('off switches honoured in the search and the allowed space (independent route)', () => {
  for (const [id, neutralise] of NEUTRAL) {
    it(`${id}: off gives the same Design A and allowed space as the rule neutralised by its parameters`, () => {
      const binding: string[] = [], wrong: string[] = []
      for (const p of PLOTS) {
        const on = out(p.W, p.D, p.roads)
        const neutral = withParams(id, neutralise, () => out(p.W, p.D, p.roads))
        if (neutral.A <= (1 + T) * on.A) continue // the rule does not bind here
        binding.push(p.name)
        const off = out(p.W, p.D, p.roads, { [id]: false })
        if (Math.abs(off.A - neutral.A) > T * neutral.A) wrong.push(`${p.name}: Design A off ${off.A.toFixed(0)} vs neutralised ${neutral.A.toFixed(0)} (on ${on.A.toFixed(0)})`)
        if (Math.abs(off.space - neutral.space) > T * neutral.space) wrong.push(`${p.name}: allowed space off ${off.space.toFixed(0)} vs neutralised ${neutral.space.toFixed(0)} (on ${on.space.toFixed(0)})`)
      }
      expect(binding.length, `${id} binds on none of the plots: the check would be vacuous`).toBeGreaterThan(0)
      expect(wrong).toEqual([])
    }, 900000)
  }
})
