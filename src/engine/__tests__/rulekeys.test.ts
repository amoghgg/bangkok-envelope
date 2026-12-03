// Ruling (3 Dec): the per-rule keys nobody read are read now. Each test changes
// the value IN MEMORY and checks the engine follows (rules.json on disk untouched).
import { afterEach, describe, expect, it } from 'vitest'
import { analyse, computeLocal, measureBlock, runChecks } from '../engine'
import { classify, paramsOf, plantedCheck, useCondition } from '../formulas'
import type { Ring, Road } from '../types'

const restore: (() => void)[] = []
const setParam = (rule: Parameters<typeof paramsOf>[0], key: string, v: unknown) => {
  const p = paramsOf(rule); const old = p[key]; p[key] = v; restore.push(() => { p[key] = old })
}
afterEach(() => { while (restore.length) restore.pop()!() })

const rect: Ring = [[0, 0], [50, 0], [50, 60], [0, 60]]
const road = (w: number): Road => ({ line: [[-100, -w / 2], [200, -w / 2]], width: w, fronting: true })
const condo = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }
const row = (checks: { ruleId: string }[], id: string) => checks.find((c) => c.ruleId === id) as never as { status: string; label: string; measured: number | null; limit: number | null }
const large = () => {
  const s = analyse(rect, [road(12)], condo)
  return { s, m: { ...measureBlock(s, { floors: 11, gfa: 12000, height: 36 }), frontDist: 6.5, otherDist: 7 } }
}

describe('per-rule keys are read', () => {
  it('R-CLASS-HIGH / R-CLASS-XL comparison', () => {
    expect(classify(23, 5000).highRise).toBe(true)
    setParam('R-CLASS-HIGH', 'comparison', '>')
    expect(classify(23, 5000).highRise).toBe(false)
    setParam('R-CLASS-XL', 'comparison', '>')
    expect(classify(10, 10000).extraLarge).toBe(false)
  })
  it('Z10-USE-OFFICE unknownStation and Z10-USE-HOTEL unknownRooms set the status when unknown', () => {
    const q = { gfa: 12000, units: null, roadWidth: 8, nearestStationM: null }
    expect(useCondition('office', q).status).toBe('manual')
    setParam('Z10-USE-OFFICE', 'unknownStation', 'fail')
    expect(useCondition('office', q).status).toBe('fail')
    setParam('Z10-USE-HOTEL', 'unknownRooms', 'fail')
    expect(useCondition('hotel', q).status).toBe('fail')
  })
  it('Z10-PLANTED openAirParkingIsPlanted / IsOpen', () => {
    expect(plantedCheck(600, 10, 10000).available).toBe(600 - 280)
    setParam('Z10-PLANTED', 'openAirParkingIsPlanted', true)
    expect(plantedCheck(600, 10, 10000).available).toBe(600)
  })
  it('R-33-onward sameWidthClass', () => {
    const { s, m } = large()
    expect(row(runChecks(s, m), 'R-33-onward').label).toMatch(/at least as wide/)
    setParam('R-33-onward', 'sameWidthClass', false)
    expect(row(runChecks(s, m), 'R-33-onward').label).not.toMatch(/at least as wide/)
  })
  it('R-33-2021 pad and ambulance sizes appear in the row', () => {
    const { s, m } = large()
    setParam('R-33-2021', 'padWidth', 4)
    setParam('R-33-2021', 'ambulanceMaxWalkToFireLift', 50)
    expect(row(runChecks(s, m), 'R-33-2021').label).toMatch(/4 x 10 m.*within 50 m/)
  })
  it('R-33-cl4 includesRoadSide / includesBasement', () => {
    const { s, m } = large()
    expect(row(runChecks(s, m), 'R-33-cl4').measured).toBe(6.5)
    setParam('R-33-cl4', 'includesRoadSide', false)
    expect(row(runChecks(s, m), 'R-33-cl4').measured).toBe(7)
    setParam('R-33-cl4', 'includesBasement', false)
    expect(row(runChecks(s, m), 'R-33-cl4').label).not.toMatch(/basement/)
  })
  it('BMA-55 allRound', () => {
    const { s, m } = large()
    expect(row(runChecks(s, m), 'BMA-55').measured).toBe(6.5)
    setParam('BMA-55', 'allRound', false)
    expect(row(runChecks(s, m), 'BMA-55').measured).toBe(7)
  })
  it('R-33-roof appliesTo', () => {
    const s = analyse(rect, [road(12)], condo)
    const xl = measureBlock(s, { floors: 6, gfa: 12000, height: 21 }) // extra-large, not high-rise
    expect(row(runChecks(s, xl), 'R-33-roof')).toBeUndefined()
    setParam('R-33-roof', 'appliesTo', 'extraLarge')
    expect(row(runChecks(s, xl), 'R-33-roof')).toBeDefined()
  })
  it('R-55-cl44 conservativeMinOverAllNearbyRoads', () => {
    const lane: Road = { line: [[-100, 62], [200, 62]], width: 4, fronting: false }
    const one = computeLocal(rect, [road(12)], condo).designs[0].gfa
    expect(computeLocal(rect, [road(12), lane], condo).designs[0].gfa).toBeLessThan(one)
    setParam('R-55-cl44', 'conservativeMinOverAllNearbyRoads', false)
    expect(computeLocal(rect, [road(12), lane], condo).designs[0].gfa).toBeCloseTo(one, 2)
  })
  it('PARK-BMA perUseUnknown is shown on an office row', () => {
    const d = computeLocal(rect, [road(12)], { use: 'office', units: null, nearestStationM: 400, overrun: 3 }).designs[0]
    expect(row(d.checks, 'PARK-BMA').label).toMatch(/per-use rates unverified/)
  })
})
