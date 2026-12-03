// Adversarial review: results that are not strictly a false pass but would
// mislead a client. Each test fails on night-work 29663d3.
import { describe, expect, it } from 'vitest'
import { analyse, computeLocal } from '../../engine'
import { splitParking } from '../../formulas'
import type { Ring } from '../../types'
import { condo, rect, road, rotate, rotateRoad, type P } from './helpers'

describe('M1 the same plot loses its footprint at about half of all orientations', () => {
  // 50 x 60 m plot, 12 m road. At 0 degrees both classes exist (A: 24,000 m2 high-rise).
  // Rotating plot and road together must not change anything.
  const at = (deg: number) => {
    const ring = rotate(rect(50, 60) as P[], deg) as Ring
    return { s: analyse(ring, [rotateRoad(road(12), deg)], condo), out: computeLocal(ring, [rotateRoad(road(12), deg)], condo) }
  }
  it('precondition: at 0 degrees both footprints exist and a high-rise is offered', () => {
    const { s, out } = at(0)
    expect(s.regime.small && s.regime.large).toBeTruthy()
    expect(out.designs.some((d) => d.regime === 'large')).toBe(true)
  })
  it('at 37 degrees the small footprint is not lost ("no-footprint: draw a larger plot")', () => {
    const { s, out } = at(37)
    expect(s.regime.small).toBeDefined()
    expect(out.error).toBeNull()
  })
  it('at 180 degrees the large footprint is not lost (high-rise silently dropped)', () => {
    const { s, out } = at(180)
    expect(s.regime.large).toBeDefined()
    expect(out.designs.some((d) => d.regime === 'large')).toBe(true)
  })
  it('across 0..355 degrees in 5 degree steps, every orientation keeps both footprints', () => {
    const lost: number[] = []
    for (let deg = 0; deg < 360; deg += 5) {
      const { s } = at(deg)
      if (!s.regime.small || !s.regime.large) lost.push(deg)
    }
    expect(lost).toEqual([])
  })
})

describe('M2 capacity line names FAR as binding when a road or use cap binds', () => {
  it('100 x 100 m condo plot on a 12 m road: capacity is not stated above the 30,000 m2 MR33 cap', () => {
    const out = computeLocal(rect(100, 100), [road(12)], condo)
    const c = out.capacity
    // App.tsx prints "FAR allows 80,000 m2 ... Binding: FAR"; design A is 30,000 m2.
    expect(Math.min(c.byEnvelope, c.byFar, c.byClass ?? Infinity)).toBeLessThanOrEqual(30000)
    expect(c.binding).not.toBe('FAR')
  })
  it('60 x 60 m office on a 10 m road, station 2 km away: capacity is not stated above 10,000 m2', () => {
    const out = computeLocal(rect(60, 60), [road(10)], { use: 'office', units: null, nearestStationM: 2000, overrun: 3 })
    const c = out.capacity
    expect(Math.min(c.byEnvelope, c.byFar, c.byClass ?? Infinity)).toBeLessThanOrEqual(10000)
  })
})

describe('M5 a corner plot with two fronting roads is computed, not blocked', () => {
  // Ruling 1 (3 Dec): decision 1 wins over EDGE-CASES §2. A corner plot is computed
  // conservatively and its height check reads "needs review: clauses 45 and 46 may allow more".
  it('two fronting roads: a conservative design, height check "needs review: clauses 45 and 46 may allow more"', () => {
    const east = { line: [[56, -100], [56, 200]] as [P, P], width: 12, fronting: true }
    const out = computeLocal(rect(50, 60), [road(12), east], condo)
    const one = computeLocal(rect(50, 60), [road(12)], condo)
    expect(out.error).toBeNull()
    expect(out.designs.length).toBeGreaterThan(0)
    expect(out.designs[0].gfa).toBeLessThanOrEqual(one.designs[0].gfa) // conservative: never more than one road allows
    for (const d of out.designs) {
      const h = d.checks.find((c) => c.ruleId === 'R-55-cl44')!
      expect(h.status).toBe('manual')
      expect(h.label).toMatch(/needs review: clauses 45 and 46 may allow more/)
    }
  })
})

describe('M6 a design checked with a rule switched off carries no sign of it in its summary', () => {
  it('R-33-road off on an 8 m soi: the offered high-rise says so in its goal line', () => {
    const out = computeLocal(rect(50, 60), [road(8)], { ...condo, active: { 'R-33-road': false } })
    const A = out.designs[0]
    expect(A.checks.some((c) => c.status === 'off')).toBe(true) // precondition
    expect(A.goal).toMatch(/off|not checked|unchecked/i)
  })
})

describe('M7 large-building parking line is taken on the floor area without parking', () => {
  // RULES.md: "Large building (BMA: over 2,000 m2)". A 2,400 m2 condo is over 2,000 m2 in
  // total, but splitParking treats 2,000 m2 of flats + 280 m2 parking as NOT a large building,
  // so the 1 per 120 m2 floor never applies. Depends on which floor area the 2,000 m2 line uses
  // (not stated in rules.json); see findings.md M7.
  it('2,400 m2 condo with 10 flats: at least ceil(flats / 120) spaces once the building exceeds 2,000 m2', () => {
    const p = splitParking(2400, 'condo', 10)
    expect(p.spaces).toBeGreaterThanOrEqual(Math.ceil(p.flats / 120))
  })
})

describe('M8 the 6 m clearance row claims the basement was checked', () => {
  it('no basement is modelled, so the R-33-cl4 label does not say "basement included"', () => {
    const out = computeLocal(rect(50, 60), [road(12)], condo)
    const row = out.designs.find((d) => d.regime === 'large')!.checks.find((c) => c.ruleId === 'R-33-cl4')!
    expect(row.label).not.toMatch(/basement included/)
  })
})

describe('M9 (latent) a road given as a long segment wipes out the footprint', () => {
  it('a road line starting 1.2 km from the plot gives the same result as a short one', () => {
    const short = computeLocal(rect(50, 60), [road(12)], condo)
    const long = computeLocal(rect(50, 60), [road(12, -1200, 1300)], condo)
    expect(short.error).toBeNull()
    expect(long.error).toBeNull() // halfPlaneV is only 1 km either side of the road's START point
  })
})

describe('M10 candidates dropped because a calculation failed are never shown to the reader', () => {
  // 50 x 60 m plot, 12 m road, rotated 17 degrees: 5 large candidates are disqualified
  // ("fire-road ground could not be modelled"). The only trace is console.warn
  // (engine.ts:856); no rule note, error or design line says the search was cut short.
  // Ruling 5 (3 Dec): after M1 nothing fails at 17 degrees. Assert that; the display of
  // dropped candidates is tested in src/engine/__tests__/dropped-visible.test.ts.
  it('no candidate is dropped at 17 degrees', () => {
    const ring = rotate(rect(50, 60) as P[], 17) as Ring
    const out = computeLocal(ring, [rotateRoad(road(12), 17)], condo)
    expect(out.disqualified).toEqual([])
    expect(out.designs.some((d) => d.regime === 'large')).toBe(true)
  })
})
