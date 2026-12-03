// Adversarial review through the app's own path: drawn lng/lat ring ->
// normaliseRing -> store (frontage grouping, road centreline) -> buildInput ->
// compute. Each test fails on night-work 29663d3.
import { describe, expect, it } from 'vitest'
import { buildInput, useStore, unmarkedRoadEdges } from '../../store'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RoadWarnings } from '../../../ui/RoadWarnings'
import { ChecksList, DesignPicker, checkCountSentence } from '../../../ui/Checks'
import { compute } from '../../../engine/engine'
import { toLngLat, toLocal } from '../../localFrame'
import { normaliseRing } from '../../geom'

const origin: [number, number] = [100.5738, 13.7395] // Soi 39, zone ย.10
type P = [number, number]
const rotate = (r: P[], deg: number): P[] => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return r.map(([x, y]) => [x * c - y * s, x * s + y * c])
}

/** Draw `local` (metres about `origin`, CCW, road edge first), click edge `edge`, enter width `w`. */
function drawAndRun(local: P[], edge: number, w: number) {
  const ring = normaliseRing(toLngLat(local, origin))
  const s = useStore.getState()
  s.setPlot(null)
  s.setPlot(ring)
  s.setFrontEdge(edge)
  s.setFrontWidth(w)
  const st = useStore.getState()
  const input = buildInput(st)!
  return { st, input, out: compute(input) }
}

describe('F2 a lane behind the plot never reaches the height line', () => {
  // 50 x 40 m plot on an 8 m soi, with a 4 m public lane along its rear boundary.
  // MR55 ข้อ 44 takes the NEAREST public road. The engine, when given the lane, caps
  // design A at about 7,000 m2. The app has no way to enter the lane and gives no warning,
  // so it offers 9,999 m2 that the 2:1 line from the lane forbids.
  const local: P[] = [[-25, -20], [25, -20], [25, 20], [-25, 20]]
  // Ruling 2 (3 Dec): the app cannot know about a lane nobody entered. When the map
  // tiles show a road near an unmarked edge, the app warns, the height check reads
  // "needs review", and no overall pass appears. (Once the lane is marked the cap
  // applies: src/state/__tests__/roads.test.ts, "F2 path".)
  it('map shows a road along the unmarked rear edge: the app warns, height check needs review, no overall pass', () => {
    const { st } = drawAndRun(local, 0, 8)
    expect(st.zone?.id).toBe('ย.10')
    const ring = toLocal(st.plotRing!).ring
    const rear = ring.map((_, i) => (ring[i][1] + ring[(i + 1) % ring.length][1]) / 2).reduce((b, y, i, a) => (y > a[b] ? i : b), 0)
    useStore.getState().setMapRoadEdges([rear])
    const s2 = useStore.getState()
    const warn = renderToStaticMarkup(createElement(RoadWarnings, { edges: unmarkedRoadEdges(s2), onMark: () => {}, onClear: () => {} }))
    expect(warn).toMatch(new RegExp(`The map shows a road along edge ${rear + 1}`))
    const out = compute(buildInput(s2)!)
    expect(out.designs.length).toBeGreaterThan(0)
    for (const d of out.designs) {
      const h = d.checks.find((c) => c.ruleId === 'R-55-cl44')!
      expect(h.status).toBe('manual')
      expect(h.label).toMatch(/needs review/)
      expect(checkCountSentence(d.checks)).toMatch(/need/)
    }
    const panel = renderToStaticMarkup(createElement(DesignPicker, { designs: out.designs as never, shown: 'A', onShow: () => {} }))
      + renderToStaticMarkup(createElement(ChecksList, { checks: out.designs[0].checks }))
    expect(panel).not.toMatch(/all checks pass|passes every rule|compliant|all pass/i)
  })
})

describe('F3 frontage is summed along a bent boundary, not measured along the road', () => {
  // Road side drawn as three 4.01 m edges: +14 deg, 0, -14 deg (the middle one 0.97 m back
  // from the road). The store groups all three (within 15 deg of the clicked middle edge).
  // Along the road the plot is 4.01 + 2 x 4.01 cos 14 = 11.79 m wide, under MR33 ข้อ 2's 12 m;
  // the engine sums the edges to 12.03 m and offers a high-rise.
  const a = (14 * Math.PI) / 180
  const dx = 4.01 * Math.cos(a), dy = 4.01 * Math.sin(a)
  const chord = 4.01 + 2 * dx
  const local: P[] = [[0, 0], [dx, dy], [dx + 4.01, dy], [chord, 0], [40, 40], [-28, 40]].map(([x, y]) => [x - 6, y - 20] as P)
  it('precondition: the plot spans under 12 m along the road', () => {
    expect(chord).toBeLessThan(12)
  })
  it('no high-rise or extra-large design is offered', () => {
    const { st, out } = drawAndRun(local, 1, 12)
    expect(st.frontEdges).toEqual([0, 1, 2])
    expect(out.designs.filter((d) => d.regime === 'large')).toEqual([])
  })
})

describe('M1 through the app: plot orientation decides whether a footprint exists', () => {
  // 50 x 60 m plot, 12 m road. Same plot, same road, drawn at different compass bearings.
  const local: P[] = [[-25, -30], [25, -30], [25, 30], [-25, 30]]
  const run = (deg: number) => drawAndRun(rotate(local, deg), 0, 12).out
  it('precondition: at 0 degrees a high-rise and a small design are offered', () => {
    expect(run(0).designs.map((d) => d.regime).sort()).toEqual(['large', 'small'])
  })
  it('at 15 degrees the app does not say "nothing buildable"', () => {
    expect(run(15).error).toBeNull()
  })
  it('at 5 degrees the high-rise option is still offered', () => {
    expect(run(5).designs.some((d) => d.regime === 'large')).toBe(true)
  })
})

describe('M3 a long, gently bent road side reads as zero frontage', () => {
  // Road side drawn as two 30 m edges at +7 and -7 degrees (the store groups them: 14 deg apart).
  // The middle vertex is 3.66 m back from the chord; the engine's frontEdgesOf only accepts
  // edges within 3 m, finds none, and reports frontage 0: "rules out buildings of 23 m or
  // 10,000 m2 and more" on a 59.6 m frontage and a 12 m road.
  const a = (7 * Math.PI) / 180
  const mid: P = [30 * Math.cos(a), 30 * Math.sin(a)]
  const local: P[] = [[0, 0], mid, [2 * mid[0], 0], [2 * mid[0], 60], [0, 60]].map(([x, y]) => [x - 30, y - 30] as P)
  it('the store groups both edges as one frontage', () => {
    expect(drawAndRun(local, 0, 12).st.frontEdges).toEqual([0, 1])
  })
  it('a high-rise option is offered on a 59.6 m frontage and a 12 m road', () => {
    const { out } = drawAndRun(local, 0, 12)
    expect(out.designs.some((d) => d.regime === 'large')).toBe(true)
  })
})
