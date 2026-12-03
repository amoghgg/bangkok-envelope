// Adversarial review, second pass (docs/review/findings-2.md). Each `describe` named
// S<n> is a finding and fails on night-work 75a758d. Blocks named "holds" pass and
// record what was re-attacked and stood up.
import { describe, expect, it } from 'vitest'
import { computeLocal, analyse, measureBlock, bDifference } from '../../engine'
import { siteSentence } from '../../display'
import { randomPlot } from '../randomPlots'
import raw from '../cases.json'
import { rect, road, condo } from './helpers'
import type { Ring, Road } from '../../types'

describe('S4 the site sentence names a limit that is not what stops Design A', () => {
  // The user's two hand cases: a 30 x 56.8 m plot (1,704 m2).
  it('12 m road: "limited by its floor area ratio" while Design A is 17% under FAR', () => {
    const o = computeLocal(rect(30, 56.8), [road(12)], condo)
    const A = o.designs[0]
    // Engine: binding FAR, FAR 13,632 m2, Design A 11,268 m2 (20 floors, 63 m).
    if (/floor area ratio/.test(siteSentence(o, 12) ?? '')) expect(A.gfa).toBeGreaterThanOrEqual(0.98 * o.capacity.byFar)
  })
  it('8 m road: "setbacks and height line" while Design A sits at the under-23 m class height', () => {
    const o = computeLocal(rect(30, 56.8), [road(8)], condo)
    const A = o.designs[0]
    // Design A is 6 floors, 21 m: a 7th floor makes 24 m, over the class line the 8 m road imposes.
    expect(A.height + 3).toBeGreaterThanOrEqual(23)
    expect(siteSentence(o, 8)).toMatch(/23/)
  })
})

describe('S5 a marked second road cuts Design A by a third but capacity and the sentence ignore it', () => {
  // 40 x 60 m, 12 m road in front, a 6 m public road along the rear (as marked on the live site).
  const rear: Road = { line: [[-100, 63], [200, 63]], width: 6, fronting: false }
  const o = computeLocal(rect(40, 60), [road(12), rear], condo)
  it('precondition: the second road lowers Design A well under FAR', () => {
    expect(o.designs[0].gfa).toBeLessThan(0.8 * o.capacity.byFar) // 12,811 of 19,200 m2
  })
  it('capacity does not claim FAR binds when the second road\'s height line does', () => {
    expect(o.capacity.binding).not.toBe('FAR')
  })
  it('the allowed-space figure accounts for the second road', () => {
    expect(o.capacity.byEnvelope).toBeLessThan(0.8 * o.capacity.byFar)
  })
})

describe('S6 flats under 60 m2 are charged one parking space each (law and the panel: only flats of 60 m2 or more)', () => {
  const at = (f: number) => computeLocal(rect(40, 60), [road(8)], { ...condo, avgFlatSize: f }).designs[0]
  it('30 m2 flats: required parking is the 1-per-120 m2 floor, not 1 per flat', () => {
    const A = at(30)
    // Engine: 172 flats, 172 spaces (4,816 m2). BMA 2544 ข้อ 84(3) and rules.json minUnitArea 60.
    expect(A.parking.required).toBe(Math.ceil(A.flats.area / 120 - 1e-9))
  })
  it('59 m2 flats need no more parking than 60 m2 flats', () => {
    expect(at(59).parking.required).toBeLessThan(at(60).parking.required) // engine: 115 vs 114
  })
})

describe('S8 floor area left over after the flat/parking split is not counted for parking', () => {
  it('seed 50011 (office, 2,960.6 m2): 2,400.6 m2 is not parking, so 21 spaces are due, 20 are required', () => {
    const p = randomPlot(50011)
    const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3 })
    for (const d of o.designs) {
      const nonParking = d.gfa - d.parking.area
      if (d.gfa > 2000) expect(d.parking.required, `design ${d.id}`).toBeGreaterThanOrEqual(Math.ceil(nonParking / 120 - 1e-9))
    }
  })
})

