// Pillar 1c (3 Dec): EDGE-CASES rows the engine did not handle or test.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import type { RuleId } from '../types'
import { ledger } from '../../rules/schema'

type P = [number, number]
const road = (w: number, line: [P, P] = [[-200, -w / 2], [300, -w / 2]]) => ({ line, width: w, fronting: true })
const base = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3, floorHeight: 3 }
const run = (ring: P[], w: number, extra = {}, line?: [P, P]) => computeLocal(ring as never, [road(w, line)], { ...base, ...extra } as never)

describe('setbacks split the footprint in two', () => {
  it('a dumbbell plot whose neck the side distances close: the result says it uses the largest piece', () => {
    // two 30 x 30 squares joined by a 4 m wide neck; 3 m side distances close the neck
    const ring: P[] = [[0, 0], [30, 0], [30, 13], [40, 13], [40, 0], [70, 0], [70, 30], [40, 30], [40, 17], [30, 17], [30, 30], [0, 30]]
    const o = run(ring, 8)
    expect(o.footprintNote).toMatch(/split the buildable ground into 2 pieces/)
    expect(o.footprintNote).toMatch(/designs use the largest/)
  })
  it('a plain rectangle has no such note', () => {
    expect(run([[0, 0], [40, 0], [40, 60], [0, 60]], 8).footprintNote).toBeNull()
  })
})

describe('setbacks consume the plot', () => {
  it('a 6 m lot: the sentence names the side distances and the width they need', () => {
    const o = run([[0, 0], [6, 0], [6, 30], [0, 30]], 8)
    expect(o.error).toBe('no-footprint')
    expect(o.footprintNote).toMatch(/3 m from each side boundary/)
    expect(o.footprintNote).toMatch(/at least 7\.5 m wide/) // C11: the real minimum (6 + 36 / 25), not the 6 m it already has
  })
  it('a shallow lot: the road setback and rear distance leave nothing', () => {
    const o = run([[0, 0], [40, 0], [40, 5], [0, 5]], 8)
    expect(o.error).toBe('no-footprint')
    expect(o.footprintNote).toMatch(/road setback of 2 m/)
  })
})

// Only one design: rare on real plots (none on a 6 x 4 x 3 grid of rectangles), so it is a
// property invariant in property.test.ts: a lone design always says why there is no B.

describe('a road not parallel to the front edge', () => {
  it('the height line follows the road itself: every plate corner within 2 x its distance to the far side', () => {
    // road at 15 degrees to the front edge, 8 m wide, 4 m off the plot's front left corner
    const t = (15 * Math.PI) / 180
    const line: [P, P] = [[-200 * Math.cos(t), -200 * Math.sin(t) - 6], [300 * Math.cos(t), 300 * Math.sin(t) - 6]]
    const o = run([[0, 0], [40, 0], [40, 60], [0, 60]], 8, {}, line)
    expect(o.designs.length).toBeGreaterThan(0)
    const [a, b] = line, L = Math.hypot(b[0] - a[0], b[1] - a[1])
    const far = (p: P) => Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / L + 4
    for (const d of o.designs) {
      const top = d.floors[d.floors.length - 1]
      for (const v of top.ring) expect(d.height).toBeLessThanOrEqual(2 * far(v as P) + 1e-3)
    }
  })
})

describe('every rule switched off', () => {
  it('runs, marks every row off or needs review, and never reads as an overall pass', () => {
    const active = Object.fromEntries(ledger.rules.map((r) => [r.id, false])) as Partial<Record<RuleId, boolean>>
    const o = run([[0, 0], [40, 0], [40, 60], [0, 60]], 12, { active })
    for (const d of o.designs) {
      expect(d.checks.every((k) => k.status === 'off' || k.status === 'manual'), d.checks.filter((k) => k.status !== 'off' && k.status !== 'manual').map((k) => k.ruleId).join()).toBe(true)
      expect(d.goal).toMatch(/switched off/)
    }
  })
})

describe('frontage under 12 m', () => {
  it('the large class is skipped and the reason is shown', () => {
    const o = run([[0, 0], [11.9, 0], [11.9, 80], [0, 80]], 12)
    const r = o.rules.find((x) => x.ruleId === 'R-33-road')!
    expect(r.note).toMatch(/frontage 11\.9 m rules out buildings of 23 m or 10,000 m2 and more/)
  })
})
