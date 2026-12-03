// Block 7: three presets from bundled data, each computing what its title says.
import { describe, expect, it, beforeEach } from 'vitest'
import { PRESETS, edgeNearest } from '../presets'
import { useStore, buildInput } from '../store'
import { normaliseRing } from '../geom'
import { compute } from '../../engine/engine'

function load(id: string) {
  const p = PRESETS.find((x) => x.id === id)!
  const st = useStore.getState()
  st.setPlot(null)
  st.setPlot(normaliseRing(p.ring))
  st.setUse(p.use)
  st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear))
  st.setFrontWidth(p.width)
  return compute(buildInput(useStore.getState())!)
}

describe('presets', () => {
  beforeEach(() => useStore.getState().setMapRoadEdges([]))
  it('there are three, the first is Soi 39 at 8 m', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['soi39-8', 'soi39-12', 'narrow-lot'])
  })
  it('Soi 39 at 8 m: the road caps it under 10,000 m2 and 23 m; FAR would allow about 19,104', () => {
    const o = load('soi39-8')
    expect(useStore.getState().frontEdges.length).toBe(2) // the soi side, drawn as two edges
    expect(o.error).toBeNull()
    expect(o.designs[0].gfa).toBeLessThan(10000)
    expect(o.designs[0].height).toBeLessThan(23)
    expect(o.capacity.byFar).toBeCloseTo(19104.96, 0)
    expect(o.capacity.binding).toBe('class')
  })
  it('Soi 39 at 12 m: a high-rise, capped by FAR', () => {
    const o = load('soi39-12')
    expect(o.designs[0].cls.highRise).toBe(true)
    expect(o.capacity.binding).toBe('FAR')
  })
  it('the 6 m lot is blocked: no footprint', () => {
    const o = load('narrow-lot')
    expect(o.error).toBe('no-footprint')
    expect(o.designs).toHaveLength(0)
  })
})
