// Ruling 3 (3 Dec): a row that passes because of a design assumption says so on
// the row ("pass (assumes a 50 m2 lift core)"); the same for minFloorPlate and
// maxSlenderness wherever they change which designs are offered.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLocal } from '../../engine/engine'
import { ChecksList, DesignPicker } from '../Checks'

const rect = (W: number, D: number): [number, number][] => [[0, 0], [W, 0], [W, D], [0, D]]
const road = (w: number) => ({ line: [[-200, -w / 2], [300, -w / 2]] as [[number, number], [number, number]], width: w, fronting: true })
const condo = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }

describe('assumption shown on the result', () => {
  it('a passing roof-deck row carries assumes "a 50 m2 lift core" and renders "pass (assumes a 50 m2 lift core)"', () => {
    const d = computeLocal(rect(50, 60), [road(12)], condo).designs.find((x) => x.cls.highRise)!
    const k = d.checks.find((c) => c.ruleId === 'R-33-roof')!
    expect(k.status).toBe('pass')
    expect(k.assumes).toBe('a 50 m2 lift core')
    expect(renderToStaticMarkup(createElement(ChecksList, { checks: [k] }))).toMatch(/pass \(assumes a 50 m2 lift core\)/)
  })
  it('rows not resting on an assumption carry none', () => {
    const d = computeLocal(rect(50, 60), [road(12)], condo).designs[0]
    expect(d.checks.find((c) => c.ruleId === 'Z10-FAR')!.assumes).toBeUndefined()
  })
  it('when the floor-plate or slenderness assumptions dropped candidates, every design card says so', () => {
    const o = computeLocal(rect(40, 100), [road(10)], { use: 'office', units: null, nearestStationM: 400, overrun: 3 })
    expect(o.assumptionDrops.minFloorPlate + o.assumptionDrops.maxSlenderness).toBeGreaterThan(0) // precondition
    const html = renderToStaticMarkup(createElement(DesignPicker, { designs: o.designs as never, shown: 'A', onShow: () => {}, drops: o.assumptionDrops })).replace(/\u2009/g, ' ').replace(/m²/g, 'm2') // pillar 2: formatted display
    expect(html).toMatch(/assumes floor plates of 400 m2 or more and height at most 8 x the narrowest plate width/)
  })
})
