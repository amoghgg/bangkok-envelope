// Group C7 (3 Dec): "Mark as road" gives feedback where the warning was and asks for the width there;
// the height check needs review until the width is given.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PendingRoads } from '../PendingRoads'
import { useStore, buildInput, unmarkedRoadEdges } from '../../state/store'
import { compute } from '../../engine/engine'
import { PRESETS, edgeNearest } from '../../state/presets'

describe('C7: marking a second road', () => {
  it('the feedback names the side and asks for its width with an input', () => {
    const html = renderToStaticMarkup(createElement(PendingRoads, { pending: [{ edge: 2, label: 'the north side' }], onWidth: () => {} }))
    expect(html).toMatch(/The north side is marked as a road/)
    expect(html).toMatch(/<input[^>]*id="pending-rw-2"/)
  })
  it('the height check needs review until the width is given, and not for that reason after', () => {
    const p = PRESETS[0]
    const st = useStore.getState()
    st.setPlot(null, 'new'); st.setPlot(p.ring, 'new'); st.setUse(p.use)
    const ring = useStore.getState().plotRing!
    const front = edgeNearest(ring, p.frontNear)
    useStore.getState().setFrontEdge(front); useStore.getState().setFrontWidth(p.width)
    const other = (front + 2) % ring.length
    useStore.getState().addRoadEdge(other)
    expect(unmarkedRoadEdges(useStore.getState())).toContain(other)
    const before = compute(buildInput(useStore.getState())!)
    for (const d of before.designs) expect(d.checks.find((c) => c.ruleId === 'R-55-cl44')!.status).toBe('manual')
    useStore.getState().setRoadWidth(other, 6)
    expect(unmarkedRoadEdges(useStore.getState())).not.toContain(other)
  }, 120000)
})
