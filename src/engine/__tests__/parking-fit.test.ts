// Review F1 (3 Dec): parking compares what the design PROVIDES inside its floor
// area with what is required, and can fail. Impossible inputs are rejected.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { splitParking } from '../formulas'
import type { Ring, Road } from '../types'

const rect = (W: number, D: number): Ring => [[0, 0], [W, 0], [W, D], [0, D]]
const road = (w: number): Road => ({ line: [[-100, -w / 2], [200, -w / 2]], width: w, fronting: true })
const run = (units: number | null, extra = {}) => computeLocal(rect(50, 40), [road(8)], { use: 'condo', units, nearestStationM: null, overrun: 3, ...extra })

describe('parking that cannot fit fails', () => {
  it('splitParking: 400 flats in 8,400 m2 provides at most the whole building, and says it falls short', () => {
    const p = splitParking(8400, 'condo', 400)
    expect(p.area).toBeLessThanOrEqual(8400)
    expect(p.provided).toBeLessThan(p.required)
  })
  it('400 flats on a 2,000 m2 plot: nothing is offered, every candidate fails PARK-BMA, and the reason is reported', () => {
    const o = run(400)
    expect(o.designs).toEqual([])
    expect(o.error).toBe('no-legal-design')
    expect(o.rejected?.checks.find((k) => k.ruleId === 'PARK-BMA')?.status).toBe('fail')
  })
  it('150 flats (need 9,000 m2 of flats at 60 m2 or more) on the same plot: nothing is offered', () => {
    expect(run(150).designs).toEqual([])
  })
  it('20 flats fit: designs are offered, parking provided equals required, flats hold 20 x 60 m2', () => {
    const o = run(20)
    expect(o.designs.length).toBeGreaterThan(0)
    for (const d of o.designs) {
      const k = d.checks.find((c) => c.ruleId === 'PARK-BMA')!
      expect(k.status).toBe('pass')
      expect(k.measured).toBeGreaterThanOrEqual(k.limit!)
      expect(d.parking.area).toBeLessThanOrEqual(d.gfa)
      expect(d.gfa - d.parking.area).toBeGreaterThanOrEqual(20 * 60)
    }
  })
})

describe('impossible inputs are rejected', () => {
  it.each([
    ['negative flats', { units: -1 }],
    ['fractional flats', { units: 2.5 }],
    ['zero flat size', { avgFlatSize: 0 }],
    ['zero floor height', { floorHeight: 0 }],
    ['negative overrun', { overrun: -1 }],
  ])('%s -> invalid-input', (_, x) => {
    const o = computeLocal(rect(50, 40), [road(8)], { use: 'condo', units: null, nearestStationM: null, overrun: 3, ...x } as never)
    expect(o.error).toBe('invalid-input')
  })
  it('a zero-width road -> invalid-input', () => {
    expect(computeLocal(rect(50, 40), [{ ...road(8), width: 0 }], { use: 'condo', units: null, nearestStationM: null }).error).toBe('invalid-input')
  })
})
