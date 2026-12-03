// Search fix (4 Dec), gate h: a two-tier design is described in plain words ("14 floors, then 2 floors
// set back"), on the card and in its goal line, with no internal names (podium, tower, w1, d0.8).
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DesignPicker } from '../Checks'
import { computeLocal, type Options } from '../../engine/engine'
import { randomPlot } from '../../engine/__tests__/randomPlots'

const run = (seed: number) => {
  const p = randomPlot(seed)
  const o: Options = { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 }
  return computeLocal(p.ring, [p.road], o)
}
const INTERNAL = /podium|tower|\bw[01]|\bd[01]\.|\d+F\b/i

describe('two-tier design in plain words', () => {
  it('900164: "14 floors, then 2 floors set back" on the card and in the goal', () => {
    const o = run(900164)
    const A = o.designs[0]
    expect(A.goal).toContain('14 floors, then 2 floors set back')
    expect(A.goal).not.toMatch(INTERNAL)
    const html = renderToStaticMarkup(createElement(DesignPicker, { designs: o.designs as never, shown: 'A', onShow: () => {} }))
    expect(html).toContain('14 floors, then 2 floors set back')
    expect(html).not.toMatch(INTERNAL)
  }, 60_000)
  it('a single block still reads "N floors"', () => {
    const o = run(900181)
    expect(o.designs[0].goal).toMatch(/ in \d+ floors, /)
    expect(o.designs[0].goal).not.toContain('set back')
  }, 60_000)
})
