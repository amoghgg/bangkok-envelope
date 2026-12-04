// Pillar 1c (3 Dec): EDGE-CASES rows about plot input, roads from the map and zones.
import { beforeEach, describe, expect, it } from 'vitest'
import { validatePlotRing, normaliseRing } from '../geom'
import { toLngLat } from '../localFrame'
import { edgesNearLines, lineThroughPlot, roadInPlot } from '../roadsNear'
import { useStore, buildInput, zoneFor } from '../store'
import { zoneAt } from '../../data/zoning'
import { compute } from '../../engine/engine'

type P = [number, number]
const O: P = [100.5738, 13.7395]
const ll = (local: P[]) => toLngLat(local, O) as P[]

describe('plot input limits', () => {
  it('a side under 10 cm is refused with a sentence', () => {
    const v = validatePlotRing(ll([[0, 0], [40, 0], [40, 0.05], [40, 30], [0, 30]]))
    expect(v.ok).toBe(false)
    expect(!v.ok && v.message).toMatch(/shorter than 10 cm/)
  })
  it('a plot spanning over 500 m is refused with a sentence', () => {
    const v = validatePlotRing(ll([[0, 0], [520, 0], [520, 30], [0, 30]]))
    expect(!v.ok && v.message).toMatch(/spans 52\d m; the tool supports up to 500 m/)
  })
})

describe('zones: no numbers without one zone', () => {
  const square = (lat: number, lng: number, d: number): P[] => [[lng - d, lat - d], [lng + d, lat - d], [lng + d, lat + d], [lng - d, lat + d]]
  it('a plot across the ย.10 / พ.5 line is blocked with a sentence and computes nothing', () => {
    let lng = 100.5604
    while (zoneAt([lng, 13.737]) === 'พ.5' && lng < 100.57) lng += 0.0001
    const ring = square(13.737, lng, 0.0004)
    expect(zoneFor(ring).note).toMatch(/crosses a zone boundary/)
    const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(ring)); st.setFrontEdge(0); st.setFrontWidth(8)
    expect(buildInput(useStore.getState())).toBeNull()
  })
  it('a plot outside the demo area computes nothing', () => {
    const ring = square(13.7745, 100.5135, 0.0002)
    const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(ring)); st.setFrontEdge(0); st.setFrontWidth(8)
    expect(useStore.getState().zoneNote).toMatch(/outside the area this tool covers/)
    expect(buildInput(useStore.getState())).toBeNull()
  })
})

describe('road width never a silent default', () => {
  it('with the front chosen but no width, nothing is computed', () => {
    const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(ll([[0, 0], [40, 0], [40, 30], [0, 30]]))); st.setFrontEdge(0); st.setFrontWidth(null)
    expect(buildInput(useStore.getState())).toBeNull()
  })
})

describe('roads from the map', () => {
  const sq: P[] = [[0, 0], [40, 0], [40, 30], [0, 30]]
  it('a road split across two tiles still flags the edge (each half is checked)', () => {
    expect(edgesNearLines(sq, [[[-50, 35], [20, 35]], [[20, 35], [90, 35]]])).toEqual([2])
  })
  it('a road running through the plot is found; one along an edge outside is not', () => {
    expect(lineThroughPlot(sq, [[-10, 15], [60, 15]])).toBe(true)
    expect(lineThroughPlot(sq, [[-10, 35], [60, 35]])).toBe(false)
    expect(lineThroughPlot(sq, [[-10, 2], [3, 2]])).toBe(false) // under 5 m inside: a stub, not a road through
  })
  it('a road along an edge, mapped up to 4 m inside the boundary, is a neighbouring road, not one through the plot', () => {
    // Soi 39 example: Soi Phrom Sak's mapped line runs just inside the north edge (smoke run of fd46439).
    // S9 ruling (3 Dec): it is inside the drawn plot (lineThroughPlot), but up to 4 m in it does not
    // block: roadInPlot calls it 'just-inside' and the height check needs review.
    expect(roadInPlot(sq, [[-10, 27], [60, 27]])).toBe('just-inside')
    expect(roadInPlot(sq, [[-10, 26.2], [60, 26.2]])).toBe('just-inside')
    expect(roadInPlot(sq, [[-10, 25], [60, 25]])).toBe('through')
  })
})

describe('a road through the plot blocks the result until the user says it is not public', () => {
  beforeEach(() => {
    const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(ll([[0, 0], [40, 0], [40, 30], [0, 30]]))); st.setFrontEdge(0); st.setFrontWidth(8)
  })
  it('blocked: no input, a sentence naming the road', () => {
    useStore.getState().setRoadThrough('Soi Test')
    expect(buildInput(useStore.getState())).toBeNull()
    expect(useStore.getState().roadThroughNote).toMatch(/Soi Test runs through this plot/)
  })
  it('after "Not a public road" it computes and says so on the result', () => {
    useStore.getState().setRoadThrough('Soi Test')
    useStore.getState().confirmRoadThroughNotPublic()
    const input = buildInput(useStore.getState())!
    expect(input).not.toBeNull()
    expect(useStore.getState().roadThroughNote).toBeNull()
    const k = compute(input).designs[0].checks.find((c) => c.ruleId === 'R-55-cl44')!
    expect(k.label).toMatch(/road through the plot confirmed by user as not a public road/)
  })
})

describe('low zoom: roads not checked', () => {
  it('when the map was too far out to see small roads, the height check needs review and says to zoom in', () => {
    const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(ll([[0, 0], [40, 0], [40, 30], [0, 30]]))); st.setFrontEdge(0); st.setFrontWidth(12)
    useStore.getState().setRoadCheckPending(true)
    const input = buildInput(useStore.getState())!
    const k = compute(input).designs[0].checks.find((c) => c.ruleId === 'R-55-cl44')!
    expect(k.status).toBe('manual')
    expect(k.label).toMatch(/nearby roads not checked: zoom in to street level/)
  })
})
