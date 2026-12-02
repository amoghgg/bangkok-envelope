// Review M6: a design checked with any rule switched off says so on its card.
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { computeLocal } from '../engine'
import { DesignPicker } from '../../ui/Checks'

const plot: [number, number][] = [[0, 0], [50, 0], [50, 60], [0, 60]]
const road = { line: [[-100, -4], [200, -4]] as [[number, number], [number, number]], width: 8, fronting: true }
const opts = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }

describe('rule switched off', () => {
  it('goal line names the rules that were off', () => {
    const o = computeLocal(plot, [road], { ...opts, active: { 'R-33-road': false, 'BMA-55': false } })
    // R-33-road only applies to large designs, so the small one lists BMA-55 alone.
    const A = o.designs.find((d) => d.regime === 'large')!, B = o.designs.find((d) => d.regime === 'small')!
    expect(A.goal).toMatch(/Checked with 2 rules switched off: R-33-road, BMA-55\./)
    expect(B.goal).toMatch(/Checked with 1 rule switched off: BMA-55\./)
  })
  it('the design card says so too', () => {
    const o = computeLocal(plot, [road], { ...opts, active: { 'R-33-road': false } })
    const html = renderToStaticMarkup(createElement(DesignPicker, { designs: o.designs as never, shown: 'A', onShow: () => {} }))
    expect(html).toMatch(/1 rule switched off/)
  })
  it('all rules on: no such line', () => {
    for (const d of computeLocal(plot, [road], opts).designs) expect(d.goal).not.toMatch(/switched off/)
  })
})
