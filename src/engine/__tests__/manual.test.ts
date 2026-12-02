// Decision 7 (3 Dec): two kinds of "manual".
//  - Manual by nature (the rule needs a site visit or a layout we do not model):
//    allowed on A or B, shown as "needs review".
//  - Manual because a calculation failed or threw: the candidate is
//    disqualified and the reason is logged in result.disqualified.
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Ring, Road } from '../types'
import { statusText } from '../../ui/Result'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const opts = { use: 'condo' as const, units: null, nearestStationM: null }

const failRing = vi.hoisted(() => ({ mode: 'off' as 'off' | 'null' | 'throw' }))
vi.mock('../geometry', async (orig) => {
  const g = await orig<typeof import('../geometry')>()
  return {
    ...g,
    fireRingArea: (...a: Parameters<typeof g.fireRingArea>) => {
      if (failRing.mode === 'null') return null
      if (failRing.mode === 'throw') throw new Error('test: clipping blew up')
      return g.fireRingArea(...a)
    },
  }
})
afterEach(() => { failRing.mode = 'off' })

describe('manual by nature', () => {
  it('road 12 m: design A is offered with its site-visit rows, and they read "needs review"', async () => {
    const { computeLocal } = await import('../engine')
    const o = computeLocal(rect, road(12), opts)
    const A = o.designs[0]
    expect(A.regime).toBe('large')
    const nature = A.checks.filter((k) => k.status === 'manual').map((k) => k.ruleId)
    expect(nature).toEqual(expect.arrayContaining(['R-33-onward', 'R-33-cl3']))
    expect(o.disqualified).toEqual([])
    expect(statusText('manual')).toBe('needs review')
  })
})

describe('manual because a calculation failed', () => {
  it('fire-road ground returns null: no offered design carries that manual; each dropped candidate is logged', async () => {
    failRing.mode = 'null'
    const { computeLocal } = await import('../engine')
    const o = computeLocal(rect, road(12), opts)
    for (const d of o.designs) {
      expect(d.regime).toBe('small') // every large candidate needs the fire ring
      expect(d.checks.find((k) => k.ruleId === 'Z10-PLANTED')!.status).not.toBe('manual')
    }
    expect(o.disqualified.length).toBeGreaterThan(0)
    for (const x of o.disqualified) {
      expect(x.regime).toBe('large')
      expect(x.reason).toMatch(/fire-road ground could not be modelled/)
    }
  })
  it('a calculation throws: the candidate is disqualified with the error message, compute does not crash', async () => {
    failRing.mode = 'throw'
    const { computeLocal } = await import('../engine')
    const o = computeLocal(rect, road(12), opts)
    expect(o.designs.every((d) => d.regime === 'small')).toBe(true)
    expect(o.disqualified.some((x) => /test: clipping blew up/.test(x.reason))).toBe(true)
  })
})
