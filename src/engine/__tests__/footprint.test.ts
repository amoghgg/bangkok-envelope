// Footprint module: buildableFootprint on non-rectangular plots.
import { describe, expect, it } from 'vitest'
import { analyse } from '../engine'
import { distToSeg, minDistToEdges } from '../geometry'
import type { Ring, Road } from '../types'

// L-plot: 40 x 30 at the front, 20 x 30 behind on the left; reflex corner at (0, 0).
const ell: Ring = [[-20, -30], [20, -30], [20, 0], [0, 0], [0, 30], [-20, 30]]
const road: Road[] = [{ line: [[-100, -36], [100, -36]], width: 12, fronting: true }]

describe('footprint on an L-shaped plot', () => {
  const s = analyse(ell, road, { use: 'condo', units: null, nearestStationM: null })
  for (const r of ['small', 'large'] as const) {
    it(`${r}: no point of the footprint is nearer than d to a side or rear boundary`, () => {
      const rs = s.regime[r]!
      expect(minDistToEdges(rs.footprint, s.ring, s.otherEdges)).toBeGreaterThanOrEqual(rs.dOther - 1e-6)
    })
    it(`${r}: the footprint keeps d away from the inside corner (0, 0)`, () => {
      const fp = s.regime[r]!.footprint
      let m = Infinity
      for (let i = 0; i < fp.length; i++) m = Math.min(m, distToSeg([0, 0], fp[i], fp[(i + 1) % fp.length]))
      expect(m).toBeGreaterThanOrEqual(s.regime[r]!.dOther - 1e-6)
    })
  }
})
