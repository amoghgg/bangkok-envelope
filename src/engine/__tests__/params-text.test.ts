// Group C: figures in sentences come from rules.json too (P2). Changes in memory only.
import { afterEach, describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { capacitySentence } from '../display'
import { paramsOf } from '../formulas'

const restore: (() => void)[] = []
const setParam = (rule: Parameters<typeof paramsOf>[0], key: string, v: unknown) => {
  const p = paramsOf(rule); const old = p[key]; p[key] = v; restore.push(() => { p[key] = old })
}
afterEach(() => { while (restore.length) restore.pop()!() })
const rect = (W: number, D: number): [number, number][] => [[0, 0], [W, 0], [W, D], [0, D]]
const road = (w: number) => ({ line: [[-200, -w / 2], [300, -w / 2]] as [[number, number], [number, number]], width: w, fronting: true })

describe('sentences follow rules.json', () => {
  it('office cap sentence names the 12 m road and 500 m station from Z10-USE-OFFICE', () => {
    const c = computeLocal(rect(60, 60), [road(10)], { use: 'office', units: null, nearestStationM: 2000, overrun: 3 }).capacity
    expect(capacitySentence(c)).toMatch(/12 m road or a station within 500 m/)
    setParam('Z10-USE-OFFICE', 'minRoad', 16)
    expect(capacitySentence(c)).toMatch(/16 m road/)
  })
  it('road cap sentence names minRoadOverLargeArea and largeAreaOver', () => {
    const c = computeLocal(rect(100, 100), [road(12)], { use: 'condo', units: null, nearestStationM: null, overrun: 3 }).capacity
    expect(capacitySentence(c)).toMatch(/18 m road above 30,000 m2/)
  })
  it('FAR and OSR row labels carry the rules.json values', () => {
    setParam('Z10-FAR', 'far', 7)
    setParam('Z10-OSR', 'osrOfGfa', 0.05)
    const d = computeLocal(rect(50, 60), [road(8)], { use: 'condo', units: null, nearestStationM: null, overrun: 3 }).designs[0]
    expect(d.checks.find((k) => k.ruleId === 'Z10-FAR')!.label).toMatch(/FAR 7\b/)
    expect(d.checks.find((k) => k.ruleId === 'Z10-OSR')!.label).toMatch(/5% of floor area/)
  })
})
