// Group C10 (3 Dec): every headline figure on a design card opens its working: a button that names the
// check row it opens, and that row exists on that design.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DesignPicker, workingFor } from '../Checks'
import { computeLocal } from '../../engine/engine'

const o = computeLocal([[0, 0], [30, 0], [30, 56.8], [0, 56.8]] as never, [{ line: [[-200, -6], [300, -6]], width: 12, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)

describe('C10: card figures open their working', () => {
  it('floor area, floors, height and class each map to a row the design has', () => {
    for (const d of o.designs) {
      for (const k of ['area', 'floors', 'height', 'class'] as const) {
        const id = workingFor(d as never, k)
        expect(d.checks.some((c) => c.ruleId === id), `${d.id} ${k} -> ${id}`).toBe(true)
      }
    }
  })
  it('each figure and each count is a button that opens its working', () => {
    const html = renderToStaticMarkup(createElement(DesignPicker, { designs: o.designs as never, shown: 'A', onShow: () => {} }))
    for (const d of o.designs) {
      for (const k of ['area', 'floors', 'height', 'class'] as const) expect(html).toContain(`data-working="${d.id}:${workingFor(d as never, k)}"`)
      for (const s of ['pass', 'manual', 'fail']) expect(html).toContain(`data-working-status="${d.id}:${s}"`)
    }
    expect(html).not.toMatch(/<button[^>]*role="radio"/) // the card is no longer a button: it holds buttons
    expect(html).toMatch(/role="radio"/)
  })
})
