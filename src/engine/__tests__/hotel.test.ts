// Decision 7 (3 Dec): hotels are out of scope; the screen says so, never "no design passes".
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { errorSentence } from '../../ui/Result'
import type { EngineOutput } from '../../state/engineClient'

describe('hotel', () => {
  it('returns use-out-of-scope with no designs, and the sentence says out of scope', () => {
    const o = computeLocal([[0, 0], [50, 0], [50, 60], [0, 60]], [{ line: [[-100, -6], [200, -6]], width: 12, fronting: true }], { use: 'hotel', units: 50, nearestStationM: null, overrun: 3 })
    expect(o.error).toBe('use-out-of-scope')
    expect(o.designs).toEqual([])
    expect(errorSentence(o as unknown as EngineOutput)).toMatch(/out of scope/i)
  })
})
