// Rulings V1 and V2 with Pillar 3 (undo, redo, the link): a restored answer keeps the corners stored when
// it was given (clearedFor[e].at, sideRoads[].at, roadThroughAt, frontWidthFor) and goes through the same
// comparison as a drag. Undo and redo never bring back an answer for a side that is now more than 1 m from
// where it was given, and a restored front side more than 1 m from frontWidthFor.at asks for the width again.
import { beforeEach, describe, expect, it } from 'vitest'
import { buildInput, useStore, type AppState } from '../store'
import { connectHistory } from '../history'
import { toLngLat, toLocal, type LngLat } from '../localFrame'
import { normaliseRing } from '../geom'

type P = [number, number]
const origin: [number, number] = [100.5738, 13.7395]
const s = () => useStore.getState()
const tick = () => new Promise((r) => setTimeout(r, 0))
const plotAt = (dx: number): P[] => [[-20 + dx, -30], [20 + dx, -30], [20 + dx, 30], [-20 + dx, 30]]
const ringAt = (dx: number) => normaliseRing(toLngLat(plotAt(dx), origin))

/** Metres between the side `i` of `ring` and the stored corners `at` (the larger of the two corners). */
function away(at: [LngLat, LngLat] | LngLat[], ring: LngLat[], i: number | null): number {
  const now = i === null ? ring : [ring[i], ring[(i + 1) % ring.length]]
  const m = toLocal([...at, ...now]).ring as P[]
  return Math.max(...at.map((_, k) => Math.hypot(m[k][0] - m[at.length + k][0], m[k][1] - m[at.length + k][1])))
}

/** No answer in force for a side more than 1 m from where it was given; a moved front side asks again. */
function expectConsistent(st: AppState) {
  const r = st.plotRing!
  for (const e of st.clearedEdges) expect(away(st.clearedFor[e].at, r, e)).toBeLessThanOrEqual(1)
  for (const x of st.sideRoads) expect(away(x.at!, r, x.edge)).toBeLessThanOrEqual(1)
  if (st.roadThroughConfirmed) expect(away(st.roadThroughAt!, r, null)).toBeLessThanOrEqual(1)
  if (st.frontWidth !== null && st.frontEdge !== null && !st.widthToConfirm)
    expect(away(st.frontWidthFor!.at, r, st.frontEdge)).toBeLessThanOrEqual(1)
}

describe('undo and redo keep V1 and V2', () => {
  let ctl: ReturnType<typeof connectHistory>
  beforeEach(async () => {
    ctl?.dispose()
    s().setPlot(null, 'new')
    await tick()
    ctl = connectHistory()
  })

  it('undo after the width was confirmed at a moved front side asks for it again at the old place', async () => {
    s().setPlot(ringAt(0), 'new'); s().setFrontEdge(0); s().setFrontWidth(12)
    await tick(); await new Promise((r) => setTimeout(r, 900))
    s().setPlot(ringAt(30), 'edit') // the front side moves 30 m: the width must be confirmed
    await tick(); await new Promise((r) => setTimeout(r, 900))
    expect(s().widthToConfirm).toBe(true)
    s().confirmFrontWidth() // now tied to the side 30 m east
    await tick()
    ctl.undo() // back to: plot 30 m east, width to confirm
    expectConsistent(s())
    expect(s().widthToConfirm).toBe(true)
    ctl.undo() // back to the first plot, where 12 m was entered
    expectConsistent(s())
    expect(away(s().frontWidthFor!.at, s().plotRing!, 0)).toBeLessThanOrEqual(1)
    ctl.redo(); ctl.redo()
    expectConsistent(s())
    expect(s().widthToConfirm).toBe(false)
    expect(buildInput(s())).not.toBeNull()
  })

  it('redo of a drag never carries an answer given before it, and undo keeps every stored corner', async () => {
    s().setPlot(ringAt(0), 'new'); s().setFrontEdge(0); s().setFrontWidth(12)
    s().setMapRoadEdges([2]); s().clearRoadEdge(2); s().addRoadEdge(1); s().setRoadWidth(1, 6)
    s().setRoadThrough('a private driveway'); s().confirmRoadThroughNotPublic()
    await tick(); await new Promise((r) => setTimeout(r, 900))
    s().setPlot(ringAt(30), 'edit')
    await tick()
    expect(s().clearedEdges).toEqual([])
    expect(s().sideRoads).toEqual([])
    expect(s().roadThroughConfirmed).toBe(false)
    ctl.undo()
    expectConsistent(s())
    expect(s().sideRoads.map((x) => x.edge)).toEqual([1])
    expect(s().roadThroughAt).not.toBeNull()
    ctl.redo()
    expectConsistent(s())
    expect(s().clearedEdges).toEqual([])
    expect(s().sideRoads).toEqual([])
    expect(s().roadThroughConfirmed).toBe(false)
    expect(s().widthToConfirm).toBe(true)
  })

  it('a restored snapshot whose stored corners are over 1 m from its plot drops those answers and asks for the width', () => {
    s().setPlot(ringAt(0), 'new'); s().setFrontEdge(0); s().setFrontWidth(12)
    const far = ringAt(30)
    const at0 = (i: number): [LngLat, LngLat] => [ringAt(0)[i], ringAt(0)[(i + 1) % 4]]
    s().restoreInputs({
      plotRing: far, frontEdge: 0, frontWidth: 12, frontWidthFor: { at: at0(0), road: null }, widthToConfirm: false,
      sideRoads: [{ edge: 1, width: 6, at: at0(1) }], clearedEdges: [2], clearedFor: { 2: { road: null, at: at0(2) } },
      roadThroughConfirmed: true, roadThroughConfirmedFor: 'x', roadThroughAt: ringAt(0),
      use: 'condo', avgFlatSize: null, floorHeight: s().floorHeight, overrun: s().overrun,
    })
    expect(s().widthToConfirm).toBe(true)
    expect(s().sideRoads).toEqual([])
    expect(s().clearedEdges).toEqual([])
    expect(s().roadThroughConfirmed).toBe(false)
    expect(buildInput(s())).toBeNull()
  })
})

