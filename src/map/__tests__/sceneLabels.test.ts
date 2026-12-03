// Pillar 2 (3 Dec): the 3D labels come from engine output only (road width, setback, height at the
// front face, total height), placed in local metres.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../../engine/engine'
import { sceneLabels } from '../sceneLabels'

const T = ' '
const ring: [number, number][] = [[0, 0], [40, 0], [40, 60], [0, 60]]
const o = computeLocal(ring as never, [{ line: [[-200, -4], [300, -4]], width: 8, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)

describe('scene labels', () => {
  const L = sceneLabels({ output: o as never, ring, frontEdges: [0], width: 8, design: o.designs[0] as never })
  const find = (re: RegExp) => L.find((l) => re.test(l.text))
  it('road width, outside the front edge, said as entered', () => {
    const l = find(/road \(/)!
    expect(l.text).toBe(`8.0${T}m road (as entered)`)
    expect(l.at[1]).toBeCloseTo(-4, 5)
    expect(l.at[0]).toBeCloseTo(20, 5)
  })
  it('road setback, inside the front edge', () => {
    const l = find(/setback/)!
    expect(l.text).toBe(`2.0${T}m road setback`)
    expect(l.at[1]).toBeCloseTo(1, 5)
  })
  it('height of the allowed space at the setback line, from the mesh (wording ruling 4 Dec)', () => {
    const l = find(/setback line/)!
    expect(l.text).toBe(`20.0${T}m at the setback line`)
    expect(l.at[2]).toBeGreaterThanOrEqual(20); expect(l.at[2]).toBeLessThanOrEqual(22) // just above the face
  })
  it('total height of the shown design, above its top', () => {
    const l = find(/total/)!
    expect(l.text).toBe(`21.0${T}m total`)
    expect(l.at[2]).toBeGreaterThan(21)
  })
  it('a clockwise ring gives the same labels', () => {
    const cw = [...ring].reverse() as [number, number][]
    const L2 = sceneLabels({ output: o as never, ring: cw, frontEdges: [2], width: 8, design: o.designs[0] as never })
    expect(L2.find((l) => /road \(/.test(l.text))!.at[1]).toBeCloseTo(-4, 5)
  })
})
