// Adversarial review, third pass (docs/review/verdict-3.md): S4/S5 re-attacked on new plots.
// Each describe named V<n> fails on night-work b750cf5; "holds" blocks pass.
//
// Cause of V3 and V4 (engine.ts limitsOf): when a larger variant tips into a class the road does not
// allow, every other rule it fails is dropped and only R-33-road is named ("the large-building rules
// it then also fails follow from that"). That also drops rules that cap A whatever the road, and
// names the road when a wider road would allow nothing larger.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../../engine'
import { siteSentence } from '../../display'
import { rect, road, condo } from './helpers'
import type { Road } from '../../types'

const rear = (W: number, D: number, w: number): Road => ({ line: [[-100, D + w / 2], [W + 100, D + w / 2]], width: w, fronting: false })

describe('V3 an office plot capped by the office rule is said to be limited by its road alone', () => {
  // 60 x 50 m office on an 8 m road, nearest station 2 km. Design A 9,999 m2, 18 m.
  // Road rule off: 10,000 m2 (+1 m2), because the office rule (over 10,000 m2 needs a 12 m road or a
  // station within 500 m) still caps it; road and office rules off: 20,400 m2.
  const o = { ...condo, use: 'office' as const, nearestStationM: 2000 }
  const base = computeLocal(rect(60, 50), [road(8)], o)
  it('precondition: switching off the road rule alone gains under 1%', () => {
    const off = computeLocal(rect(60, 50), [road(8)], { ...o, active: { 'R-33-road': false } })
    expect(off.designs[0].gfa).toBeLessThan(1.01 * base.designs[0].gfa)
  })
  it('the sentence names the office rule as well', () => {
    expect(siteSentence(base, 8)).toMatch(/office/)
  })
})

describe('V4 "limited by its 8 m road" where a wider road would allow nothing larger', () => {
  // 73.8 x 25.9 m condo, 8 m road in front, 4 m public road behind. Design A 6,422 m2, 21 m.
  // One more floor (24 m) is a high-rise, which the 8 m road does not allow, so only the road is named.
  // But with the road rule off Design A is still 6,422 m2: a high-rise here keeps 6 m from every
  // boundary and the rear road's height line, and comes out smaller.
  const roads = [road(8), rear(73.8, 25.9, 4)]
  const base = computeLocal(rect(73.8, 25.9), roads, condo)
  const off = computeLocal(rect(73.8, 25.9), roads, { ...condo, active: { 'R-33-road': false } })
  it('if the sentence names the road, a design without the road rule is larger', () => {
    if (/limited by its 8 m road/.test(siteSentence(base, 8) ?? '')) expect(off.designs[0].gfa).toBeGreaterThan(1.005 * base.designs[0].gfa)
  })
})

describe('holds: S4/S5 on the builder\'s worked cases and new ones', () => {
  it('12 m road single plot: envelope named, A = allowed space = 11,268 m2', () => {
    const o = computeLocal(rect(30, 56.8), [road(12)], condo)
    expect(Math.floor(o.designs[0].gfa + 1e-6)).toBe(11268) // 11,267.999999999995, shown 11,268 (floor with 1e-9)
    expect(o.capacity.binding).toBe('envelope')
    expect(o.capacity.byEnvelope).toBeGreaterThanOrEqual(o.designs[0].gfa - 0.01)
    expect(siteSentence(o, 12)).not.toMatch(/floor area ratio/)
  })
  it('a marked side road (corner plot) is in the allowed space: never below A, binding not FAR', () => {
    const side: Road = { line: [[-3, -100], [-3, 160]], width: 6, fronting: false }
    const o = computeLocal(rect(50, 60), [road(12), side], condo)
    expect(o.capacity.byEnvelope).toBeGreaterThanOrEqual(o.designs[0].gfa - 0.01)
    if (o.designs[0].gfa < 0.99 * o.capacity.byFar) expect(o.capacity.binding).not.toBe('FAR')
  })
})
