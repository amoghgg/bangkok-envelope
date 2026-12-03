// Group A3 (3 Dec): with a rule switched off the designs are hidden, and the cards must say so and
// show no counts (found by hand: the cards kept showing "11 pass").
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLocal } from '../../engine/engine'
import { DesignPicker } from '../Checks'

const o = computeLocal([[0, 0], [40, 0], [40, 60], [0, 60]] as never, [{ line: [[-200, -4], [300, -4]], width: 8, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)

describe('cards while a rule is switched off', () => {
  const html = renderToStaticMarkup(createElement(DesignPicker, { designs: o.designs as never, shown: 'A', onShow: () => {}, hidden: 'the height line' }))
  it('say the designs are hidden and which rule is off', () => {
    expect(html).toMatch(/Designs hidden: the height line is switched off/)
  })
  it('show no counts and no figures', () => {
    expect(html).not.toMatch(/pass|needs review|fail/)
    expect(html).not.toMatch(/9,998/)
  })
})
