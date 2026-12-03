// Adversarial review, second pass, through the app's own store (docs/review/findings-2.md).
// Each describe named S<n> fails on night-work 75a758d; "holds" blocks pass.
import { describe, expect, it } from 'vitest'
import { buildInput, useStore } from '../../store'
import { compute } from '../../../engine/engine'
import { toLngLat } from '../../localFrame'
import { normaliseRing } from '../../geom'
import { lineThroughPlot } from '../../roadsNear'
import { PRESETS, edgeNearest } from '../../presets'

type P = [number, number]
const origin: [number, number] = [100.5738, 13.7395]
const s = () => useStore.getState()
const plotAt = (dx: number, dy: number): P[] => [[-20 + dx, -30 + dy], [20 + dx, -30 + dy], [20 + dx, 30 + dy], [-20 + dx, 30 + dy]]

describe('S2 a new plot silently takes the previous plot\'s road width', () => {
  // Live site: after a plot on a 30 m road, a new plot drawn on a soi computed an 18-floor,
  // 57 m tower as soon as its front edge was clicked; the width box was pre-filled with 30.
  it('no result is computed for a new plot until its road width is entered', () => {
    s().setPlot(null); s().setPlot(normaliseRing(toLngLat(plotAt(0, 0), origin))); s().setFrontEdge(0); s().setFrontWidth(30)
    s().setPlot(null); s().setPlot(normaliseRing(toLngLat(plotAt(30, 0), origin))); s().setFrontEdge(0)
    expect(s().zone).not.toBeNull()
    expect(buildInput(s())).toBeNull()
  })
})

describe('S3 a "Not a public road" answer outlives the road it was given for', () => {
  it('confirming a driveway through the plot does not clear a different named road after a drag', () => {
    s().setPlot(null); s().setPlot(normaliseRing(toLngLat(plotAt(0, 0), origin))); s().setFrontEdge(0); s().setFrontWidth(12)
    s().setRoadThrough('a private driveway'); s().confirmRoadThroughNotPublic()
    // The whole plot dragged 25 m (same four corners): now a public road runs through it.
    s().setPlot(normaliseRing(toLngLat(plotAt(25, 10), origin)))
    s().setRoadThrough('Sukhumvit Road')
    expect(s().roadThroughNote).not.toBeNull()
    expect(buildInput(s())).toBeNull()
  })
  it('an edge cleared as "not a public road" is asked again after the plot moves', () => {
    s().setPlot(null); s().setPlot(normaliseRing(toLngLat(plotAt(0, 0), origin))); s().setFrontEdge(0); s().setFrontWidth(12)
    s().setMapRoadEdges([2]); s().clearRoadEdge(2)
    s().setPlot(normaliseRing(toLngLat(plotAt(25, 10), origin)))
    s().setMapRoadEdges([2]) // the map now shows a (different) road along edge 3
    s().confirmFrontWidth() // ruling V2 (3 Dec): after the front side moves, the width is confirmed before anything computes
    expect(buildInput(s())!.unmarkedRoadNear).toBe(true)
  })
})

describe('S9 the 4 m road-through tolerance lets a public road\'s centreline lie inside the plot', () => {
  it('a road whose centreline runs 3.9 m inside the plot for its full width is treated as through it', () => {
    const ring: P[] = [[0, 0], [40, 0], [40, 60], [0, 60]]
    // At least 3.9 m plus half the road is then inside the drawn plot, and counts towards FAR.
    expect(lineThroughPlot(ring, [[-10, 56.1], [50, 56.1]])).toBe(true)
  })
})

describe('S10 Soi 39 preset: Design A is larger than the allowed space the panel quotes', () => {
  it('"the allowed space could hold about 6,255 m2" yet Design A, inside it, is 6,258 m2', () => {
    const p = PRESETS.find((x) => x.id === 'soi39-alongside')!
    s().setPlot(null); s().setPlot(p.ring); s().setFrontEdge(edgeNearest(p.ring, p.frontNear)); s().setFrontWidth(p.width)
    const o = compute(buildInput(s())!)
    expect(o.designs[0].gfa).toBeLessThanOrEqual(o.capacity.byEnvelope + 0.01)
  })
})

describe('holds: a plot drawn across a mapped road is blocked until answered', () => {
  it('setRoadThrough on a fresh plot blocks the input', () => {
    s().setPlot(null); s().setPlot(normaliseRing(toLngLat(plotAt(0, 0), origin))); s().setFrontEdge(0); s().setFrontWidth(8)
    s().setRoadThrough('Soi Phrom Sak')
    expect(buildInput(s())).toBeNull()
  })
})
