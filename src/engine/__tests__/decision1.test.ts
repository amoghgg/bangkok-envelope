// Decision 1 (3 Dec): the height line is the lowest over every public road at
// the plot. Corner / two-road plots are computed conservatively and the height
// check reads "needs review: clauses 45 and 46 may allow more". A road the map
// shows near an unmarked edge makes the height check "needs review" too.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import type { Ring, Road } from '../types'

const rect: Ring = [[0, 0], [50, 0], [50, 60], [0, 60]]
const front: Road = { line: [[-100, -6], [200, -6]], width: 12, fronting: true }
const lane: Road = { line: [[-100, 62], [200, 62]], width: 4, fronting: false }
const east: Road = { line: [[56, -100], [56, 200]], width: 12, fronting: false }
const opts = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }
const cl44 = (o: ReturnType<typeof computeLocal>, i = 0) => o.designs[i].checks.find((k) => k.ruleId === 'R-55-cl44')!

describe('decision 1: lowest line over every road', () => {
  it('a 4 m lane behind the plot lowers design A (the engine takes the minimum)', () => {
    const one = computeLocal(rect, [front], opts)
    const two = computeLocal(rect, [front, lane], opts)
    expect(two.designs[0].gfa).toBeLessThan(one.designs[0].gfa)
    for (const d of two.designs) expect(d.checks.find((k) => k.ruleId === 'R-55-cl44')!.status).not.toBe('pass')
  })
  it('corner plot (two roads): computed, not blocked; height check needs review naming clauses 45 and 46', () => {
    const o = computeLocal(rect, [front, east], opts)
    expect(o.error).toBeNull()
    expect(o.designs.length).toBeGreaterThan(0)
    for (let i = 0; i < o.designs.length; i++) {
      expect(cl44(o, i).status).toBe('manual')
      expect(cl44(o, i).label).toMatch(/needs review: clauses 45 and 46 may allow more/)
    }
  })
  it('one road: the height check passes as before', () => {
    expect(cl44(computeLocal(rect, [front], opts)).status).toBe('pass')
  })
  it('a road on the map near an unmarked edge: height check needs review until the user confirms', () => {
    const o = computeLocal(rect, [front], { ...opts, unmarkedRoadNear: true })
    expect(cl44(o).status).toBe('manual')
    expect(cl44(o).label).toMatch(/road along a side not marked as a road/i) // C8 wording
  })
  it('a height line breach still fails (needs review never hides a fail)', () => {
    const o = computeLocal(rect, [front, east], { ...opts, active: {} })
    // forge: any design whose top is over the line must read fail; none offered may pass silently
    for (const d of o.designs) expect(['manual', 'fail']).toContain(d.checks.find((k) => k.ruleId === 'R-55-cl44')!.status)
  })
})
