// Review F5 + decision 2 (3 Dec): a clear 10 x 10 m roof deck must truly fit in
// the top plate (non-convex plates included), and fit beside a lift core whose
// footprint is a DESIGN ASSUMPTION parameter (liftCoreArea, added by Amogh).
import { describe, expect, it } from 'vitest'
import { frameFor, largestSquare, deckWithCore } from '../geometry'
import type { Ring } from '../types'

const f = frameFor({ line: [[-50, -5], [50, -5]], width: 10, fronting: true }, [5, 5])
const rect = (W: number, D: number): Ring => [[0, 0], [W, 0], [W, D], [0, D]]

describe('largest clear square, any plate shape', () => {
  it('rectangle 20 x 15: 15 m', () => expect(largestSquare(f, rect(20, 15))).toBeCloseTo(15, 1))
  it('U with 4 m arms 3 m apart on a 4 m base: 4 m, not 10.96', () => {
    const U: Ring = [[0, 0], [11, 0], [11, 12], [7, 12], [7, 4], [4, 4], [4, 12], [0, 12]]
    const s = largestSquare(f, U)
    expect(s).toBeLessThanOrEqual(4.01)
    expect(s).toBeGreaterThan(3.9)
  })
  it('L of two 8 m wide wings: 8 m (no 10 x 10 deck)', () => {
    const L: Ring = [[0, 0], [30, 0], [30, 8], [8, 8], [8, 30], [0, 30]]
    expect(largestSquare(f, L)).toBeCloseTo(8, 1)
  })
  it('a plate rotated 30 degrees to the frame is measured in the frame (the square is not rotated)', () => {
    const a = Math.PI / 6, c = Math.cos(a), s = Math.sin(a)
    const r = rect(20, 20).map(([x, y]) => [x * c - y * s, x * s + y * c]) as Ring
    expect(largestSquare(f, r)).toBeCloseTo(20 / (c + s), 1)
  })
})

describe('deck beside the lift core (decision 2)', () => {
  it('10.5 x 20 plate, 36 m2 core: both fit', () => expect(deckWithCore(f, rect(10.5, 20), 10, 36)).toBe('fits'))
  it('10 x 10 plate, any core: no room (area)', () => expect(deckWithCore(f, rect(10, 10), 10, 36)).toBe('no-room'))
  it('U plate: no room (the deck alone does not fit)', () => {
    const U: Ring = [[0, 0], [11, 0], [11, 12], [7, 12], [7, 4], [4, 4], [4, 12], [0, 12]]
    expect(deckWithCore(f, U, 10, 36)).toBe('no-room')
  })
  it('10.5 x 14 plate: deck fits but the 6 x 6 core has only a 4 m strip: not placed', () => {
    expect(deckWithCore(f, rect(10.5, 14), 10, 36)).not.toBe('fits')
  })
})

describe('R-33-roof check with the lift core', async () => {
  const { computeLocal } = await import('../engine')
  it('liftCoreArea not set in rules.json: a high-rise roof row is never "pass"; it names the missing parameter', () => {
    const o = computeLocal([[0, 0], [50, 0], [50, 60], [0, 60]], [{ line: [[-100, -6], [200, -6]], width: 12, fronting: true }], { use: 'condo', units: null, nearestStationM: null, overrun: 3 })
    const hr = o.designs.filter((d) => d.cls.highRise)
    expect(hr.length).toBeGreaterThan(0)
    for (const d of hr) {
      const k = d.checks.find((c) => c.ruleId === 'R-33-roof')!
      expect(k.status).not.toBe('pass')
      expect(k.label).toMatch(/liftCoreArea/)
    }
  })
})
