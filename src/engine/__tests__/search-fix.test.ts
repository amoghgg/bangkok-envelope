// Search fix (ruling 4 Dec, docs/review-fixes/search-fix.md). Two changes only:
//  1. every podium height below the building height is tried (was 2 to 6 floors);
//  2. a plate that fails an open-ground / area rule while the next smaller step passes is solved for the
//     plate that just fits (bisection of the depth or width scale), instead of dropping a whole step.
// Targets are the finer search's results (docs/review-fixes/finer-search-200.txt): the plot's best legal
// design inside the engine's own design family.
import { describe, expect, it } from 'vitest'
import { computeLocal, type Options } from '../engine'
import { randomPlot } from './randomPlots'

const run = (seed: number) => {
  const p = randomPlot(seed)
  const o: Options = { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 }
  return computeLocal(p.ring, [p.road], o)
}
const noFail = (r: ReturnType<typeof run>) => r.designs[0].checks.filter((k) => k.status === 'fail').map((k) => k.ruleId)

describe('search fix: podium heights and plates that just fit', () => {
  // Cause 1: the best design has a podium taller than 6 floors.
  it('900164: a 14-floor podium with 2 set-back floors (finer search 8,298.5 m2; was 6,949.4)', () => {
    const r = run(900164)
    expect(r.designs[0].gfa).toBeGreaterThanOrEqual(8298)
    expect(noFail(r)).toEqual([])
  }, 60_000)
  it('900143: a 15-floor podium (finer search 11,367.0 m2; was 9,552.5)', () => {
    const r = run(900143)
    expect(r.designs[0].gfa).toBeGreaterThanOrEqual(11367)
    expect(noFail(r)).toEqual([])
  }, 60_000)
  it('900087: a 15-floor podium (finer search 15,364.6 m2; was 13,397.4)', () => {
    const r = run(900087)
    expect(r.designs[0].gfa).toBeGreaterThanOrEqual(15364)
    expect(noFail(r)).toEqual([])
  }, 60_000)
  // Cause 2: the full-width plate fails BMA-52-1 by 0.9 m2; the 0.75 width passes but is 20% smaller.
  // The plate that just fits is within 1% of the finer search's 0.9-width block (7,639.3 m2; was 6,750.2).
  it('900181: the plate that just fits the open-ground rule', () => {
    const r = run(900181)
    expect(r.designs[0].gfa).toBeGreaterThanOrEqual(0.99 * 7639.27)
    expect(noFail(r)).toEqual([])
  }, 60_000)
  // Gate b (4 Dec): plates whose full step crosses 10,000 m2 by a hair and so leaves the size class
  // (900039, 900042): bisected on the area rules. The finer search's figures within 1%.
  // (900061, 8.7% short, is not closed: its 16-floor full-depth plate is never among the plates checked.)
  for (const [seed, fine] of [[900039, 9899.2], [900042, 9984.8]] as const) {
    it(`${seed}: the plate that just fits, within 1% of the finer search (${fine} m2)`, () => {
      const r = run(seed)
      expect(r.designs[0].gfa).toBeGreaterThanOrEqual(0.99 * fine)
      expect(noFail(r)).toEqual([])
    }, 120_000)
  }
})
