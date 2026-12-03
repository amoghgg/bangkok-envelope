// Block 7: three presets from bundled data, each computing what its title says.
import { describe, expect, it, beforeEach } from 'vitest'
import { PRESETS, edgeNearest } from '../presets'
import { useStore, buildInput } from '../store'
import { normaliseRing } from '../geom'
import { compute } from '../../engine/engine'
import { toLocal } from '../localFrame'
import { edgesNearLines, lineThroughPlot } from '../roadsNear'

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
  it('four: Soi 35 at 8 m opens first, then Soi 35 at 12 m, Soi 39 (second road alongside), the 6 m lot', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['soi35-8', 'soi35-12', 'soi39-alongside', 'narrow-lot'])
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
  // Ruling (3 Dec): moved south so Soi Phrom Sak runs along its north side, 4 m off the mapped
  // centreline, without crossing it. Hand figures in docs/PRESETS.md.
  it('Soi 39 (second road alongside): about 1,497 m2; FAR would allow about 11,979; under 23 m and 10,000 m2', () => {
    const o = load('soi39-alongside')
    expect(useStore.getState().frontEdges).toHaveLength(2) // the soi side, drawn as two edges
    expect(o.error).toBeNull()
    expect(Math.abs(o.capacity.byFar - 11979)).toBeLessThan(120)
    expect(o.designs[0].height).toBeLessThan(23)
    expect(o.designs[0].gfa).toBeLessThan(10000)
  })
  it('Soi 39 (second road alongside): the mapped Soi Phrom Sak runs along the north edge, not through the plot', () => {
    const p = PRESETS.find((x) => x.id === 'soi39-alongside')!
    const loc = toLocal(p.ring)
    // Soi Phrom Sak as mapped (OpenFreeMap tiles, 3 Dec), two points either side of the plot
    const soi = toLocal([[100.571750, 13.737384], [100.572855, 13.737321]], loc.origin).ring as [number, number][]
    expect(lineThroughPlot(loc.ring as [number, number][], soi)).toBe(false)
    expect(edgesNearLines(loc.ring as [number, number][], [soi])).toEqual([1])
  })
  it("B's card claims 'within 10% of A's area' only when it is", () => {
    for (const id of ['soi35-8', 'soi35-12', 'soi39-alongside']) {
      const [A, B] = load(id).designs
      if (B && /within 10% of A/.test(B.goal)) expect(B.gfa).toBeGreaterThanOrEqual(0.9 * A.gfa - 1e-6)
    }
  })
  it('no example description presents its road width as surveyed', () => {
    for (const p of PRESETS) expect(p.blurb).toMatch(/assumed for this example, not surveyed/)
  })
  it('the 6 m lot is blocked: no footprint', () => {
    const o = load('narrow-lot')
    expect(o.error).toBe('no-footprint')
    expect(o.designs).toHaveLength(0)
  })
})
