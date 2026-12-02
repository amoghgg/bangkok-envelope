// Block 5 (3 Dec): disqualified candidates shown as a count with reasons.
import { describe, expect, it } from 'vitest'
import { disqualifiedSummary } from '../Result'

describe('disqualified summary', () => {
  it('none: no line', () => {
    expect(disqualifiedSummary([])).toBeNull()
  })
  it('groups by reason with counts, most frequent first', () => {
    const d = (reason: string) => ({ regime: 'large' as const, floors: 10, gfa: 9000, reason })
    expect(disqualifiedSummary([d('a'), d('b'), d('b')])).toEqual({
      total: 3,
      reasons: [{ reason: 'b', count: 2 }, { reason: 'a', count: 1 }],
    })
  })
})
