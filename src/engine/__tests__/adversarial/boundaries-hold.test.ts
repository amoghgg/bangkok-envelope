// Adversarial review: thresholds attacked from both sides that the engine
// gets RIGHT. These pass on night-work 29663d3; they are the evidence behind
// "tested" in docs/review/coverage.md.
import { describe, expect, it } from 'vitest'
import { analyse, computeLocal } from '../../engine'
import { classify, cl41Setback, designHeight, r33Road, useCondition } from '../../formulas'
import { fireRingArea, frameFor } from '../../geometry'
import type { Ring } from '../../types'
import { condo, rect, road } from './helpers'

describe('height 22.99 / 23.00 m with the overrun included', () => {
  it('7 floors x 3 m + 1.99 m = 22.99 is small; + 2.00 m = 23.00 is high-rise', () => {
    expect(classify(designHeight(7, 3, 1.99), 0).highRise).toBe(false)
    expect(classify(designHeight(7, 3, 2.0), 0).highRise).toBe(true)
  })
  it('on an 8 m soi no offered design reaches 23 m, at either overrun', () => {
    for (const overrun of [1.99, 2.0]) for (const d of computeLocal(rect(50, 60), [road(8)], { ...condo, overrun }).designs) expect(d.height).toBeLessThan(23)
  })
})

describe('total floor area 9,999 / 9,999.5 / 10,000 / 30,000 / 30,001 m2', () => {
  it('class line', () => {
    expect(classify(0, 9999).extraLarge).toBe(false)
    expect(classify(0, 9999.5).extraLarge).toBe(false)
    expect(classify(0, 10000).extraLarge).toBe(true)
  })
  it('18 m road needed over 30,000 m2 only', () => {
    expect(r33Road(17.99, 50, 30000).status).toBe('pass')
    expect(r33Road(17.99, 50, 30001).status).toBe('fail')
    expect(r33Road(18, 50, 30001).status).toBe('pass')
  })
  it('100 x 100 m plot: 17.99 m road caps A at 30,000; 18 m road lets A pass it', () => {
    expect(computeLocal(rect(100, 100), [road(17.99)], condo).designs[0].gfa).toBeLessThanOrEqual(30000)
    expect(computeLocal(rect(100, 100), [road(18)], condo).designs[0].gfa).toBeGreaterThan(30000)
  })
  it('8 m soi: no offered design reaches 10,000 m2', () => {
    for (const d of computeLocal(rect(60, 60), [road(8)], condo).designs) expect(d.gfa).toBeLessThan(10000)
  })
})

describe('road widths 5.99 .. 20.01 m', () => {
  it('cl41 setback from the boundary, tall band', () => {
    const at = (w: number) => cl41Setback(w, 3, 10).fromBoundary
    expect(at(5.99)).toBeCloseTo(3.005, 6)
    expect(at(6)).toBeCloseTo(3, 6)
    expect(at(9.99)).toBeCloseTo(1.005, 6)
    expect(at(10)).toBeCloseTo(1, 6)
    expect(at(20)).toBeCloseTo(2, 6)
    expect(at(20.01)).toBeCloseTo(2, 6)
  })
  it('general band (2 storeys, 8 m): 5.99 m road 0.005 m, 6 m road 0', () => {
    expect(cl41Setback(5.99, 2, 8).fromBoundary).toBeCloseTo(0.005, 6)
    expect(cl41Setback(6, 2, 8).fromBoundary).toBe(0)
  })
  it('large class exists from 10 m, not at 9.99 m', () => {
    const regimes = (w: number) => analyse(rect(50, 60), [road(w)], condo).regimes
    expect(regimes(9.99)).toEqual(['small'])
    expect(regimes(10)).toEqual(['small', 'large'])
    for (const d of computeLocal(rect(50, 60), [road(9.99)], condo).designs) expect(d.regime).toBe('small')
  })
  it('office over 10,000 m2: 11.99 m road fails without a station, 12 m passes, station at 500 m passes', () => {
    const q = (w: number, st: number | null) => useCondition('office', { gfa: 12000, units: null, roadWidth: w, nearestStationM: st }).status
    expect(q(11.99, 2000)).toBe('fail')
    expect(q(12, 2000)).toBe('pass')
    expect(q(11.99, 500)).toBe('pass')
    expect(q(11.99, null)).toBe('manual')
  })
})

