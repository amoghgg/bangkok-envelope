// Block 2 (3 Dec): the class-area line.
//  - Legal test: total floor area strictly under 10,000 m2, on the unrounded value.
//  - Search: targets at most underClassAreaMax (9,999), checked on the EXACT area.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { classify } from '../formulas'
import { analyse, computeLocal, measureBlock, runChecks, withinTarget } from '../engine'
import { parameterDefaults } from '../../rules/schema'
import { buildInput, useStore } from '../../state/store'
import { compute } from '../engine'
import type { Ring, Road } from '../types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const xlRow = (gfa: number) => {
  const s = analyse(rect, road(8), { use: 'condo', units: null, nearestStationM: null })
  const m = measureBlock(s, { floors: 6, gfa, height: 21 })
  return { m, row: runChecks(s, m).find((k) => k.ruleId === 'R-CLASS-XL') }
}

describe('legal test: strictly under 10,000 m2, unrounded', () => {
  it('9,999.85 m2 is under: not extra-large, row passes', () => {
    expect(classify(0, 9999.85).extraLarge).toBe(false)
    expect(xlRow(9999.85).row!.status).toBe('pass')
  })
  it('10,000.00 m2 is not under: extra-large', () => {
    expect(classify(0, 10000).extraLarge).toBe(true)
    expect(xlRow(10000).m.regime).toBe('large')
  })
  it('no tolerance below the line: 9,999.9999995 m2 is still under', () => {
    expect(classify(0, 9999.9999995).extraLarge).toBe(false)
  })
})

describe('search target: at most underClassAreaMax on the exact area', () => {
  it('a 9,999.85 m2 design is over a 9,999 target; 9,999.00 is within', () => {
    expect(parameterDefaults.underClassAreaMax).toBe(9999)
    expect(withinTarget(9999.85, 9999)).toBe(false)
    expect(withinTarget(9999, 9999)).toBe(true)
  })
  it('Case B rectangle, 8 m: every design is at most 9,999 m2 exactly', () => {
    const o = computeLocal(rect, road(8), { use: 'condo', units: null, nearestStationM: null })
    expect(o.designs.length).toBeGreaterThan(0)
    for (const d of o.designs) expect(d.gfa).toBeLessThanOrEqual(9999)
  })
  it('Soi 39 plot, 8 m (reported 9,999.85 on 3 Dec): every design is at most 9,999 m2 exactly', () => {
    const ring = JSON.parse(readFileSync('src/state/__tests__/fixtures/soi39-plot.json', 'utf8'))
    const s = useStore.getState(); s.setPlot(ring); s.setFrontEdge(2); s.setFrontWidth(8); s.setUse('condo')
    const o = compute(buildInput(useStore.getState())!)
    expect(o.designs.length).toBeGreaterThan(0)
    for (const d of o.designs) expect(d.gfa).toBeLessThanOrEqual(9999)
  })
})

describe('the target costs at most a sliver', () => {
  it('Soi 39 plot, 8 m: design A stays within 2 m2 of the 9,999 target (was 9,999.85 before the target)', () => {
    const ring = JSON.parse(readFileSync('src/state/__tests__/fixtures/soi39-plot.json', 'utf8'))
    const s = useStore.getState(); s.setPlot(ring); s.setFrontEdge(2); s.setFrontWidth(8); s.setUse('condo')
    const A = compute(buildInput(useStore.getState())!).designs[0]
    expect(A.gfa).toBeLessThanOrEqual(9999)
    expect(A.gfa).toBeGreaterThan(9997)
  })
})
