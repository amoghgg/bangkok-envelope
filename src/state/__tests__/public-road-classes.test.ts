// Ruling 3 (3 Dec): only tile classes that can be a public road trigger the
// near-road warning; "Not a public road" clears a warning and the result records
// it as "confirmed by user".
import { describe, expect, it, beforeEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { canBePublicRoad, PUBLIC_ROAD_CLASSES, NOT_PUBLIC_ROAD_CLASSES } from '../roadsNear'
import { useStore, buildInput, unmarkedRoadEdges } from '../store'
import { compute } from '../../engine/engine'
import { toLngLat } from '../localFrame'
import { normaliseRing } from '../geom'
import { RoadWarnings } from '../../ui/RoadWarnings'

describe('which mapped classes can be a public road', () => {
  it('includes the road classes and service ways with no private access', () => {
    for (const c of ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service']) expect(canBePublicRoad({ class: c }), c).toBe(true)
    expect(PUBLIC_ROAD_CLASSES).toContain('minor')
  })
  it('excludes paths, tracks, rail, ferries, piers, construction and ways marked private or no access', () => {
    for (const c of ['path', 'track', 'rail', 'transit', 'ferry', 'aerialway', 'pier', 'raceway', 'busway', 'bus_guideway', 'minor_construction', 'service_construction']) expect(canBePublicRoad({ class: c }), c).toBe(false)
    expect(NOT_PUBLIC_ROAD_CLASSES).toContain('path')
    expect(canBePublicRoad({ class: 'service', access: 'no' })).toBe(false)
    expect(canBePublicRoad({ class: 'minor', access: 'private' })).toBe(false)
    expect(canBePublicRoad({ class: 'tertiary', access: 'yes' })).toBe(true)
  })
})

describe('"Not a public road" on a warning', () => {
  const local: [number, number][] = [[-25, -20], [25, -20], [25, 20], [-25, 20]]
  beforeEach(() => {
    const st = useStore.getState()
    st.setPlot(null)
    st.setPlot(normaliseRing(toLngLat(local, [100.5738, 13.7395])))
    st.setFrontEdge(0)
    st.setFrontWidth(12)
    st.setMapRoadEdges([2])
  })
  it('each warning carries the control', () => {
    const html = renderToStaticMarkup(createElement(RoadWarnings, { edges: [2], onMark: () => {}, onClear: () => {} }))
    expect(html).toMatch(/Not a public road/)
  })
  it('using it clears the warning and the result records "confirmed by user"', () => {
    expect(unmarkedRoadEdges(useStore.getState())).toEqual([2])
    useStore.getState().clearRoadEdge(2)
    const s = useStore.getState()
    expect(unmarkedRoadEdges(s)).toEqual([])
    const input = buildInput(s)!
    expect(input.clearedEdges).toEqual([2])
    const out = compute(input)
    const k = out.designs[0].checks.find((c) => c.ruleId === 'R-55-cl44')!
    expect(k.label).toMatch(/a mapped road along the plot confirmed by user as not a public road/) // C8: no edge numbers
    expect(k.label).not.toMatch(/map shows a road along a side not marked/)
  })
})
