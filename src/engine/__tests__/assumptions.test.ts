// Decision 5 (3 Dec): two DESIGN ASSUMPTIONS (not law) that stop pencil towers.
//   minFloorPlate 400 m2: every floor plate of an offered design is at least this.
//   maxSlenderness 8: height <= 8 x the narrowest plate's width.
// Read from rules.json parameters; when absent, no limit is applied.
import { afterEach, describe, expect, it } from 'vitest'
import { parameterDefaults, parameterSchema } from '../../rules/schema'
import { computeLocal, designAssumptions, plateStats } from '../engine'
import { minWidth } from '../geometry'
import type { Ring, Road, Use } from '../types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const set = (a: number | undefined, b: number | undefined) => {
  if (a === undefined) delete parameterDefaults.minFloorPlate; else parameterDefaults.minFloorPlate = a
  if (b === undefined) delete parameterDefaults.maxSlenderness; else parameterDefaults.maxSlenderness = b
}
const saved = { a: parameterDefaults.minFloorPlate as number | undefined, b: parameterDefaults.maxSlenderness as number | undefined }
afterEach(() => set(saved.a, saved.b))

describe('narrowest width of a plate', () => {
  it('30 x 10 rectangle turned 30 degrees: 10', () => {
    const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6)
    const r: Ring = ([[0, 0], [30, 0], [30, 10], [0, 10]] as [number, number][]).map(([x, y]) => [x * c - y * s, x * s + y * c])
    expect(minWidth(r)).toBeCloseTo(10, 9)
  })
  it('right triangle with legs 30 and 40: the height onto the hypotenuse, 24', () => {
    expect(minWidth([[0, 0], [40, 0], [0, 30]])).toBeCloseTo(24, 9)
  })
})

describe('design assumptions in the search', () => {
  it('the parameter schema accepts status "DESIGN ASSUMPTION, NOT LAW"', () => {
    expect(() => parameterSchema.parse({ id: 'minFloorPlate', name: 'x', value: 400, unit: 'm2', source: 'x', status: 'DESIGN ASSUMPTION, NOT LAW' })).not.toThrow()
  })
  it('absent from rules.json: reported as not set', () => {
    set(undefined, undefined)
    expect(designAssumptions()).toEqual({ minFloorPlate: null, maxSlenderness: null })
  })
  it('set to 400 m2 and 8:1: no offered design breaks either, on every scenario', () => {
    set(400, 8)
    const runs: [number, Use, number | null][] = [[8, 'condo', null], [12, 'condo', null], [10, 'office', null], [10, 'office', 400], [12, 'office', null]]
    for (const [w, use, st] of runs) {
      const o = computeLocal(rect, road(w), { use, units: null, nearestStationM: st })
      expect(o.designs.length, `${w} ${use}`).toBeGreaterThan(0)
      for (const d of o.designs) {
        const p = plateStats(d.floors)
        expect(p.smallest, `${w} ${use} ${d.id}`).toBeGreaterThanOrEqual(400 - 1e-6)
        expect(d.height / p.narrowest, `${w} ${use} ${d.id}`).toBeLessThanOrEqual(8 + 1e-9)
      }
    }
  })
  it('the plate limit bites: 30 x 40 plot, 30 m road, condo - A has a 384 m2 top plate with it off, none under 400 with it on', () => {
    const small: Ring = [[-15, -20], [15, -20], [15, 20], [-15, 20]]
    const r30: Road[] = [{ line: [[-300, -35], [300, -35]], width: 30, fronting: true }]
    const run = () => computeLocal(small, r30, { use: 'condo', units: null, nearestStationM: null })
    set(undefined, undefined)
    expect(Math.min(...run().designs.map((d) => plateStats(d.floors).smallest))).toBeLessThan(400)
    set(400, undefined)
    const o = run()
    expect(o.designs.length).toBeGreaterThan(0)
    for (const d of o.designs) expect(plateStats(d.floors).smallest).toBeGreaterThanOrEqual(400 - 1e-6)
  })
  it('the slenderness limit bites: Case A at 12 m is 57 m on a 28 m plate (2.04); at 2:1 every design keeps to 2', () => {
    set(undefined, undefined)
    const off = computeLocal(rect, road(12), { use: 'condo', units: null, nearestStationM: null })
    expect(Math.max(...off.designs.map((d) => d.height / plateStats(d.floors).narrowest))).toBeGreaterThan(2)
    set(undefined, 2)
    const on = computeLocal(rect, road(12), { use: 'condo', units: null, nearestStationM: null })
    expect(on.designs.length).toBeGreaterThan(0)
    for (const d of on.designs) expect(d.height / plateStats(d.floors).narrowest).toBeLessThanOrEqual(2 + 1e-9)
  })
})

// Block 4 (3 Dec): how many candidates each limit dropped, for the panel.
describe('drop counts per limit', () => {
  const small: Ring = [[-15, -20], [15, -20], [15, 20], [-15, 20]]
  const r30: Road[] = [{ line: [[-300, -35], [300, -35]], width: 30, fronting: true }]
  it('limits off: nothing dropped', () => {
    set(undefined, undefined)
    expect(computeLocal(small, r30, { use: 'condo', units: null, nearestStationM: null }).assumptionDrops).toEqual({ minFloorPlate: 0, maxSlenderness: 0 })
  })
  it('plate limit only: 30 x 40 plot on a 30 m road drops candidates for the plate, none for slenderness', () => {
    set(400, undefined)
    const d = computeLocal(small, r30, { use: 'condo', units: null, nearestStationM: null }).assumptionDrops
    expect(d.minFloorPlate).toBeGreaterThan(0)
    expect(d.maxSlenderness).toBe(0)
  })
  it('slenderness only (2:1): Case A at 12 m drops candidates for slenderness, none for the plate', () => {
    set(undefined, 2)
    const d = computeLocal(rect, road(12), { use: 'condo', units: null, nearestStationM: null }).assumptionDrops
    expect(d.maxSlenderness).toBeGreaterThan(0)
    expect(d.minFloorPlate).toBe(0)
  })
})
