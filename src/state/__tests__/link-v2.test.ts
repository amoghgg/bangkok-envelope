// Rulings V1 and V2 with Pillar 3 (undo, redo, the link): a restored answer keeps the corners stored when
// it was given (clearedFor[e].at, sideRoads[].at, roadThroughAt, frontWidthFor) and goes through the same
// comparison as a drag. Undo and redo never bring back an answer for a side that is now more than 1 m from
// where it was given, and a restored front side more than 1 m from frontWidthFor.at asks for the width again.
import { describe, expect, it } from 'vitest'
import { buildInput, useStore, type AppState } from '../store'
import { decodeLink, encodeLink, linkStateOf, openLinkInputs } from '../link'
import { toLngLat, toLocal, type LngLat } from '../localFrame'
import { normaliseRing } from '../geom'

type P = [number, number]
const origin: [number, number] = [100.5738, 13.7395]
const s = () => useStore.getState()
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

describe('the link keeps V2', () => {
  it('a link made while the width must be confirmed opens with the width to confirm', () => {
    s().setPlot(null, 'new'); s().setPlot(ringAt(0), 'new'); s().setFrontEdge(0); s().setFrontWidth(12)
    s().setPlot(ringAt(30), 'edit')
    expect(s().widthToConfirm).toBe(true)
    const link = encodeLink(linkStateOf(s())!)
    s().setPlot(null, 'new')
    const d = decodeLink(link)
    expect(d.ok).toBe(true)
    if (!d.ok) return
    openLinkInputs(d.state)
    expect(s().frontWidth).toBe(12)
    expect(s().widthToConfirm).toBe(true)
    expect(buildInput(s())).toBeNull()
  })
  it('a link opens with every answer tied to the corners it opens with', () => {
    s().setPlot(null, 'new'); s().setPlot(ringAt(0), 'new'); s().setFrontEdge(0); s().setFrontWidth(12)
    s().addRoadEdge(1); s().setRoadWidth(1, 6)
    const d = decodeLink(encodeLink(linkStateOf(s())!))
    s().setPlot(null, 'new')
    if (!d.ok) throw new Error(d.reason)
    openLinkInputs(d.state)
    expectConsistent(s())
    expect(s().widthToConfirm).toBe(false)
    expect(s().sideRoads.map((x) => x.edge)).toEqual([1])
  })
})
