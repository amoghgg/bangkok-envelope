// Pillar 1a (3 Dec): the two plots the property test found ending in clipping-failed.
// Cause: each setback strip's outer edge lay exactly on the plot boundary, so the
// clipping library met near-collinear overlapping segments after rotation.
import { describe, expect, it } from 'vitest'
import { randomPlot } from './randomPlots'
import { computeLocal } from '../engine'
import { buildableFootprint, area } from '../geometry'
import type { Ring } from '../types'

describe('setback strips never share an edge with the plot', () => {
  for (const seed of [130, 169]) {
    it(`seed ${seed} computes without a calculation error`, () => {
      const p = randomPlot(seed)
      const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
      expect(o.error).not.toBe('clipping-failed')
    })
  }
  it('the footprint is unchanged by the fix: a 40 x 60 rectangle with 6 m all round is 28 x 48', () => {
    const fp = buildableFootprint([[0, 0], [40, 0], [40, 60], [0, 60]] as Ring, [6, 6, 6, 6])!
    expect(area(fp)).toBeCloseTo(28 * 48, 6)
  })
  it('an L-plot keeps its inner-corner distance (the margin stays inside the corner disc)', () => {
    const L: Ring = [[0, 0], [40, 0], [40, 20], [20, 20], [20, 40], [0, 40]]
    const fp = buildableFootprint(L, [3, 3, 3, 3, 3, 3])!
    // every footprint vertex at least 3 m from the reflex corner (20, 20)
    for (const v of fp) expect(Math.hypot(v[0] - 20, v[1] - 20)).toBeGreaterThanOrEqual(3 - 1e-6)
    // and the area matches the version before the fix (strip-only cut is exact here)
    expect(area(fp)).toBeCloseTo(757.8217887283442, 6) // area before the fix
  })
})
