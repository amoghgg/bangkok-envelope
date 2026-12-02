// Decision 2, with the lift-core parameter present (as Amogh will add it):
// every offered high-rise on the review's plots passes the roof-deck row, and
// the deck is checked beside the core. The value 40 m2 here is a test value only.
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../rules/schema', async (orig) => {
  const m = await orig<typeof import('../../rules/schema')>()
  return { ...m, parameterDefaults: { ...m.parameterDefaults, liftCoreArea: 40 } }
})

describe('liftCoreArea set', () => {
  it('the review boundaries-hold plots: every offered high-rise passes R-33-roof beside a 40 m2 core', async () => {
    const { computeLocal } = await import('../engine')
    const rect = (W: number, D: number) => [[0, 0], [W, 0], [W, D], [0, D]] as [number, number][]
    const road = (w: number) => ({ line: [[-200, -w / 2], [300, -w / 2]] as [[number, number], [number, number]], width: w, fronting: true })
    let n = 0
    for (const [p, w] of [[rect(50, 60), 8], [rect(50, 60), 10], [rect(50, 60), 12], [rect(100, 100), 18], [rect(30, 80), 12]] as const) {
      for (const d of computeLocal(p as never, [road(w)], { use: 'condo', units: null, nearestStationM: null, overrun: 3 }).designs.filter((x) => x.cls.highRise)) {
        const k = d.checks.find((c) => c.ruleId === 'R-33-roof')!
        expect(k.status).toBe('pass')
        expect(k.label).toMatch(/lift core of 40 m2/)
        n++
      }
    }
    expect(n).toBeGreaterThan(0)
  })
})
