// M1 (review, 3 Dec): results must not depend on plot orientation.
// The same plot and road, rotated together through 72 bearings (5 degree
// steps), give identical areas, designs and check results to 0.01 m2.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { computeLocal, type EngineResult } from '../engine'
import { toLocal } from '../project'
import type { Ring, Road } from '../types'

type P = [number, number]
const rot = (p: P, deg: number): P => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]
}
const opts = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }

function summary(o: EngineResult) {
  return {
    error: o.error,
    footprint: o.footprint ? Math.round(Math.abs(o.footprint.reduce((s, p, i, r) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) / 2) * 100) / 100 : null,
    designs: o.designs.map((d) => ({
      id: d.id, regime: d.regime, floors: d.floors.length, height: d.height,
      gfa: Math.round(d.gfa * 100) / 100,
      checks: d.checks.map((k) => `${k.ruleId}:${k.status}`).join(' '),
    })),
  }
}

function sweep(ring: Ring, road: Road) {
  const base = summary(computeLocal(ring, [road], opts))
  const differ: number[] = []
  for (let deg = 5; deg < 360; deg += 5) {
    const r = ring.map((p) => rot(p as P, deg)) as Ring
    const rd = { ...road, line: road.line.map((p) => rot(p as P, deg)) as [P, P] }
    if (JSON.stringify(summary(computeLocal(r, [rd], opts))) !== JSON.stringify(base)) differ.push(deg)
  }
  return { base, differ }
}

describe('orientation does not change the result (72 bearings)', () => {
  it('50 x 60 m plot, 12 m road: same designs at every bearing, both classes offered', () => {
    const { base, differ } = sweep([[0, 0], [50, 0], [50, 60], [0, 60]], { line: [[-100, -6], [200, -6]], width: 12, fronting: true })
    expect(base.error).toBeNull()
    expect(base.designs.map((d) => d.regime).sort()).toEqual(['large', 'small'])
    expect(differ).toEqual([])
  }, 60_000)
  it('the Soi 39 plot (irregular, five corners), 8 m road on its west side: same designs at every bearing', () => {
    const ll = JSON.parse(readFileSync('src/state/__tests__/fixtures/soi39-plot.json', 'utf8')) as P[]
    const ring = toLocal(ll).ring as Ring
    // edges 3 and 4 (index 2, 3) face the soi; the road centreline 4 m outside their chord
    const a = ring[2], b = ring[4]
    const t: P = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...t), n: P = [t[1] / L, -t[0] / L]
    const road: Road = { line: [[a[0] + n[0] * 4 - t[0] * 3, a[1] + n[1] * 4 - t[1] * 3], [b[0] + n[0] * 4 + t[0] * 3, b[1] + n[1] * 4 + t[1] * 3]], width: 8, fronting: true }
    const { base, differ } = sweep(ring, road)
    expect(base.error).toBeNull()
    expect(base.designs.length).toBeGreaterThan(0)
    expect(differ).toEqual([])
  }, 60_000)
})
