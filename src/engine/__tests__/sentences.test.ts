// Moment 3 (3 Dec): one plain sentence per plot naming what limits it, and one per
// design giving floors, height, floor area and class.
import { describe, expect, it } from 'vitest'
import { siteSentence, designSentence } from '../display'
import { computeLocal } from '../engine'

const rect = (W: number, D: number): [number, number][] => [[0, 0], [W, 0], [W, D], [0, D]]
const road = (w: number) => ({ line: [[-200, -w / 2], [300, -w / 2]] as [[number, number], [number, number]], width: w, fronting: true })
const run = (W: number, D: number, w: number, use: 'condo' | 'office' = 'condo', st: number | null = null) =>
  computeLocal(rect(W, D), [road(w)], { use, units: null, nearestStationM: st, overrun: 3 } as never)
const one = (s: string) => expect(s.split(/(?<=\.)\s+(?=[A-Z])/)).toHaveLength(1)

describe('the plot sentence names what limits it', () => {
  it('a narrow road: the class line', () => {
    const s = siteSentence(run(40, 60, 8), 8)!
    one(s)
    // Group A (3 Dec): the sentence also gives Design A's own figure (one source).
    expect(s).toBe('This plot is limited by its 8 m road: on a road under 10 m a building must stay under 23 m and under 10,000 m2, and Design A, 9,998 m2, is the largest design this search found that does.')
  })
  it('a wide road: FAR', () => {
    const s = siteSentence(run(40, 60, 12), 12)!
    one(s)
    expect(s).toBe('This plot is limited by its floor area ratio: FAR 8 allows at most 19,200 m2 of floor area; Design A has 19,199 m2.')
  })
  it('the office rule', () => {
    const s = siteSentence(run(40, 60, 10, 'office', 1100), 10)!
    // Rulings V3/V4: relaxing the office rule alone (or its 12 m road) lets A grow; the height line alone
    // does not (the office rule still caps it), so it is not named.
    expect(s).toBe('This plot is limited by the office rule (an office over 10,000 m2 needs a 12 m road or a station within 500 m, and this plot has neither): Design A, 9,999 m2, is the largest design this search found that keeps to it.')
  })
  it('a plot with no ground to build on says so', () => {
    const o = run(6, 30, 8) // C11: one message, the engine's reason with the real minimum width
    expect(siteSentence(o, 8)).toBe(o.footprintNote)
    expect(siteSentence(o, 8)).toMatch(/^Nothing can be built/)
  })
})

describe('the design sentence gives floors, height, floor area and class', () => {
  it('ordinary and high-rise designs', () => {
    const small = run(40, 60, 8).designs[0]
    expect(designSentence(small)).toMatch(/^Design A: 6 floors, 21(\.0)? m high, 9,9\d\d m2 of floor area, neither high-rise nor extra-large \(under 23 m and under 10,000 m2\)\.$/)
    const tall = run(40, 60, 12).designs[0]
    expect(designSentence(tall)).toMatch(/^Design A: \d+ floors, \d+\.\d m high, [\d,]+ m2 of floor area, high-rise and extra-large\.$/)
  })
})
