// Floor slices / capacity.byEnvelope (LLD §4 floorSlices + capacity).
// Slice k is taken at k x floor + overrun (decision 4, 3 Dec; LLD §4, GEOMETRY step 6).
import { describe, expect, it } from 'vitest'
import { analyse } from '../engine'
import type { Ring, Road } from '../types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]

describe('floor slices', () => {
  it('Case B, overrun 3 m: 6 slices, each capped at 2,400 - 720 = 1,680 -> 10,080', () => {
    // k = 1..6: heights 6..21 m (< 23); faces at max(2, h/2 - 8): 2 m for k <= 5, 2.5 m for k = 6.
    // Slice areas 34 x 55 = 1,870 (k <= 5) and 34 x 54.5 = 1,853 (k = 6), each capped at 1,680.
    const s = analyse(rect, road(8), { use: 'condo', units: null, nearestStationM: null, overrun: 3 })
    expect(s.capacity.byEnvelope).toBeCloseTo(10080, 1)
    expect(s.capacity.binding).toBe('class') // 10,080 > 9,999
  })
  it('floorsAtV: Case B at the 2 m line, overrun 3 m -> floor((20 - 3) / 3) = 5', () => {
    const s = analyse(rect, road(8), { use: 'condo', units: null, nearestStationM: null, overrun: 3 })
    expect(s.floorsAtV(2)).toBe(5)
  })
})