describe('frontage 11.99 / 12 m', () => {
  it('large class only from 12 m of straight frontage', () => {
    expect(analyse(rect(11.99, 80), [road(12)], condo).regimes).toEqual(['small'])
    expect(analyse(rect(12, 80), [road(12)], condo).regimes).toEqual(['small', 'large'])
  })
})

describe('side distances at the 9 m and 15 m steps', () => {
  it('BMA 55 asks 2 m only over 15 m; small-class side distance is 3 m at every height (cl50 2 m branch not used: conservative)', () => {
    for (const overrun of [0, 3]) {
      for (const d of computeLocal(rect(40, 50), [road(8)], { ...condo, overrun }).designs) {
        const b55 = d.checks.find((c) => c.ruleId === 'BMA-55')!
        expect(b55.limit).toBe(d.height > 15 ? 2 : 0)
        expect(d.checks.find((c) => c.ruleId === 'R-SMALL-SIDE')!.limit).toBe(3)
      }
    }
  })
})

describe('class logic on offered designs', () => {
  const plots: [Ring, number][] = [[rect(50, 60), 8], [rect(50, 60), 10], [rect(50, 60), 12], [rect(100, 100), 18], [rect(30, 80), 12]]
  it('derived class always matches the rule set it was checked under; no large design on a road under 10 m', () => {
    for (const [p, w] of plots) for (const d of computeLocal(p, [road(w)], condo).designs) {
      expect(d.regime).toBe(d.cls.highRise || d.cls.extraLarge ? 'large' : 'small')
      if (w < 10) expect(d.regime).toBe('small')
    }
  })
  it('every offered high-rise carries a passing 10 x 10 m roof-deck row', () => {
    for (const [p, w] of plots) for (const d of computeLocal(p, [road(w)], condo).designs.filter((x) => x.cls.highRise)) {
      const r = d.checks.find((c) => c.ruleId === 'R-33-roof')!
      expect(r.status).toBe('pass')
      expect(r.measured!).toBeGreaterThanOrEqual(10)
    }
  })
})

describe('fire ring against the plot edge', () => {
  const plot = rect(50, 60)
  const f = frameFor(road(12), [25, 30])
  it('building exactly 6 m from every boundary: the ring is the full 6 m band (2 x 6 x (38 + 48) + 4 x 36)', () => {
    expect(fireRingArea([[6, 6], [44, 6], [44, 54], [6, 54]], plot, f, 6)).toBeCloseTo(2 * 6 * (38 + 48) + 4 * 36, 3)
  })
  it('building 4 m from the side: ring clipped to the plot, and the large class never offers it (6 m clearance)', () => {
    const a = fireRingArea([[4, 6], [44, 6], [44, 54], [4, 54]], plot, f, 6)!
    expect(a).toBeLessThan(2 * 6 * (40 + 48) + 4 * 36)
    for (const d of computeLocal(plot, [road(12)], condo).designs.filter((x) => x.regime === 'large')) {
      expect(d.checks.find((c) => c.ruleId === 'R-33-cl4')!.measured!).toBeGreaterThanOrEqual(6 - 1e-6)
    }
  })
})

describe('open-space tests applied by class and use', () => {
  it('condo small: R-55-cl33 and BMA-52-1, no R-33-cl6; condo large adds R-33-cl6 at 30%; office large R-33-cl6 at 10%, no BMA-52-1', () => {
    const ids = (d: { checks: { ruleId: string }[] }) => d.checks.map((c) => c.ruleId)
    const c = computeLocal(rect(50, 60), [road(12)], condo).designs
    const small = c.find((d) => d.regime === 'small')!, large = c.find((d) => d.regime === 'large')!
    expect(ids(small)).toEqual(expect.arrayContaining(['R-55-cl33', 'BMA-52-1', 'Z10-OSR']))
    expect(ids(small)).not.toContain('R-33-cl6')
    expect(large.checks.find((x) => x.ruleId === 'R-33-cl6')!.limit).toBeCloseTo(0.3 * 3000, 6)
    const o = computeLocal(rect(60, 60), [road(12)], { use: 'office', units: null, nearestStationM: 300, overrun: 3 }).designs.find((d) => d.regime === 'large')!
    expect(o.checks.find((x) => x.ruleId === 'R-33-cl6')!.limit).toBeCloseTo(0.1 * 3600, 6)
    expect(ids(o)).not.toContain('BMA-52-1')
  })
})
