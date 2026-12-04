// Speed (a2), ruling 4 Dec: largestSquare, the roof fit test and fireRoadArea are cached per plate. The key
// covers the plate's exact geometry and every rule switch that changes the answer; the cache is emptied for
// each new plot. A cached run must give exactly what an empty cache gives.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { clearPlateCache, plateCacheStats } from '../plateCache'
import { randomPlot } from './randomPlots'

const full = (o: ReturnType<typeof computeLocal>) => JSON.stringify({ ...o, limit: o.limit, capacity: { ...o.capacity, binding: o.capacity.binding } }, (_k, v) => (ArrayBuffer.isView(v) ? Array.from(v as unknown as number[]) : v))
const run = (seed: number, active?: Record<string, boolean>) => {
  const p = randomPlot(seed)
  return full(computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3, active } as never))
}

describe('(a2) per-plot plate cache', () => {
  // Seeds with large (high-rise) designs, so the fire road and the roof deck are both measured.
  const seeds = [44, 8, 70, 69]
  it('a cached run equals an empty-cache run, plot after plot and back again', () => {
    const fresh = seeds.map((s) => { clearPlateCache(); return run(s) })
    clearPlateCache()
    const cached = [...seeds, ...seeds].map((s) => run(s))
    expect(cached).toEqual([...fresh, ...fresh])
    expect(plateCacheStats().hits).toBeGreaterThan(0)
  }, 1800000)
  it('a rule switch that changes the fire road or the roof deck is part of the key', () => {
    for (const off of ['R-33-cl3', 'R-33-roof']) {
      clearPlateCache(); const onFresh = run(44)
      clearPlateCache(); const offFresh = run(44, { [off]: false })
      clearPlateCache()
      expect(run(44)).toEqual(onFresh)
      expect(run(44, { [off]: false })).toEqual(offFresh)
      expect(run(44)).toEqual(onFresh)
    }
  }, 1800000)
  it('a new plot empties the cache: after plot 8, it holds what plot 8 alone puts in it', () => {
    clearPlateCache(); run(8); const alone = plateCacheStats().size
    clearPlateCache(); run(44); expect(plateCacheStats().size).toBeGreaterThan(0)
    run(8)
    expect(plateCacheStats().size).toBe(alone)
  }, 1800000)
  it('one request is one cache: the relaxed searches of the limit sentence reuse plates the result already measured', () => {
    const p = randomPlot(44)
    const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
    const before = plateCacheStats()
    expect(before.size).toBeGreaterThan(0)
    void o.limit
    const after = plateCacheStats()
    expect(after.hits).toBeGreaterThan(before.hits)
    expect(after.size).toBeGreaterThanOrEqual(before.size) // not emptied between the result and its relaxed searches
  }, 1800000)
})
