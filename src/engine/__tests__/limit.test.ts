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
    expect(s).toMatch(/open ground the rules require/) // rulings V3/V4: one phrase per relaxed group
  })
  it('FAR is named only when A reaches FAR within 1%', () => {
    const o = run(40, 60, 12) // the Soi 35 example: A = 19,202 = FAR
    expect(o.designs[0].gfa).toBeGreaterThanOrEqual(0.99 * o.capacity.byFar)
    expect(siteSentence(o as never, 12)).toMatch(/floor area ratio/)
  })
})

// Rulings V3/V4 (3 Dec): the limit is defined by test, not by larger variants (the earlier property here).
describe('property: every named limit, relaxed alone, lets A grow by over 1%; nothing left out does', () => {
  // CI runs this in three jobs of 100 plots (LIMIT_FROM 0, 100, 200; LIMIT_N 100): the same 300 plots
  // and per-plot assertions; each job needs at least 34 named (a third of 101, rounded up).
  const FROM = Number(process.env.LIMIT_FROM ?? 0), LN = Number(process.env.LIMIT_N ?? 300)
  it(`${LN} random plots from ${FROM}`, () => {
    let named = 0
    for (let i = FROM; i < FROM + LN; i++) {
      const p = randomPlot(424200 + i)
      const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
      if (!o.designs.length || !o.limit) continue
      const A = o.designs[0]
      const lim = o.limit
      expect(lim.keys.length, `plot ${i}: nothing named`).toBeGreaterThan(0)
      const gain = (k: string) => lim.effects.find((e) => e.key === k)!.gain
      if (!lim.together) {
        for (const k of lim.keys) expect(gain(k), `plot ${i}: ${k} named, gain ${gain(k)}`).toBeGreaterThan(0.01)
        const roadNamed = lim.keys.some((k) => k.startsWith('road-'))
        for (const e of lim.effects) if (!lim.keys.includes(e.key) && !(e.key === 'class' && roadNamed)) expect(e.gain, `plot ${i}: ${e.key} left out`).toBeLessThanOrEqual(0.01)
      } else for (const e of lim.effects) expect(e.gain, `plot ${i}: together but ${e.key}`).toBeLessThanOrEqual(0.01)
      if (lim.keys.includes('far')) expect(A.gfa, `plot ${i}: FAR named below 99%`).toBeGreaterThanOrEqual(0.99 * o.capacity.byFar)
      named++
    }
    // At least 101 of 300 (> 100); a 100-plot job needs at least a third of 101, rounded up: 34.
    expect(named).toBeGreaterThanOrEqual(Math.ceil((101 * LN) / 300))
  }, 3600000)
})
