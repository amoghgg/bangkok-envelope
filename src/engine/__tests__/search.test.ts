// Design search: A is the most floor area, B the most planted ground near it.
import { parameterDefaults } from '../../rules/schema'
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import type { Ring, Road } from '../types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const run = (w: number) => computeLocal(rect, road(w), { use: 'condo', units: null, nearestStationM: null, overrun: 3 })

describe('design search', () => {
  it('Case B (8 m, overrun 3 m): A reaches the 9,999 m2 class cap in at most 6 floors', () => {
    // 6 floors x 1,666.5 at 21 m: face 21/2 - 8 = 2.5 m back, footprint 34 x 54.5 = 1,853 >= 1,666.5;
    // open 733.5 >= 720 (BMA 52(1)); planted 733.5 >= 200. So 9,999 is reachable.
    const A = run(8).designs[0]
    expect(A.gfa).toBeGreaterThan(9998)
    expect(A.gfa).toBeLessThanOrEqual(9999)
    expect(A.floors.length).toBeLessThanOrEqual(6)
  })
  it('Case A (12 m, overrun 3 m): A reaches at least 98% of FAR (19,200)', () => {
    // Reachable: plate 28 x 30 set 24 m back (72 m line), 6 m ring 2 x 6 x 58 + 144 = 840, planted 720 >= 384.
    const A = run(12).designs[0]
    expect(A.gfa).toBeGreaterThanOrEqual(0.98 * 19200)
  })
  // ruling (3 Dec, A/B minimum difference): B must differ meaningfully (2 floors, 10% planted, 10% plate);
  // a same-class B is no longer held within 10% of A's area when no candidate that close qualifies.
  it('B differs meaningfully from A and says how; across classes at 12 m', () => {
    for (const w of [8, 12]) {
      const [A, B] = run(w).designs
      expect(B).toBeDefined()
      expect(Math.abs(B.gfa - A.gfa) > 1 || B.floors.length !== A.floors.length).toBe(true)
      // Restored (review 2, (1) 26f0faa): the difference is checked on the designs' own values, against
      // the rules.json thresholds, never on the sentence. Planted ground is measured against the larger of
      // A's planted ground and the planted ground A must have (S13).
      const P = (k: string) => parameterDefaults[k] as number
      const plate = (d: typeof A) => Math.max(...d.floors.map((f) => Math.abs(f.ring.reduce((s, p, i, r) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2))
      const need = A.gfa * 0.04 * 0.5
      const floorsOk = Math.abs(B.floors.length - A.floors.length) >= P('bMinFloorsDiff')
      const plantedOk = Math.abs(B.plantedGround - A.plantedGround) / Math.max(A.plantedGround, need) >= P('bMinPlantedDiff') - 1e-9
      const plateOk = Math.abs(plate(B) - plate(A)) / plate(A) >= P('bMinPlateDiff') - 1e-9
      expect(floorsOk || plantedOk || plateOk, `w ${w}: B ${B.floors.length} floors, planted ${B.plantedGround}, plate ${plate(B)} vs A ${A.floors.length}, ${A.plantedGround}, ${plate(A)}`).toBe(true)
    }
    expect(run(12).designs.map((d) => d.regime).sort()).toEqual(['large', 'small'])
  })
  it('nothing offered fails a check', () => {
    for (const w of [8, 10, 12, 20]) for (const d of run(w).designs) expect(d.checks.filter((k) => k.status === 'fail')).toEqual([])
  })
})
