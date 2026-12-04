// Design step 4: the build narration. Each step's sum uses the confirmed road width and the engine's own numbers.
import { describe, expect, it } from 'vitest'
import { compute } from '../../engine/engine'
import { buildNarration } from '../buildNarration'
import { PRESETS, edgeNearest } from '../../state/presets'
import { useStore, buildInput } from '../../state/store'
import { normaliseRing } from '../../state/geom'

function load(id: string) {
  const p = PRESETS.find((x) => x.id === id)!
  const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
  st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
  const input = buildInput(useStore.getState())!
  return { input, out: compute(input) }
}

describe('build narration', () => {
  it('Soi 35, 8 m road: six numbered steps whose sums agree with the engine', () => {
    const { input, out } = load('soi35-8')
    const n = buildNarration(input, out)!
    expect(n.map((s) => s.key)).toEqual(['plot', 'road', 'boundary', 'height', 'class', 'floors'])
    expect(n.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6])
    expect(n[0].sum).toMatch(/^2,400\.35\d m² × FAR 8 = 19,202\.8\d m²$/)
    expect(n[1].sum).toBe('6.0 m from the road centre line − half the 8.0 m road = 2.0 m')
    expect(n[2].sum).toBe('the larger of 3.0 m (sides not on the road) and 2.0 m (for the part above 15 m) = 3.0 m')
    expect(n[3].sum).toBe('2 × (8.0 m road + 2.0 m setback) = 20.0 m at the setback line')
    expect(n[4].sum).toBe('8.0 m road, under 10 m: under 23.0 m')
    const A = out.designs[0]
    expect(n[5].sum).toBe(`${A.floors.length} floors × 3.0 m + 3.0 m overrun = ${A.height.toFixed(1)} m; ${Math.floor(A.gfa).toLocaleString('en-GB')} m²`)
    for (const s of n) { expect(s.sentence).toMatch(/^[A-Z].*\.$/); expect(s.sentence.split('. ').length).toBe(1) }
    expect(n.slice(0, 5).every((s) => s.mesh !== null)).toBe(true)
  })
  it('Soi 35, 12 m road, a large building: the 6 m all-round clearance and no class cap', () => {
    const { input, out } = load('soi35-12')
    expect(out.designs[0].regime).toBe('large')
    const n = buildNarration(input, out)!
    expect(n[1].sum).toBe('10% of the 12.0 m road = 1.2 m')
    expect(n[2].sum).toBe('the largest of 1.2 m (road setback), 2.0 m (for the part above 15 m) and 6.0 m (large building) = 6.0 m from every boundary')
    expect(n[3].sum).toBe('2 × (12.0 m road + 6.0 m setback) = 36.0 m at the setback line')
    expect(n[4].sum).toBe('12.0 m road, 10 m or more: no class cap')
    expect(n[5].sum).toBe('20 floors × 3.0 m + 3.0 m overrun = 63.0 m; 19,202 m²') // docs/PRESETS.md rows 2-3
  })
  it('no design, no narration', () => {
    const { input } = load('soi35-8')
    expect(buildNarration(input, { designs: [] } as never)).toBe(null)
  })
})
