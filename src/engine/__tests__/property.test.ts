// Testing pass (3 Dec): property tests over 500 random plots. Seeded, so a failure
// names a plot that reproduces. Each invariant is checked independently of the
// engine's own bookkeeping where it can be (the height line from the road geometry).
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { classify } from '../formulas'
import { area, intersectStrict } from '../geometry'
import type { Road } from '../types'
import { randomPlot } from './randomPlots'

type P = [number, number]
/** Distance from p to the far side of the road: centreline distance + half the width. */
function farSide(p: P, road: Road): number {
  const [a, b] = road.line as [P, P]
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy)
  return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L + road.width / 2
}

const ALLOWED = new Set([null, 'no-footprint', 'no-legal-design'])
// Known calculation failures found by this test (testing pass, 3 Dec), listed in docs/STATUS.md.
// Any other seed ending in clipping-failed fails the test.
const KNOWN_CLIP_FAILURES = new Set([130, 169])
const N = 500, BATCH = 50
const seen = { designs: 0, plotsWithDesign: 0, errors: {} as Record<string, number> }

describe(`property tests over ${N} random plots`, () => {
  for (let b = 0; b < N / BATCH; b++) {
    it(`plots ${b * BATCH + 1} to ${(b + 1) * BATCH}`, () => {
      for (let seed = b * BATCH + 1; seed <= (b + 1) * BATCH; seed++) {
        const p = randomPlot(seed)
        const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
        const why = p.label
        // 1. only planning outcomes, never a calculation error, on ordinary plots
        expect(ALLOWED.has(o.error) || (o.error === 'clipping-failed' && KNOWN_CLIP_FAILURES.has(seed)), `${why}: error ${o.error}`).toBe(true)
        seen.errors[String(o.error)] = (seen.errors[String(o.error)] ?? 0) + 1
        if (o.designs.length) seen.plotsWithDesign++
        // 2. capacity names the smallest of its own limits
        const lim = Math.min(o.capacity.byEnvelope, o.capacity.byFar, o.capacity.byClass ?? Infinity)
        if (o.capacity.binding === 'FAR') expect(o.capacity.byFar, why).toBeCloseTo(lim, 6)
        if (o.capacity.binding === 'envelope') expect(o.capacity.byEnvelope, why).toBeCloseTo(lim, 6)
        // A is the lowest design within 2% of the most floor area (engine pick(); B can be larger,
        // which docs/GEOMETRY.md's "Design A: most floor area" does not say: asked in STATUS.md).
        if (o.designs.length === 2) expect(o.designs[0].gfa, why).toBeGreaterThanOrEqual(0.98 * Math.max(...o.designs.map((d) => d.gfa)) - 1e-6)
        for (const d of o.designs) {
          seen.designs++
          const tag = `${why}, design ${d.id}`
          // 3. nothing offered fails a check; an unmeasured row is never a pass
          expect(d.checks.filter((k) => k.status === 'fail').map((k) => k.ruleId), tag).toEqual([])
          for (const k of d.checks) if (k.status === 'pass' && k.measured === null && k.limit !== null) throw new Error(`${tag}: ${k.ruleId} passes with nothing measured`)
          // 4. class is derived from height and floor area
          expect(d.cls, tag).toEqual(classify(d.height, d.gfa))
          // 5. FAR, and the narrow-road class line
          expect(d.gfa, tag).toBeLessThanOrEqual(o.capacity.byFar + 1e-6)
          if (p.w < 10) { expect(d.cls.highRise, tag).toBe(false); expect(d.cls.extraLarge, tag).toBe(false) }
          // 6. height = floors x 3 + 3, and every floor inside the plot
          expect(d.height, tag).toBeCloseTo(d.floors.length * 3 + 3, 6)
          for (const f of d.floors) {
            const inside = intersectStrict(f.ring, p.ring)
            expect(inside ? area(inside) : 0, tag).toBeCloseTo(area(f.ring), 1)
          }
          // 7. the 2:1 height line, from the road geometry (not the engine's frame): the top
          //    floor with its overrun, and every floor's roof, at every corner of its plate
          const top = d.floors[d.floors.length - 1]
          for (const f of d.floors) {
            const h = f === top ? d.height : f.z1
            for (const v of f.ring) expect(h, `${tag}: floor top ${h} at ${v.map((x) => x.toFixed(2))}`).toBeLessThanOrEqual(2 * farSide(v as P, p.road) + 1e-3)
          }
          // 8. the design is the same when computed again
        }
        if (seed % 10 === 0) { // determinism, on every tenth plot (time)
          const again = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
          expect(again.designs.map((d) => d.gfa), why).toEqual(o.designs.map((d) => d.gfa))
        }
      }
    }, 120000)
  }
  it('summary (the sample exercised designs and refusals)', () => {
    console.log(`property: ${seen.designs} designs on ${seen.plotsWithDesign} plots; outcomes ${JSON.stringify(seen.errors)}`)
    expect(seen.plotsWithDesign).toBeGreaterThan(N / 4)
    expect(Object.keys(seen.errors).length).toBeGreaterThan(1)
  })
})

// Found by the property test: an ordinary rotated quad ends in a calculation error.
// it.fails passes while the bug is there; when it is fixed this goes red: move it to a plain it().
describe('known bug (testing pass, 3 Dec)', () => {
  it.fails('seed 130 (quad 27.8 x 99.1, rotated 133 degrees, 12 m road) computes without a clipping failure', () => {
    const p = randomPlot(130)
    const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
    expect(o.error).not.toBe('clipping-failed')
  })
  it.fails('seed 169 (quad 38.2 x 17.0, rotated 90 degrees, 12 m road) computes without a clipping failure', () => {
    const p = randomPlot(169)
    const o = computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never)
    expect(o.error).not.toBe('clipping-failed')
  })
})
