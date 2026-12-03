// Ruling (3 Dec): average flat size below minAvgFlatSize (20 m2, DESIGN ASSUMPTION,
// NOT LAW) is refused with a plain sentence. Both sides of the bound.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { errorSentence } from '../../ui/Result'
import { ledger } from '../../rules/schema'
import type { EngineOutput } from '../../state/engineClient'

const run = (a: number) => computeLocal([[0, 0], [50, 0], [50, 40], [0, 40]], [{ line: [[-100, -4], [200, -4]], width: 8, fronting: true }], { use: 'condo', units: null, avgFlatSize: a, nearestStationM: null, overrun: 3 })

describe('minAvgFlatSize', () => {
  it('rules.json: 20 m2, DESIGN ASSUMPTION, NOT LAW', () => {
    const p = ledger.parameters.find((x) => x.id === 'minAvgFlatSize')!
    expect(p.value).toBe(20)
    expect(p.status).toBe('DESIGN ASSUMPTION, NOT LAW')
  })
  it('19.99 m2 is refused: flat-size-too-small, no designs, a plain sentence naming 20 m2', () => {
    const o = run(19.99)
    expect(o.error).toBe('flat-size-too-small')
    expect(o.designs).toEqual([])
    expect(errorSentence(o as unknown as EngineOutput)).toMatch(/20 m2/)
  })
  it('20 m2 is accepted and designs are offered', () => {
    const o = run(20)
    expect(o.error).toBeNull()
    expect(o.designs.length).toBeGreaterThan(0)
  })
})
