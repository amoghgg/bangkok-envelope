// Decision 1: which plot edges have a mapped road running along them.
import { describe, expect, it } from 'vitest'
import { edgesNearLines } from '../roadsNear'

type P = [number, number]
const sq: P[] = [[0, 0], [40, 0], [40, 30], [0, 30]] // edges 0 S, 1 E, 2 N, 3 W

describe('edgesNearLines', () => {
  it('a road 5 m north of the north edge flags edge 2 only', () => {
    expect(edgesNearLines(sq, [[[-50, 35], [90, 35]]])).toEqual([2])
  })
  it('a road 30 m away flags nothing', () => {
    expect(edgesNearLines(sq, [[[-50, 60], [90, 60]]])).toEqual([])
  })
  it('a road crossing past a corner, perpendicular to an edge, does not flag that edge', () => {
    // runs north-south 5 m east of the plot: flags E (1), not N or S
    expect(edgesNearLines(sq, [[[45, -100], [45, 100]]])).toEqual([1])
  })
  it('polyline roads with several vertices', () => {
    expect(edgesNearLines(sq, [[[-10, -6], [20, -6], [60, -7]]])).toEqual([0])
  })
})
