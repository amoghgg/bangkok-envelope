// Height field: MR55 ข้อ 44, 2 x distance to the far side of the road.
import { describe, expect, it } from 'vitest'
import { analyse } from '../engine'
import type { Ring, Road } from '../types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const site = (w: number) => analyse(rect, road(w), { use: 'condo', units: null, nearestStationM: null })

describe('height field', () => {
  it('Case A: 2 x (12 + 6) = 36 m at the large-class face, y = -24', () => {
    expect(site(12).limitAt([0, -24])).toBeCloseTo(36, 9)
  })
  it('Case B: 2 x (8 + 2) = 20 m at 2 m back, y = -28', () => {
    expect(site(8).limitAt([5, -28])).toBeCloseTo(20, 9)
  })
  it('the limit rises 2 m per metre back and does not depend on x', () => {
    const s = site(8)
    expect(s.limitAt([-15, 10]) - s.limitAt([12, 0])).toBeCloseTo(20, 9)
  })
  it('limitAt and heightAtV agree everywhere on the plot', () => {
    const s = site(10)
    for (const y of [-30, -12.5, 0, 29]) expect(s.limitAt([3, y])).toBeCloseTo(s.heightAtV(y + 30), 9)
  })
  it('two roads: the lower limit wins (a lane behind the plot)', () => {
    const s = analyse(rect, [...road(20), { line: [[-100, 33], [100, 33]], width: 6, fronting: false }], { use: 'condo', units: null, nearestStationM: null })
    // 5 m from the rear boundary: lane limit 2 x (5 + 6) = 22; front 2 x (55 + 20) = 150
    expect(s.limitAt([0, 25])).toBeCloseTo(22, 9)
  })
})
