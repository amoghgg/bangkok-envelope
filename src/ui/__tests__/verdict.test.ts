// S1 (review 2): "passes every" appears only when every check is pass. With needs-review items the
// card says "No rule fails; N items need a person to confirm" and lists them.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLocal } from '../../engine/engine'
import { DesignPicker } from '../Checks'
import { verdictText } from '../text'

const o = computeLocal([[0, 0], [40, 0], [40, 60], [0, 60]] as never, [{ line: [[-200, -4], [300, -4]], width: 8, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)
const k = (status: string, label = 'x') => ({ ruleId: 'R-55-cl44', status, label }) as never

describe('the card verdict', () => {
  it('all pass: "Passes every modelled rule"', () => {
    expect(verdictText([k('pass'), k('pass')]).head).toBe('Passes every modelled rule.')
  })
  it('needs review present: never "passes every"; counts and lists them', () => {
    const v = verdictText([k('pass'), k('manual', 'Fire road'), k('manual', 'Access strip')])
    expect(v.head).toBe('No rule fails; 2 items need a person to confirm.')
    expect(v.items).toEqual(['Fire road', 'Access strip'])
    expect(verdictText([k('pass'), k('manual', 'Fire road')]).head).toBe('No rule fails; 1 item needs a person to confirm.')
  })
  it('a fail or a switched-off rule: no verdict of passing', () => {
    expect(verdictText([k('pass'), k('fail')]).head).not.toMatch(/passes every|No rule fails/i)
    expect(verdictText([k('pass'), k('off')]).head).not.toMatch(/passes every|No rule fails/i)
  })
  it('a real design with needs-review checks is not headlined "passes every"', () => {
    const A = o.designs[0]
    expect(A.checks.some((c) => c.status === 'manual')).toBe(true) // precondition
    const html = renderToStaticMarkup(createElement(DesignPicker, { designs: o.designs as never, shown: 'A', onShow: () => {} }))
    expect(html).not.toMatch(/passes every/i)
    expect(html).toMatch(/No rule fails; \d+ items? needs? a person to confirm/)
  })
})
