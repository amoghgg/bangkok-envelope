// Allowed-space solid (LLD §4 envelopeMesh): top = min of the road planes
// (and the flat cap in the small class), walls down to the ground.
import { describe, expect, it } from 'vitest'
import { analyse, envelopeMesh } from '../engine'
import type { Ring, Road } from '../types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const site = (w: number) => analyse(rect, road(w), { use: 'condo', units: null, nearestStationM: null })

function topAt(mesh: { positions: Float32Array }, x: number, y: number): number {
  // highest vertex z at (x, y), within 1 cm
  let z = -Infinity
  const p = mesh.positions
  for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - x) < 0.01 && Math.abs(p[i + 1] - y) < 0.01) z = Math.max(z, p[i + 2])
  return z
}

describe('envelope mesh', () => {
  it('Case A, large class: a wedge, 36 m at the face (y -24) and 132 m at the back (y 24)', () => {
    const m = envelopeMesh(site(12), 'large')!
    expect(topAt(m, -14, -24)).toBeCloseTo(36, 3)
    expect(topAt(m, 14, 24)).toBeCloseTo(132, 3)
    expect(m.indices.length % 3).toBe(0)
  })
  it('Case B, small class: 20 m at the 2 m line, flat at 23 m from y -26.5 back', () => {
    const m = envelopeMesh(site(8), 'small')!
    expect(topAt(m, -17, -28)).toBeCloseTo(20, 3)
    expect(topAt(m, 17, 27)).toBeCloseTo(23, 3)
    expect(topAt(m, -17, -26.5)).toBeCloseTo(23, 3) // the kink where the slope meets the cap
    let zmax = 0
    for (let i = 2; i < m.positions.length; i += 3) zmax = Math.max(zmax, m.positions[i])
    expect(zmax).toBeCloseTo(23, 3)
  })
  it('every vertex sits over the footprint and at or above the ground', () => {
    const s = site(8)
    const m = envelopeMesh(s, 'small')!
    for (let i = 0; i < m.positions.length; i += 3) {
      expect(Math.abs(m.positions[i])).toBeLessThanOrEqual(17 + 1e-3)
      expect(m.positions[i + 1]).toBeGreaterThanOrEqual(-28 - 1e-3)
      expect(m.positions[i + 2]).toBeGreaterThanOrEqual(0)
    }
  })
  it('compute() returns the mesh of design A\'s class', async () => {
    const { computeLocal } = await import('../engine')
    const o = computeLocal(rect, road(8), { use: 'condo', units: null, nearestStationM: null })
    expect(o.mesh).not.toBeNull()
    expect(o.mesh!.positions.length).toBeGreaterThan(0)
  })
})
