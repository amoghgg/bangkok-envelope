// Review M9: a road given as a long line (as tiles give them) gives the same
// result as a short one along the plot.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import type { Ring, Road } from '../types'

const rect: Ring = [[0, 0], [50, 0], [50, 60], [0, 60]]
const opts = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }
const sig = (roads: Road[]) => JSON.stringify(computeLocal(rect, roads, opts).designs.map((d) => [d.regime, Math.round(d.gfa * 100), d.floors.length, d.checks.map((k) => k.status).join('')]))

describe('long road lines', () => {
  it.each([
    ['starts 1.2 km west', [-1200, 1300]],
    ['5 km long, plot at one end', [-10, 5000]],
    ['20 km either side', [-20000, 20000]],
  ])('%s: identical designs to a 300 m line', (_, [u0, u1]) => {
    const short = sig([{ line: [[-100, -6], [200, -6]], width: 12, fronting: true }])
    expect(sig([{ line: [[u0, -6], [u1, -6]], width: 12, fronting: true }])).toBe(short)
  })
  it('a long rear lane still caps the height (clipping keeps the part along the plot)', () => {
    const one = computeLocal(rect, [{ line: [[-100, -6], [200, -6]], width: 12, fronting: true }], opts)
    const two = computeLocal(rect, [{ line: [[-100, -6], [200, -6]], width: 12, fronting: true }, { line: [[-3000, 62], [3000, 62]], width: 4, fronting: false }], opts)
    expect(two.designs[0].gfa).toBeLessThan(one.designs[0].gfa)
  })
})
