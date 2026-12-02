// Decision 1 (3 Dec): the user can mark more than one plot edge as a road, each
// with its own confirmed width. A road the map shows near an unmarked edge sets
// unmarkedRoadNear until the user marks that edge or confirms there is none.
import { beforeEach, describe, expect, it } from 'vitest'
import { buildInput, useStore } from '../store'
import { toLngLat, toLocal } from '../localFrame'
import { normaliseRing } from '../geom'
import { compute } from '../../engine/engine'

type P = [number, number]
const origin: P = [100.5738, 13.7395]
// 50 x 40 m, edges: 0 south (road), 1 east, 2 north (lane), 3 west
const local: P[] = [[-25, -20], [25, -20], [25, 20], [-25, 20]]

beforeEach(() => {
  const s = useStore.getState()
  s.setPlot(null)
  s.setPlot(normaliseRing(toLngLat(local, origin)))
  s.setFrontEdge(0)
  s.setFrontWidth(8)
})

describe('more than one road edge', () => {
  it('marking edge 3 (north, after normalising) with 4 m sends a second, non-fronting road outside that edge', () => {
    const st = useStore.getState()
    const ring = toLocal(st.plotRing!).ring
    // find the edge whose midpoint is furthest north
    const north = ring.map((_, i) => (ring[i][1] + ring[(i + 1) % ring.length][1]) / 2).reduce((b, y, i, a) => (y > a[b] ? i : b), 0)
    st.addRoadEdge(north)
    expect(buildInput(useStore.getState())!.roads).toHaveLength(1) // no width yet: not sent
    expect(buildInput(useStore.getState())!.unmarkedRoadNear).toBe(true) // ...and the height check needs review
    useStore.getState().setRoadWidth(north, 4)
    const input = buildInput(useStore.getState())!
    expect(input.roads).toHaveLength(2)
    const lane = input.roads[1]
    expect(lane.fronting).toBe(false)
    expect(lane.width).toBe(4)
    // centreline 2 m outside the north edge
    expect(lane.line[0][1]).toBeCloseTo(ring[north][1] + 2, 1)
    expect(input.unmarkedRoadNear).toBe(false)
  })
  it('F2 path: the app with the lane marked offers no more than the engine allows with that lane', () => {
    const st = useStore.getState()
    const ring = toLocal(st.plotRing!).ring
    const north = ring.map((_, i) => (ring[i][1] + ring[(i + 1) % ring.length][1]) / 2).reduce((b, y, i, a) => (y > a[b] ? i : b), 0)
    const without = compute(buildInput(st)!)
    st.addRoadEdge(north)
    useStore.getState().setRoadWidth(north, 4)
    const withLane = compute(buildInput(useStore.getState())!)
    expect(withLane.designs[0].gfa).toBeLessThan(without.designs[0].gfa)
  })
  it('removing the edge takes the road away; a new plot clears marked edges', () => {
    const st = useStore.getState()
    st.addRoadEdge(2); useStore.getState().setRoadWidth(2, 6)
    useStore.getState().removeRoadEdge(2)
    expect(buildInput(useStore.getState())!.roads).toHaveLength(1)
    useStore.getState().addRoadEdge(2)
    useStore.getState().setPlot(null)
    expect(useStore.getState().sideRoads).toEqual([])
  })
  it('the front edge cannot also be a side road', () => {
    useStore.getState().addRoadEdge(0)
    expect(useStore.getState().sideRoads).toEqual([])
  })
})

describe('map shows a road near an unmarked edge', () => {
  it('sets unmarkedRoadNear until the edge is marked or cleared', () => {
    useStore.getState().setMapRoadEdges([2])
    expect(buildInput(useStore.getState())!.unmarkedRoadNear).toBe(true)
    useStore.getState().clearRoadEdge(2)
    expect(buildInput(useStore.getState())!.unmarkedRoadNear).toBe(false)
  })
  it('the front group itself never counts as unmarked', () => {
    useStore.getState().setMapRoadEdges([0])
    expect(buildInput(useStore.getState())!.unmarkedRoadNear).toBe(false)
  })
})
