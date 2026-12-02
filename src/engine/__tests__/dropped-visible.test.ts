// Review M10: candidates dropped because a calculation failed are named in the
// result itself (every design's goal line), not only logged.
import { afterEach, describe, expect, it, vi } from 'vitest'

const fail = { every: 0, n: 0 }
vi.mock('../geometry', async (orig) => {
  const g = await orig<typeof import('../geometry')>()
  return {
    ...g,
    fireRingArea: (...a: Parameters<typeof g.fireRingArea>) => {
      fail.n++
      if (fail.every && fail.n % fail.every === 0) return null
      return g.fireRingArea(...a)
    },
  }
})
afterEach(() => { fail.every = 0; fail.n = 0 })

const plot: [number, number][] = [[0, 0], [50, 0], [50, 60], [0, 60]]
const road = { line: [[-100, -6], [200, -6]] as [[number, number], [number, number]], width: 12, fronting: true }
const opts = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }

describe('dropped candidates are visible', () => {
  it('some candidates fail: designs are still offered and each goal says how many were dropped and why', async () => {
    const { computeLocal } = await import('../engine')
    fail.every = 3
    const o = computeLocal(plot, [road], opts)
    expect(o.disqualified.length).toBeGreaterThan(0)
    expect(o.designs.length).toBeGreaterThan(0)
    for (const d of o.designs) expect(d.goal).toMatch(new RegExp(`${o.disqualified.length} candidate designs? (was|were) dropped because a calculation failed`))
  })
  it('none fail: no such sentence', async () => {
    const { computeLocal } = await import('../engine')
    for (const d of computeLocal(plot, [road], opts).designs) expect(d.goal).not.toMatch(/dropped/)
  })
})
