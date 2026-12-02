// Adversarial review: what the panel SHOWS. Each test fails on night-work 29663d3.
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLocal } from '../../../engine/engine'
import { ChecksTable, errorSentence } from '../../Result'
import type { EngineOutput } from '../../../state/engineClient'
import { rect, road } from '../../../engine/__tests__/adversarial/helpers'

describe('R1 a height just under 23 m is displayed as 23 against "< 23" and the "under 23 m" class', () => {
  // 50 x 60 m plot, 8 m soi, condo, floor 3.0 m, lift overrun 1.996 m (the panel accepts any
  // value 0..8 typed in). 7 floors = 22.996 m. ChecksTable shows "23" next to "< 23" "pass";
  // the goal line says "23.0 m, under 23 m and under 10,000 m2".
  const out = computeLocal(rect(50, 60), [road(8)], { use: 'condo', units: null, nearestStationM: null, overrun: 1.996 })
  const seven = out.designs.find((d) => d.floors.length === 7)!

  it('precondition: a 7-floor design of 22.996 m is offered', () => {
    expect(seven).toBeDefined()
    expect(seven.height).toBeCloseTo(22.996, 6)
  })
  it('the goal line does not print 23.0 m for a building described as under 23 m', () => {
    expect(seven.goal).not.toMatch(/23\.0 m, under 23 m/)
  })
  it('the checks table does not print a measured 23 against a passing "< 23"', () => {
    const row = seven.checks.find((c) => c.ruleId === 'R-CLASS-HIGH')!
    const html = renderToStaticMarkup(<ChecksTable checks={[row]} />)
    expect(html).toContain('>pass<')
    expect(html).not.toMatch(/<td>23<\/td><td[^>]*>&lt; 23 m<\/td>/)
  })
})

describe('R2 hotels get the "no design passes every rule" sentence', () => {
  it('a hotel (out of scope) is not reported as failing every rule on the plot', () => {
    const out = computeLocal(rect(50, 60), [road(12)], { use: 'hotel', units: 50, nearestStationM: null, overrun: 3 })
    expect(errorSentence(out as unknown as EngineOutput)).not.toMatch(/No design passes every rule/)
  })
})
