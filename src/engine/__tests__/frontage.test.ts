// Decision 3 (3 Dec): frontage = straight-line distance between the two ends of
// the grouped frontage. One shared function for store and engine (review F3, M3).
import { describe, expect, it } from 'vitest'
import { frontGroup, frontageLength } from '../frontage'
import { analyse } from '../engine'
import type { Ring } from '../types'

type P = [number, number]
const a14 = (14 * Math.PI) / 180
const dx = 4.01 * Math.cos(a14), dy = 4.01 * Math.sin(a14)
// three 4.01 m edges at +14, 0, -14 degrees, then the plot behind
const zig: Ring = [[0, 0], [dx, dy], [dx + 4.01, dy], [4.01 + 2 * dx, 0], [40, 40], [-28, 40]]

describe('frontage is the chord of the group', () => {
  it('zigzag road side grouped from the middle edge: edges 0-2, chord 4.01 + 2 x 4.01 cos 14 = 11.79 m (not 12.03)', () => {
    const g = frontGroup(zig as P[], 1)
    expect(g).toEqual([0, 1, 2])
    expect(frontageLength(zig as P[], g)).toBeCloseTo(4.01 + 2 * dx, 9)
  })
  it('two 30 m edges at +-7 degrees: chord 2 x 30 cos 7 = 59.55 m', () => {
    const a = (7 * Math.PI) / 180
    const mid: P = [30 * Math.cos(a), 30 * Math.sin(a)]
    const r: P[] = [[0, 0], mid, [2 * mid[0], 0], [2 * mid[0], 60], [0, 60]]
    expect(frontageLength(r, frontGroup(r, 0))).toBeCloseTo(60 * Math.cos(a), 9)
  })
  it('the engine uses the edges the road carries and the same chord', () => {
    const road = { line: [[-10, -6], [30, -6]] as [P, P], width: 12, fronting: true, edges: [0, 1, 2] }
    const s = analyse(zig, [road], { use: 'condo', units: null, nearestStationM: null })
    expect(s.frontEdges).toEqual([0, 1, 2])
    expect(s.frontage).toBeCloseTo(4.01 + 2 * dx, 3)
    expect(s.regimes).toEqual(['small'])
  })
  it('edge indices survive a clockwise ring (the engine turns it counter-clockwise)', () => {
    const cw = [...zig].reverse() as Ring // edge i of zig is edge n-2-i of cw
    const n = zig.length
    const road = { line: [[-10, -6], [30, -6]] as [P, P], width: 12, fronting: true, edges: [0, 1, 2].map((i) => (n - 2 - i + n) % n) }
    const s = analyse(cw, [road], { use: 'condo', units: null, nearestStationM: null })
    expect(s.frontage).toBeCloseTo(4.01 + 2 * dx, 3)
  })
})
