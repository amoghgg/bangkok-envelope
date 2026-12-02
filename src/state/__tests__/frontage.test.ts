import { describe, expect, it } from 'vitest'
import { frontGroup, groupVertices } from '../frontage'
import type { Pt } from '../../engine/types'

describe('frontGroup', () => {
  // 40 x 60 rectangle whose front (y = 0) has an extra vertex bent by 5 degrees.
  const bent: Pt[] = [[0, 0], [20, 1.75], [40, 0], [40, 60], [0, 60]]
  it('groups the two near-collinear front edges', () => {
    expect(frontGroup(bent, 0)).toEqual([0, 1])
    expect(frontGroup(bent, 1)).toEqual([0, 1])
  })
  it('does not add the perpendicular side', () => {
    expect(frontGroup(bent, 2)).toEqual([2])
  })
  it('a plain rectangle edge is alone', () => {
    const r: Pt[] = [[0, 0], [40, 0], [40, 60], [0, 60]]
    expect(frontGroup(r, 0)).toEqual([0])
  })
  it('a slow curve stops once it turns past 15 degrees from the clicked edge', () => {
    const arc: Pt[] = [[0, 0], [10, 0], [20, 1.76], [29.4, 5.18], [38.1, 10.18], [38.1, 60], [0, 60]]
    const g = frontGroup(arc, 0)
    expect(g).toEqual([0, 1]) // 0 deg, 10 deg; the 20 deg edge is excluded
  })
  it('vertices of a group', () => {
    expect(groupVertices([4, 0], 5)).toEqual([4, 0, 1])
  })
})
