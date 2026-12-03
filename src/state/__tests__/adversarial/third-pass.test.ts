// Adversarial review, third pass (docs/review/verdict-3.md): the S2/S3 fixes re-attacked with new
// inputs. Each describe named V<n> fails on night-work b750cf5; "holds" blocks pass.
//
// The map publishes an 'edit' on every pointer move while the plot or a corner is dragged
// (src/map/draw.ts, change handler: "Live updates while dragging a vertex"), and the select mode has
// `feature: { draggable: true }`, so the whole plot can be dragged. setPlot compares each update
// only with the one before it (edgesMoved(prev, ring)); the corners stored with each answer
// (`at` in clearedFor and sideRoads) are written and never read.
import { describe, expect, it } from 'vitest'
import { buildInput, useStore } from '../../store'
import { toLngLat } from '../../localFrame'
import { normaliseRing } from '../../geom'

type P = [number, number]
const origin: [number, number] = [100.5738, 13.7395]
const s = () => useStore.getState()
const plotAt = (dx: number, dy: number): P[] => [[-20 + dx, -30 + dy], [20 + dx, -30 + dy], [20 + dx, 30 + dy], [-20 + dx, 30 + dy]]
const ringAt = (dx: number, dy = 0) => normaliseRing(toLngLat(plotAt(dx, dy), origin))
/** A pointer drag of the whole plot by `metres` east, published as the map does: one 'edit' per step. */
const dragEast = (metres: number, step = 0.8) => {
  for (let x = step; x <= metres + 1e-9; x += step) s().setPlot(ringAt(x), 'edit')
}
const fresh = (width = 12) => {
  s().setPlot(null, 'new'); s().setPlot(ringAt(0), 'new'); s().setFrontEdge(0); s().setFrontWidth(width)
}

describe('V1 (S3 again) a drag in pointer steps keeps every answer, however far the plot goes', () => {
  it('precondition: the same 32 m move in one update does clear the answer', () => {
    fresh(); s().setMapRoadEdges([2]); s().clearRoadEdge(2)
    s().setPlot(ringAt(32), 'edit')
    expect(s().clearedEdges).not.toContain(2)
  })
  it('"not a public road" on the rear side is dropped after the plot is dragged 32 m', () => {
    fresh(); s().setMapRoadEdges([2]); s().clearRoadEdge(2)
    dragEast(32)
    expect(s().clearedEdges).not.toContain(2)
  })
  it('a marked side road and its width are dropped after the plot is dragged 32 m', () => {
    fresh(); s().addRoadEdge(1); s().setRoadWidth(1, 6)
    dragEast(32)
    expect(s().sideRoads.map((r) => r.edge)).not.toContain(1)
  })
  it('the road-through confirmation is dropped after the plot is dragged 32 m', () => {
    fresh(); s().setRoadThrough('a private driveway'); s().confirmRoadThroughNotPublic()
    dragEast(32)
    expect(s().roadThroughConfirmed).toBe(false)
  })
})

describe('V2 (S2 again) the front road width is not tied to the front side', () => {
  // REVIEW-2-FIXES.md, S2: "A side moved further loses the answers given for it." The front width is
  // the answer given for the front side; on a drag it is kept whatever the side does.
  it('front side moved 30 m in one drag update: the width typed for the old road is not used', () => {
    fresh(30)
    s().setPlot(ringAt(30), 'edit')
    expect(s().zone).not.toBeNull()
    // Ruling V2 (3 Dec): the number stays in the field, but it must be confirmed ("Is the road still N m
    // wide?") and nothing is computed until it is. (Was: frontWidth null.)
    expect(s().frontWidth).toBe(30)
    expect(s().widthToConfirm).toBe(true)
    expect(buildInput(s())).toBeNull()
  })
})

describe('holds: S2 and S3 as fixed', () => {
  it('a new drawing starts clean: no width, no answers', () => {
    fresh(30); s().setMapRoadEdges([2]); s().clearRoadEdge(2)
    s().setPlot(ringAt(30), 'new')
    expect(s().frontWidth).toBeNull()
    expect(s().clearedEdges).toEqual([])
    expect(buildInput(s())).toBeNull()
  })
  it('a 0.5 m nudge keeps the answers (the ruled 1 m tolerance)', () => {
    fresh(); s().setMapRoadEdges([2]); s().clearRoadEdge(2)
    s().setPlot(ringAt(0.5), 'edit')
    expect(s().clearedEdges).toContain(2)
  })
  it('a different named road on a cleared side clears the answer', () => {
    fresh(); s().setMapRoadEdges([2], { 2: 'Soi 1' }); s().clearRoadEdge(2)
    s().setMapRoadEdges([2], { 2: 'Sukhumvit Road' })
    expect(s().clearedEdges).not.toContain(2)
  })
})
