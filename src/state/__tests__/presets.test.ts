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
  it('four: Soi 35 at 8 m opens first, then Soi 35 at 12 m, Soi 39 (lanes nearby), the 6 m lot', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['soi35-8', 'soi35-12', 'soi39-lanes', 'narrow-lot'])
  })
  // Pillar 3 (3 Dec): the opening plot, 40 x 60 m on Soi Sukhumvit 35. Checked in the app: no mapped
  // road within warning distance of the side or rear edges, none through it (docs/PRESETS.md).
  it('Soi 35 at 8 m: about 2,400 m2; the road caps it under 10,000 m2 and 23 m; FAR would allow about 19,200', () => {
    const o = load('soi35-8')
    expect(useStore.getState().frontEdges).toHaveLength(1)
    expect(o.error).toBeNull()
    expect(o.designs[0].gfa).toBeLessThan(10000)
    expect(o.designs[0].height).toBeLessThan(23)
    expect(Math.abs(o.capacity.byFar - 19200)).toBeLessThan(192)
    expect(o.capacity.binding).toBe('class')
  })
  it('Soi 35 at 12 m: a high-rise, capped by FAR', () => {
    const o = load('soi35-12')
    expect(o.designs[0].cls.highRise).toBe(true)
    expect(o.capacity.binding).toBe('FAR')
  })
  it('Soi 39 (lanes nearby) at 8 m: the road caps it under 10,000 m2 and 23 m; FAR would allow about 19,104', () => {
    const o = load('soi39-lanes')
    expect(useStore.getState().frontEdges.length).toBe(2) // the soi side, drawn as two edges
    expect(o.error).toBeNull()
    expect(o.designs[0].gfa).toBeLessThan(10000)
    expect(o.designs[0].height).toBeLessThan(23)
    expect(o.capacity.byFar).toBeCloseTo(19104.96, 0)
    expect(o.capacity.binding).toBe('class')
  })
  it('the 6 m lot is blocked: no footprint', () => {
    const o = load('narrow-lot')
    expect(o.error).toBe('no-footprint')
    expect(o.designs).toHaveLength(0)
  })
})
