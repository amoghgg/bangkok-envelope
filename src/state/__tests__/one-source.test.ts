// Group A2 (3 Dec): one source for each figure. On Soi 39 the headline said 6,255 m2 (an estimate of
// the allowed space) while the card said 6,258 m2 (Design A). Every area in the headline and the FAR
// line is either Design A's own floor area or FAR's own figure.
import { describe, expect, it } from 'vitest'
import { PRESETS, edgeNearest } from '../presets'
import { useStore, buildInput } from '../store'
import { normaliseRing } from '../geom'
import { compute } from '../../engine/engine'
import { siteSentence, farUseSentence, areaText } from '../../engine/display'

function load(id: string) {
  const p = PRESETS.find((x) => x.id === id)!
  const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
  st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
  return { o: compute(buildInput(useStore.getState())!), w: p.width }
}
const areas = (s: string) => [...s.matchAll(/(\d{1,3}(?:,\d{3})+|\d+) m2/g)].map((m) => m[1])

describe('one source per figure', () => {
  for (const id of ['soi35-8', 'soi35-12', 'soi39-alongside']) {
    it(id, () => {
      useStore.getState().setMapRoadEdges([])
      const { o, w } = load(id)
      const A = o.designs[0]
      const allowed = new Set([areaText(A.gfa), areaText(o.capacity.byFar), '10,000', '23'])
      for (const s of [siteSentence(o, w)!, farUseSentence(o.capacity.byFar, A.gfa)]) {
        for (const a of areas(s)) expect(allowed, `${a} in: ${s}`).toContain(a)
      }
    })
  }
  it('the FAR line: what FAR allows and the share Design A uses', () => {
    expect(farUseSentence(19202.4, 9998.7)).toBe('FAR alone would allow 19,202 m2; Design A uses 52% of it.')
  })
})
