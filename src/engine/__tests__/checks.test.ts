// runChecks row by row: each measured value set just either side of its limit.
import { describe, expect, it } from 'vitest'
import { analyse, measureBlock, runChecks, type Measure, type Site } from '../engine'
import type { Ring, Road, Use } from '../types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const site = (w: number, use: Use = 'condo') => analyse(rect, road(w), { use, units: null, nearestStationM: null, overrun: 3 })
const small = (s: Site, o: Partial<Measure> = {}): Measure => ({ ...measureBlock(s, { floors: 6, gfa: 9000, height: 21 }), ...o })
const large = (s: Site, o: Partial<Measure> = {}): Measure => ({ ...measureBlock(s, { floors: 11, gfa: 12000, height: 36 }), ...o })
const st = (s: Site, m: Measure, id: string) => runChecks(s, m).filter((k) => k.ruleId === id).map((k) => k.status).join(',')

describe('check rows', () => {
  const s8 = site(8), s12 = site(12)
  it('R-55-cl41 measures the ROAD-side distance: 2 m on an 8 m road', () => {
    expect(st(s8, small(s8, { frontDist: 2, otherDist: 3 }), 'R-55-cl41')).toBe('pass')
    expect(st(s8, small(s8, { frontDist: 1.99, otherDist: 3 }), 'R-55-cl41')).toBe('fail')
  })
  it('R-SMALL-SIDE measures the side/rear distance: 3 m', () => {
    expect(st(s8, small(s8, { frontDist: 2, otherDist: 2.99 }), 'R-SMALL-SIDE')).toBe('fail')
    expect(st(s8, small(s8, { frontDist: 0, otherDist: 3 }), 'R-SMALL-SIDE')).toBe('pass')
  })
  it('BMA-55: over 15 m, 2 m all round (road side included)', () => {
    expect(st(s8, small(s8, { frontDist: 1.99, otherDist: 3 }), 'BMA-55')).toBe('fail')
    expect(st(s8, small(s8, { frontDist: 2, otherDist: 2 }), 'BMA-55')).toBe('pass')
  })
  it('R-33-cl4: 6 m from every boundary, road side included', () => {
    expect(st(s12, large(s12, { frontDist: 5.99, otherDist: 6 }), 'R-33-cl4')).toBe('fail')
    expect(st(s12, large(s12, { frontDist: 6, otherDist: 5.99 }), 'R-33-cl4')).toBe('fail')
    expect(st(s12, large(s12, { frontDist: 6, otherDist: 6 }), 'R-33-cl4')).toBe('pass')
  })
  it('R-55-cl44: height against the line', () => {
    expect(st(s8, small(s8, { heightLine: { measured: 20.01, limit: 20 } }), 'R-55-cl44')).toBe('fail')
    expect(st(s8, small(s8, { heightLine: { measured: 20, limit: 20 } }), 'R-55-cl44')).toBe('pass')
  })
  it('Z10-OSR and Z10-PLANTED against 4% and 2% of floor area', () => {
    expect(st(s8, small(s8, { gfa: 9000, openGround: 359.99 }), 'Z10-OSR')).toBe('fail')
    expect(st(s8, small(s8, { gfa: 9000, openGround: 360 }), 'Z10-OSR')).toBe('pass')
    expect(st(s8, small(s8, { gfa: 9000, planted: 179.99 }), 'Z10-PLANTED')).toBe('fail')
    expect(st(s8, small(s8, { gfa: 9000, planted: 180 }), 'Z10-PLANTED')).toBe('pass')
  })
  it('Z10-PLANTED is manual when the fire-road ground could not be modelled', () => {
    expect(st(s12, large(s12, { plantedKnown: false }), 'Z10-PLANTED')).toBe('manual')
  })
  it('R-CLASS-XL reads the class area (parkingCountsInClassArea)', () => {
    expect(st(s8, small(s8, { gfa: 9000, classArea: 10000 }), 'R-CLASS-XL')).toBe('fail')
    expect(st(s8, small(s8, { gfa: 9000, classArea: 9999 }), 'R-CLASS-XL')).toBe('pass')
  })
  it('R-33-roof: 10 m square on a high-rise', () => {
    expect(st(s12, large(s12, { topSquare: 9.99 }), 'R-33-roof')).toBe('fail')
    // Decision 2: with the square, the lift core decides (fits / no room / not set or not placed).
    expect(st(s12, large(s12, { topSquare: 10, deckCore: 'fits' }), 'R-33-roof')).toBe('pass')
    expect(st(s12, large(s12, { topSquare: 10, deckCore: 'no-room' }), 'R-33-roof')).toBe('fail')
    expect(st(s12, large(s12, { topSquare: 10, deckCore: 'not-set' }), 'R-33-roof')).toBe('manual')
    expect(st(s12, large(s12, { topSquare: 10, deckCore: 'unknown' }), 'R-33-roof')).toBe('manual')
  })
  it('open ground: BMA-52-1 30% of plot, R-55-cl33 30% of largest floor, R-33-cl6 30% of plot', () => {
    expect(st(s8, small(s8, { openGround: 719.99 }), 'BMA-52-1')).toBe('fail')
    expect(st(s8, small(s8, { largestFloor: 1700, openGround: 509.99 }), 'R-55-cl33')).toBe('fail')
    expect(st(s8, small(s8, { largestFloor: 1700, openGround: 510 }), 'R-55-cl33')).toBe('pass')
    expect(st(s12, large(s12, { openGround: 719.99 }), 'R-33-cl6')).toBe('fail')
  })
  it('R-33-road reports road width and frontage', () => {
    expect(st(s8, large(s8), 'R-33-road')).toBe('fail,pass')
    expect(st(s12, large(s12), 'R-33-road')).toBe('pass,pass')
  })
  it('Z10-USE-OFFICE: over 10,000 m2 on a 10 m road, station 1,100 m -> fail', () => {
    const s = analyse(rect, road(10), { use: 'office', units: null, nearestStationM: 1100, overrun: 3 })
    expect(st(s, large(s, { gfa: 10001 }), 'Z10-USE-OFFICE')).toBe('fail')
    expect(st(s, large(s, { gfa: 10000 }), 'Z10-USE-OFFICE')).toBe('pass')
  })
  it('PARK-BMA office: provided under required -> fail', () => {
    const s = analyse(rect, road(10), { use: 'office', units: null, nearestStationM: 400, overrun: 3 })
    const m = large(s)
    expect(st(s, m, 'PARK-BMA')).toBe('pass')
    // S8: the split can provide one spare space, so 'under' is set from the requirement itself.
    expect(st(s, { ...m, parking: { ...m.parking, spaces: m.parking.required - 1, provided: m.parking.required - 1 } }, 'PARK-BMA')).toBe('fail')
  })
})
