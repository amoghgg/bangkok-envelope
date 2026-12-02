// Review M2: the capacity sentence names what binds: FAR, the class line, the road cap or the use cap.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { capacitySentence } from '../display'
import type { Ring, Road } from '../types'

const rect = (W: number, D: number): Ring => [[0, 0], [W, 0], [W, D], [0, D]]
const road = (w: number): Road => ({ line: [[-200, -w / 2], [300, -w / 2]], width: w, fronting: true })
const condo = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }

describe('capacity binding', () => {
  it('100 x 100 condo on a 12 m road: the road cap (30,000 m2, MR33 needs 18 m above it) binds', () => {
    const c = computeLocal(rect(100, 100), [road(12)], condo).capacity
    expect(c.byClass).toBe(30000)
    expect(c.binding).toBe('road')
    expect(capacitySentence(c)).toMatch(/30,000 m2.*road/)
  })
  it('100 x 100 condo on an 18 m road: no road cap; FAR or the allowed space binds', () => {
    const c = computeLocal(rect(100, 100), [road(18)], condo).capacity
    expect(c.byClass).toBeNull()
    expect(['FAR', 'envelope']).toContain(c.binding)
  })
  it('60 x 60 office on a 10 m road, station 2 km: the use cap (10,000 m2) binds', () => {
    const c = computeLocal(rect(60, 60), [road(10)], { use: 'office', units: null, nearestStationM: 2000, overrun: 3 }).capacity
    expect(c.byClass).toBe(10000)
    expect(c.binding).toBe('use')
    expect(capacitySentence(c)).toMatch(/10,000 m2.*office/)
  })
  it('8 m soi: the class line binds (just under 10,000 m2)', () => {
    const c = computeLocal(rect(50, 60), [road(8)], condo).capacity
    expect(c.binding).toBe('class')
    expect(capacitySentence(c)).toMatch(/under 10,000 m2/)
  })
})
