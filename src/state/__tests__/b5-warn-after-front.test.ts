// Group B5 (3 Dec): road warnings only for sides other than the frontage, and only once the frontage is chosen.
import { describe, expect, it } from 'vitest'
import { useStore, unmarkedRoadEdges } from '../store'
import { PRESETS } from '../presets'

describe('B5: warnings wait for the frontage', () => {
  it('no side is flagged before the frontage is chosen; afterwards only the other mapped sides are', () => {
    const st = useStore.getState()
    st.setPlot(null, 'new'); st.setPlot(PRESETS[0].ring, 'new')
    useStore.getState().setMapRoadEdges([0, 2])
    expect(useStore.getState().frontEdge).toBeNull()
    expect(unmarkedRoadEdges(useStore.getState())).toEqual([])
    useStore.getState().setFrontEdge(0)
    const s = useStore.getState()
    expect(unmarkedRoadEdges(s)).not.toContain(0)
    for (const e of s.frontEdges) expect(unmarkedRoadEdges(s)).not.toContain(e)
    expect(unmarkedRoadEdges(s)).toContain(2)
  })
})