describe('S12 golden Case C-area: the stated design is not the measured one', () => {
  const g = (raw as unknown as { golden: { id: string; input: { plot: Ring; roads: Road[]; use: 'condo'; units: null; nearestStationM: null }; design: { floors: number; gfa: number; height: number } }[] }).golden.find((x) => x.id === 'C-area')!
  const a = analyse(g.input.plot, g.input.roads, { use: g.input.use, units: null, nearestStationM: null, floorHeight: 3, overrun: 3 })
  const m = measureBlock(a, g.design)
  it('its floors add up to the stated 10,000 m2 (they are 6 x 1,344 = 8,064 m2)', () => {
    expect(m.largestFloor * g.design.floors).toBeCloseTo(g.design.gfa, 0)
  })
  it('a large-class block has its 6 m fire ring taken off the planted ground', () => {
    expect(m.planted).toBeLessThan(m.openGround) // measured with the small regime: planted = open = 1,056
  })
})

describe('S13 B "differs from A" on a planted-ground difference of half a square metre', () => {
  it('5.0 vs 5.5 m2 of planted ground, same floors and plate, is not a meaningful difference', () => {
    const c = (planted: number) => ({ m: { storeys: 6, planted, largestFloor: 1000 } }) as never
    expect(bDifference(c(5), c(5.5))).toEqual([])
  })
})

describe('holds: re-attacks that stood up', () => {
  it('seeds 130 and 169, and their neighbours, compute without a clipping failure', () => {
    for (const seed of [129, 130, 131, 168, 169, 170]) {
      const p = randomPlot(seed)
      const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3 })
      expect(o.error, `seed ${seed}`).not.toBe('clipping-failed')
    }
  })
  it('F1 by flat count: 150 flats entered on the 8,400 m2 plot never pass with parking short', () => {
    const o = computeLocal(rect(40, 60), [road(8)], { ...condo, units: 150 })
    for (const d of o.designs) {
      const pk = d.checks.find((k) => k.ruleId === 'PARK-BMA')!
      if (d.parking.provided < d.parking.required || d.parking.required < 150) expect(pk.status).toBe('fail')
    }
  })
})

describe('S14 a top plate exactly 10 m wide fails the 10 x 10 m roof deck', () => {
  // Plot 22 x 60 m, 12 m road: the large footprint is 22 - 6 - 6 = 10.000 m wide. largestSquare
  // finds 9.9999 (binary search) and the >= 10 test fails, so every high-rise is rejected and
  // Design A drops to 6 floors, 5,280 m2 (at 22.5 m wide A is 17 floors, 6,962 m2).
  it('a 10.000 m wide plate passes the roof deck check', () => {
    const o = computeLocal(rect(22, 60), [road(12)], condo)
    expect(o.designs[0].cls.highRise).toBe(true)
  })
  it('deckWithCore finds room on a 10 x 17.2 m top plate (deck 10 x 10, core 7.07 x 7.07 beside it)', async () => {
    const { deckWithCore } = await import('../../geometry')
    const f = { t: [1, 0], n: [0, 1] } as never
    expect(deckWithCore(f, [[0, 0], [10, 0], [10, 17.2], [0, 17.2]], 10, 50)).toBe('fits') // engine: 'no-room'
  })
})

describe('S15 snapping inflates plot area, so FAR is exceeded by up to 0.4 m2', () => {
  // Oracle sweep (1,500 plots): 74 designs over 8 x the true plot area; 27 a hair under BMA-52-1.
  it('seed 70042: Design A stays within 8 x the plot area as drawn (LLD tolerance 0.01 m2)', () => {
    const p = randomPlot(70042)
    const ring = p.ring as [number, number][]
    const plot = Math.abs(ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2
    const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, avgFlatSize: 60 })
    expect(o.designs[0].gfa).toBeLessThanOrEqual(8 * plot + 0.01) // engine: 55,858.23 vs 55,857.82
  })
})
