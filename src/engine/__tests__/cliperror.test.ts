// Review M1: a clipping-library failure is its own error state, never "nothing buildable".
import { describe, expect, it, vi } from 'vitest'

vi.mock('polygon-clipping', async (orig) => {
  const m = (await orig<{ default: Record<string, unknown> }>()).default
  return { default: { ...m, difference: () => { throw new Error('Unable to complete output ring') } } }
})

describe('clipping failure', () => {
  it('the footprint stage throwing gives error clipping-failed, not no-footprint', async () => {
    const { computeLocal } = await import('../engine')
    const o = computeLocal([[0, 0], [50, 0], [50, 60], [0, 60]], [{ line: [[-100, -6], [200, -6]], width: 12, fronting: true }], { use: 'condo', units: null, nearestStationM: null })
    expect(o.error).toBe('clipping-failed')
    expect(o.designs).toEqual([])
  })
})
