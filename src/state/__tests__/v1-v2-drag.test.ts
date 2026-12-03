// Rulings V1 and V2 (3 Dec, verdict-3). V1: each answer is compared with the position stored when it was
// given, not the previous frame: a side that ends more than 1 m from it loses its answers, however the move
// happened. V2: the front width is tied to the road it was entered for: if the front side ends more than
// 1 m from where it was, or the mapped road at it changes, the number is kept but must be confirmed, and
// nothing is computed until it is. Moving other corners only keeps it.
import { describe, expect, it } from 'vitest'
import { buildInput, useStore } from '../store'
import { toLngLat } from '../localFrame'
import { normaliseRing } from '../geom'

type P = [number, number]
const origin: [number, number] = [100.5738, 13.7395]
const s = () => useStore.getState()
const plotAt = (dx: number, dy = 0, rearDy = 0): P[] => [[-20 + dx, -30 + dy], [20 + dx, -30 + dy], [20 + dx, 30 + dy + rearDy], [-20 + dx, 30 + dy + rearDy]]
const ringAt = (dx: number, dy = 0, rearDy = 0) => normaliseRing(toLngLat(plotAt(dx, dy, rearDy), origin))
const slowDrag = (to: (t: number) => P, metres = 30, step = 0.5) => {
  for (let x = step; x <= metres + 1e-9; x += step) { const [dx, dy] = to(x); s().setPlot(ringAt(dx, dy), 'edit') }
}
const fresh = (width = 12) => { s().setPlot(null, 'new'); s().setPlot(ringAt(0), 'new'); s().setFrontEdge(0); s().setFrontWidth(width) }
const front = () => s().frontEdge!

describe('V1: a slow drag of 30 m in 0.5 m steps', () => {
  it('drops "not a public road"', () => {
    fresh(); s().setMapRoadEdges([2]); s().clearRoadEdge(2)
    slowDrag((x) => [x, 0])
    expect(s().clearedEdges).toEqual([])
  })
  it('drops a marked side road and its width', () => {
    fresh(); s().addRoadEdge(1); s().setRoadWidth(1, 6)
    slowDrag((x) => [x, 0])
    expect(s().sideRoads).toEqual([])
  })
  it('drops the road-through confirmation', () => {
    fresh(); s().setRoadThrough('a private driveway'); s().confirmRoadThroughNotPublic()
    slowDrag((x) => [x, 0])
    expect(s().roadThroughConfirmed).toBe(false)
  })
  it('stricter than "ends": an answer is dropped once its side is over 1 m away, even if the drag comes back', () => {
    fresh(); s().setMapRoadEdges([2]); s().clearRoadEdge(2); s().addRoadEdge(1); s().setRoadWidth(1, 6)
    slowDrag((x) => [x <= 15 ? x : 30 - x, 0])
    expect(s().clearedEdges).toEqual([])
    expect(s().sideRoads).toEqual([])
  })
  it('a drag that stays within 1 m keeps them', () => {
    fresh(); s().setMapRoadEdges([2]); s().clearRoadEdge(2); s().addRoadEdge(1); s().setRoadWidth(1, 6)
    slowDrag((x) => [x, 0], 0.9, 0.3)
    expect(s().clearedEdges).toContain(2)
    expect(s().sideRoads.map((r) => r.edge)).toContain(1)
  })
})

describe('V2: the front width is tied to its road', () => {
  it('a slow 30 m drag keeps the number but asks for it again, and computes nothing until answered', () => {
    fresh(12)
    slowDrag((x) => [x, 0])
    expect(s().frontWidth).toBe(12)
    expect(s().widthToConfirm).toBe(true)
    expect(buildInput(s())).toBeNull()
    expect(s().output).toBeNull()
    s().confirmFrontWidth()
    expect(s().widthToConfirm).toBe(false)
    expect(buildInput(s())).not.toBeNull()
  })
  it('"Change": entering a width answers it', () => {
    fresh(12); s().setPlot(ringAt(30), 'edit')
    expect(s().widthToConfirm).toBe(true)
    s().setFrontWidth(10)
    expect(s().widthToConfirm).toBe(false)
    expect(buildInput(s())!.roads[0].width).toBe(10)
  })
  it('a drag onto another street (the mapped road at the front changes) asks again', () => {
    fresh(12); s().setMapRoadEdges([front()], { [front()]: 'Soi 35' })
    s().setPlot(ringAt(0.3), 'edit') // a nudge: the front side stays put
    expect(s().widthToConfirm).toBe(false)
    s().setMapRoadEdges([front()], { [front()]: 'Sukhumvit Road' })
    expect(s().widthToConfirm).toBe(true)
    expect(buildInput(s())).toBeNull()
  })
  it('moving only the other corners keeps the width without asking', () => {
    fresh(12)
    for (let y = 0.5; y <= 20 + 1e-9; y += 0.5) s().setPlot(ringAt(0, 0, y), 'edit') // rear corners 20 m back
    expect(s().frontWidth).toBe(12)
    expect(s().widthToConfirm).toBe(false)
    expect(buildInput(s())).not.toBeNull()
  })
})
