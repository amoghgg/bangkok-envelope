// Adversarial review, attack 8: legal numbers still typed into src/ instead of
// read from src/rules/rules.json, and parameters that are declared but never read.
// Method: change the value IN MEMORY (rules.json on disk is untouched) and check
// that the engine follows. Each test fails on night-work 29663d3.
import { afterEach, describe, expect, it } from 'vitest'
import { parameterDefaults } from '../../../rules/schema'
import { computeLocal } from '../../engine'
import { paramsOf, splitParking } from '../../formulas'
import { ZONE_Y10 } from '../../../state/store'
import { condo, rect, road } from './helpers'

const restore: (() => void)[] = []
const setParam = (rule: Parameters<typeof paramsOf>[0], key: string, v: unknown) => {
  const p = paramsOf(rule)
  const old = p[key]
  p[key] = v
  restore.push(() => { p[key] = old })
}
const setDefault = (key: string, v: number | boolean | string) => {
  const old = parameterDefaults[key]
  parameterDefaults[key] = v
  restore.push(() => { parameterDefaults[key] = old })
}
afterEach(() => { while (restore.length) restore.pop()!() })

const plot = rect(50, 60) // 3,000 m2
const row = (out: ReturnType<typeof computeLocal>, id: string) => out.designs[0].checks.find((c) => c.ruleId === id)!

describe('P1 ย.10 FAR, OSR and planted share come from a hard-coded zone object, not rules.json', () => {
  it('Z10-FAR params.far is used (engine.ts:123 DEFAULT_ZONE)', () => {
    setParam('Z10-FAR', 'far', 6)
    expect(row(computeLocal(plot, [road(8)], condo), 'Z10-FAR').limit).toBeCloseTo(6 * 3000, 3)
  })
  it('Z10-OSR params.osrOfGfa is used', () => {
    setParam('Z10-OSR', 'osrOfGfa', 0.05)
    const out = computeLocal(plot, [road(8)], condo)
    expect(row(out, 'Z10-OSR').limit).toBeCloseTo(0.05 * out.designs[0].gfa, 3)
  })
  it('Z10-PLANTED params.plantedShareOfOsr is used', () => {
    setParam('Z10-PLANTED', 'plantedShareOfOsr', 0.6)
    const out = computeLocal(plot, [road(8)], condo)
    expect(row(out, 'Z10-PLANTED').limit).toBeCloseTo(0.6 * 0.04 * out.designs[0].gfa, 3)
  })
  it('the store zone sent to the engine follows rules.json (store.ts:26 ZONE_Y10)', () => {
    setParam('Z10-FAR', 'far', 6)
    expect(ZONE_Y10.far).toBe(6)
  })
})

describe('P2 check rows that type their limit in', () => {
  it('Z10-USE-OFFICE "not over" row shows params.areaOver (engine.ts:357 types 10000)', () => {
    setParam('Z10-USE-OFFICE', 'areaOver', 12000)
    const out = computeLocal(plot, [road(8)], { use: 'office', units: null, nearestStationM: 2000, overrun: 3 })
    expect(row(out, 'Z10-USE-OFFICE').limit).toBe(12000)
  })
  it('R-33-strip row shows params.minStripWidth (engine.ts:381 types 12)', () => {
    setParam('R-33-strip', 'minStripWidth', 13)
    const out = computeLocal(plot, [road(12)], condo)
    const d = out.designs.find((x) => x.regime === 'large')!
    expect(d.checks.find((c) => c.ruleId === 'R-33-strip')!.limit).toBe(13)
  })
  it('R-33-cl3 row shows params.minWidth (engine.ts:384 types 6)', () => {
    setParam('R-33-cl3', 'minWidth', 6.5)
    const out = computeLocal(plot, [road(12)], condo)
    const d = out.designs.find((x) => x.regime === 'large')!
    expect(d.checks.find((c) => c.ruleId === 'R-33-cl3')!.limit).toBe(6.5)
  })
})

describe('P3 parameters declared in rules.json that nothing reads', () => {
  it('condoPerUnitParking = false drops the per-flat rate', () => {
    setDefault('condoPerUnitParking', false)
    // 8,400 m2 condo, 150 flats: without the per-flat rate, 1 per 120 m2 of flats only.
    const p = splitParking(8400, 'condo', 150)
    expect(p.spaces).toBeLessThan(150)
  })
  it('parkingCountsInFAR = false leaves parking out of the FAR figure', () => {
    setDefault('parkingCountsInFAR', false)
    const out = computeLocal(plot, [road(8)], condo)
    const d = out.designs[0]
    expect(row(out, 'Z10-FAR').measured).toBeCloseTo(d.gfa - d.parking.area, 3)
  })
  it('plantedShareBasis = actualOpenSpace takes half of the actual open ground', () => {
    setDefault('plantedShareBasis', 'actualOpenSpace')
    const out = computeLocal(plot, [road(8)], condo)
    expect(row(out, 'Z10-PLANTED').limit).toBeCloseTo(0.5 * out.designs[0].openGround, 3)
  })
})
