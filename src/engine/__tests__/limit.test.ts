// Group A1 (3 Dec): the site sentence names what actually stops Design A from being larger.
// Found by hand on production: a 1,704 m2 plot on Soi 35 at 12 m said "limited by FAR" with A at 9,559
// of 13,638 m2; at 8 m it said "setbacks and height line" with A at 6 floors and exactly 70% coverage.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { siteSentence } from '../display'
import { randomPlot } from './randomPlots'

const run = (W: number, D: number, w: number) => computeLocal([[0, 0], [W, 0], [W, D], [0, D]] as never,
  [{ line: [[-200, -w / 2], [300, -w / 2]], width: w, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)

describe('the site sentence names the real limit', () => {
  it('12 m road, A well under FAR: the sentence does not say FAR', () => {
    const o = run(40, 42.6, 12)
    expect(o.designs[0].gfa).toBeLessThan(0.99 * o.capacity.byFar) // precondition: the case found by hand
    const s = siteSentence(o as never, 12)!
    expect(s).not.toMatch(/floor area ratio|FAR/)
    expect(s).toMatch(/Design A/)
  })
  it('8 m road, A at 6 floors and 70% coverage: names the under-23 m class and the 30% open-ground rule', () => {
    const o = run(40, 42.6, 8)
    const s = siteSentence(o as never, 8)!
    expect(s).not.toMatch(/setbacks and height line/)
    expect(s).toMatch(/under 23 m/)
    expect(s).toMatch(/30% of the plot open/)
  })
  it('FAR is named only when A reaches FAR within 1%', () => {
    const o = run(40, 60, 12) // the Soi 35 example: A = 19,202 = FAR
    expect(o.designs[0].gfa).toBeGreaterThanOrEqual(0.99 * o.capacity.byFar)
    expect(siteSentence(o as never, 12)).toMatch(/floor area ratio/)
  })
})

describe('property: the named limit is a rule a larger variant of A breaks', () => {
  it('300 random plots', () => {
    let named = 0
    for (let i = 0; i < 300; i++) {
      const p = randomPlot(424200 + i)
      const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
      if (!o.designs.length || !o.limit) continue
      const A = o.designs[0]
      const lim = o.limit
      expect(lim.ruleIds.length + lim.assumptions.length, `plot ${i}: nothing named`).toBeGreaterThan(0)
      for (const id of lim.ruleIds) {
        expect(lim.variants.some((v) => v.fails.includes(id)), `plot ${i}: ${id} named but no variant breaks it`).toBe(true)
        expect(A.checks.find((k) => k.ruleId === id)?.status, `plot ${i}: ${id} named but A fails it`).not.toBe('fail')
        expect(lim.variants.every((v) => v.gfa > A.gfa || !Number.isFinite(v.gfa) || v.fails.length > 0), `plot ${i}`).toBe(true)
      }
      if (lim.ruleIds.includes('Z10-FAR' as never)) expect(A.gfa, `plot ${i}: FAR named below 99%`).toBeGreaterThanOrEqual(0.99 * o.capacity.byFar)
      named++
    }
    expect(named).toBeGreaterThan(100)
  }, 600000)
})
