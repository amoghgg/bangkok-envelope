// Adversarial review: inputs where the engine OFFERS a design or reports
// "pass" although the rules forbid it. Each test fails on night-work 29663d3.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../../engine'
import { frameFor, largestSquare } from '../../geometry'
import type { Ring } from '../../types'
import { rect, road } from './helpers'

describe('F1 parking that cannot fit in the building is reported as pass', () => {
  // 50 x 40 m plot (2,000 m2) on an 8 m soi, condo with 400 flats entered.
  // BMA 84(3): 1 space per flat of 60 m2 or more -> 400 spaces x 28 m2 = 11,200 m2.
  // The building offered is 8,400 m2 in total. Parking cannot fit inside it.
  const out = computeLocal(rect(50, 40), [road(8)], { use: 'condo', units: 400, nearestStationM: null, overrun: 3 })

  // Ruling 3 (3 Dec): no legal design exists for 400 flats on this plot (hand check in
  // docs/REVIEW-FIXES.md: the largest legal building is 6 x 1,400 = 8,400 m2). Assert instead
  // that a design providing less parking than it requires fails PARK-BMA.
  it('a design with less parking provided than required fails PARK-BMA', () => {
    expect(out.designs).toEqual([])
    const r = out.rejected!
    expect(r.parking.provided).toBeLessThan(r.parking.required)
    expect(r.checks.find((c) => c.ruleId === 'PARK-BMA')!.status).toBe('fail')
  })
  it('no offered design needs more parking floor area than its whole floor area', () => {
    for (const d of out.designs) expect(d.parking.area).toBeLessThanOrEqual(d.gfa)
  })
  it('PARK-BMA does not say "pass" when the required parking exceeds the building', () => {
    for (const d of out.designs) {
      const row = d.checks.find((c) => c.ruleId === 'PARK-BMA')!
      if (d.parking.area > d.gfa) expect(row.status).not.toBe('pass')
    }
  })
  it('the flats left after parking can hold the flats entered (every flat counted at 60 m2 or more)', () => {
    // 50 x 40 plot, 150 flats: 150 x 28 = 4,200 m2 parking, leaving 4,200 m2 of flats for
    // 150 flats of 60 m2+ (9,000 m2). The engine offers it with PARK-BMA pass.
    const o = computeLocal(rect(50, 40), [road(8)], { use: 'condo', units: 150, nearestStationM: null, overrun: 3 })
    expect(o.designs.length).toBeGreaterThan(0)
    for (const d of o.designs) expect(d.gfa - d.parking.area).toBeGreaterThanOrEqual(150 * 60)
  })
})

describe('F5 (latent) roof-deck square test passes a U-shaped top plate', () => {
  // largestSquare intersects four corner-shifted copies of the plate. That is only the
  // erosion for CONVEX plates. U-shape: two 4 m arms 3 m apart on a 4 m base.
  // The largest square that truly fits is 4 x 4 m; the function returns about 10.96 m.
  it('returns at most 4 m for a U whose arms are 4 m wide', () => {
    const U: Ring = [[0, 0], [11, 0], [11, 12], [7, 12], [7, 4], [4, 4], [4, 12], [0, 12]]
    const f = frameFor({ line: [[-50, -5], [50, -5]], width: 10, fronting: true }, [5, 5])
    expect(largestSquare(f, U)).toBeLessThanOrEqual(4.01)
  })
})
