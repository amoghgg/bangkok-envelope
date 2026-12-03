// S2 and S3 (review 2). A new plot (drawn, cleared or an example) starts clean: nothing from the
// previous plot carries over, and nothing is computed until a road width is entered. A drag keeps
// only the answers whose side moved 1 m or less, and each answer belongs to one mapped road.
import { beforeEach, describe, expect, it } from 'vitest'
import { PRESETS, edgeNearest } from '../presets'
import { useStore, buildInput, confirmationsInForce } from '../store'
import { normaliseRing } from '../geom'
import { parameterDefaults } from '../../rules/schema'
import type { LngLat } from '../localFrame'

const P = PRESETS.find((p) => p.id === 'soi35-12')!
const ring0 = normaliseRing(P.ring)
// 1e-5 degrees of longitude here is about 1.08 m; latitude about 1.11 m.
const shift = (r: LngLat[], i: number, dLng: number): LngLat[] => r.map((p, k) => (k === i ? [p[0] + dLng, p[1]] : p) as LngLat)
const st = () => useStore.getState()

/** The previous plot, fully answered: width, use, flat size, rules, a marked road, a cleared side, a confirmation. */
function dirty() {
  st().setPlot(ring0, 'new')
  st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear))
  st().setFrontWidth(12)
  st().setUse('office')
  st().setAvgFlatSize(45)
  st().setFloorHeight(4)
  st().setOverrun(5)
  const others = [0, 1, 2, 3].filter((e) => !st().frontEdges.includes(e))
  st().setMapRoadEdges([others[0], others[1]], { [others[0]]: 'Soi A', [others[1]]: 'Soi B' })
  st().addRoadEdge(others[0]); st().setRoadWidth(others[0], 6)
  st().clearRoadEdge(others[1])
  st().setRoadThrough('Soi C'); st().confirmRoadThroughNotPublic()
  return others
}

describe('S2: a new plot starts clean', () => {
  beforeEach(() => { st().setPlot(null, 'new') })
  for (const how of ['drawn over the old one', 'after Clear'] as const) {
    it(`a plot ${how}`, () => {
      dirty()
      expect(buildInput(st())).not.toBeNull() // precondition: the old plot computed
      if (how === 'after Clear') st().setPlot(null, 'new')
      st().setPlot(ring0.map(([x, y]) => [x + 0.002, y] as LngLat), 'new') // same vertex count, elsewhere
      const s = st()
      expect(s.frontEdge).toBeNull()
      expect(s.frontWidth).toBeNull()
      expect(s.sideRoads).toEqual([])
      expect(s.clearedEdges).toEqual([])
      expect(s.mapRoadEdges).toEqual([])
      expect(s.roadThrough).toBeNull()
      expect(s.roadThroughConfirmed).toBe(false)
      expect(s.use).toBe('condo')
      expect(s.avgFlatSize).toBeNull()
      expect(s.floorHeight).toBe(parameterDefaults.floorHeight)
      expect(s.overrun).toBe(parameterDefaults.overrun)
      expect(s.active).toEqual({})
      expect(s.output).toBeNull()
      expect(s.pickMode).toBe('front')
      // Nothing computes until a width is entered, even once the front side is chosen.
      expect(buildInput(s)).toBeNull()
      st().setFrontEdge(0)
      expect(buildInput(st())).toBeNull()
      st().setFrontWidth(10)
      expect(buildInput(st())).not.toBeNull()
    })
  }
})

describe('S3: answers belong to one side and one mapped road', () => {
  beforeEach(() => { st().setPlot(null, 'new') })
  it('a drag of 1 m or less keeps every answer', () => {
    const [marked, cleared] = dirty()
    st().setPlot(shift(st().plotRing!, 0, 0.5e-5), 'edit') // about 0.5 m
    expect(st().sideRoads.map((r) => r.edge)).toEqual([marked])
    expect(st().clearedEdges).toEqual([cleared])
    expect(st().roadThroughConfirmed).toBe(true)
    expect(st().frontWidth).toBe(12)
  })
  it('a side moved more than 1 m loses its answers; the confirmation for the road through the plot is cleared', () => {
    const [marked, cleared] = dirty()
    const r = st().plotRing!
    // move the far vertex of each answered side by about 2 m
    let moved = r
    for (const e of [marked, cleared]) moved = shift(moved, (e + 1) % r.length === 0 ? e : (e + 1) % r.length, 2e-5)
    st().setPlot(moved, 'edit')
    expect(st().sideRoads).toEqual([])
    expect(st().clearedEdges).toEqual([])
    expect(st().roadThroughConfirmed).toBe(false)
  })
  it('"not a public road" applies to the road it was said of: a different mapped road on that side clears it', () => {
    const [, cleared] = dirty()
    expect(st().clearedEdges).toEqual([cleared])
    st().setMapRoadEdges([cleared], { [cleared]: 'Soi Other' })
    expect(st().clearedEdges).toEqual([])
  })
  it('the through-road confirmation applies to that road only', () => {
    dirty()
    st().setRoadThrough('Soi D')
    expect(st().roadThroughConfirmed).toBe(false)
  })
  it('the result lists the confirmations in force', () => {
    const [marked, cleared] = dirty()
    const c = confirmationsInForce(st())
    expect(c).toHaveLength(3)
    expect(c.join(' | ')).toMatch(/Soi B.*not a public road/)
    expect(c.join(' | ')).toMatch(/marked as a road, 6\.0 m/)
    expect(c.join(' | ')).toMatch(/Soi C.*not a public road/)
    expect(c.join(' ')).not.toMatch(/edge \d/)
    void marked; void cleared
  })
})
