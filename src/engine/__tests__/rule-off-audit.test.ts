// V5 audit (review 4): every rule in rules.json can be switched off, and its off state is honoured:
// (1) its check row on every design offered and the best rejected says 'off' (shown as switched off), never pass, fail or manual; (2) the rules that shape the
// space (setbacks, clearances, the height line, the class line) never make a design smaller when
// switched off, on plots where they bind (each relaxation is the user's switch, not the engine's own).
import { describe, expect, it } from 'vitest'
import rules from '../../rules/rules.json'
import { computeLocal } from '../engine'
import type { RuleId } from '../types'

const ids = ((rules as { rules?: { id: string }[] }).rules ?? (rules as unknown as { id: string }[])).map((r) => r.id as RuleId)
const rect = (W: number, D: number) => [[0, 0], [W, 0], [W, D], [0, D]] as never
const road = (w: number) => [{ line: [[-200, -w / 2], [300, -w / 2]], width: w, fronting: true }] as never
const run = (W: number, D: number, w: number, use: string, off: RuleId[] = [], station: number | null = null) =>
  computeLocal(rect(W, D), road(w), { use, units: null, nearestStationM: station, overrun: 3, floorHeight: 3, active: Object.fromEntries(off.map((x) => [x, false])) } as never)
const PLOTS: [number, number, number, string, number | null][] = [[30, 56.8, 12, 'condo', null], [40, 42.6, 8, 'condo', null], [40, 60, 10, 'office', 1100]]

describe('every rule switched off is honoured (V5 audit)', () => {
  it(`rules.json has ${ids.length} rules`, () => expect(ids.length).toBeGreaterThan(20))
  for (const id of ids) {
    it(`${id} off: its row reads 'off' on the designs and the best rejected`, () => {
      for (const [W, D, w, use, st] of PLOTS) {
        const o = run(W, D, w, use, [id], st)
        for (const d of o.designs) expect(d.checks.filter((k) => k.ruleId === id).map((k) => k.status), `${id} on design ${d.id}`).toEqual(d.checks.some((k) => k.ruleId === id) ? ['off'] : [])
        if (o.rejected) for (const k of o.rejected.checks.filter((k) => k.ruleId === id)) expect(k.status, `${id} on rejected`).toBe('off')
      }
    }, 120000)
  }
  // Where the 30 x 56.8 m, 12 m road plot is held by the height line (REVIEW-2-FIXES hand case: 63 m line).
  it('the height line off lets the 30 x 56.8 m plot grow (the user\'s switch, V5)', () => {
    expect(run(30, 56.8, 12, 'condo', ['R-55-cl44']).designs[0].gfa).toBeGreaterThan(run(30, 56.8, 12, 'condo').designs[0].gfa * 1.01)
  }, 120000)
  for (const id of ['R-55-cl41', 'R-33-cl4', 'R-SMALL-SIDE', 'BMA-55', 'R-33-road'] as RuleId[]) {
    it(`${id} off never makes Design A smaller on the three plots`, () => {
      for (const [W, D, w, use, st] of PLOTS) {
        const on = run(W, D, w, use, [], st).designs[0]?.gfa ?? 0
        const off = run(W, D, w, use, [id], st).designs[0]?.gfa ?? 0
        expect(off, `${id} on ${W} x ${D}, ${w} m`).toBeGreaterThanOrEqual(on - 1)
      }
    }, 300000)
  }
})
