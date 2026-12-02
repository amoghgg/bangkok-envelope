// Decision 5 (3 Dec): the 2,000 m2 large-building parking line is measured on
// TOTAL building area (status ASSUMED); the 1-per-120 rate is taken on the
// non-parking floor area (decision 6).
import { describe, expect, it } from 'vitest'
import { parkingFor, splitParking } from '../formulas'
import { computeLocal } from '../engine'

describe('2,000 m2 line on total building area', () => {
  it('2,400 m2 building, 1,924 m2 of flats: large building, 17 spaces (ceil(1,924 / 120))', () => {
    const p = splitParking(2400, 'condo', 10)
    expect(p.flats + p.area).toBeLessThanOrEqual(2400)
    expect(p.required).toBe(Math.ceil(p.flats / 120))
    expect(p.required).toBe(17)
  })
  it('parkingFor: 1,950 m2 non-parking in a 2,100 m2 building is large; in a 2,000 m2 building it is not', () => {
    expect(parkingFor('office', 1950, null, 2100).largeBuilding).toBe(true)
    expect(parkingFor('office', 1950, null, 2000).largeBuilding).toBe(false)
  })
  it('the PARK-BMA row says the 2,000 m2 line is read on total floor area and is assumed', () => {
    const o = computeLocal([[0, 0], [50, 0], [50, 60], [0, 60]], [{ line: [[-100, -4], [200, -4]], width: 8, fronting: true }], { use: 'condo', units: null, nearestStationM: null, overrun: 3, avgFlatSize: 80 })
    const k = o.designs[0].checks.find((c) => c.ruleId === 'PARK-BMA')!
    expect(k.label).toMatch(/over 2,000 m2 of total floor area \(assumed reading\)/)
  })
})
