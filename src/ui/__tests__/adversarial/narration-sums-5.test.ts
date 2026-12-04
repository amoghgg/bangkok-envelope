// Review 5 (8da61a8): every sum the build narration shows must add up as printed. Red on 8da61a8 (N1):
// "2,400 m² × FAR 8 = 19,202 m²" (the plot is 2,400.35 m²; the factor is rounded down, the product is right).
// Tightened 4 Dec (final pass): the first version only matched whole numbers, so it passed vacuously once the sum
// printed decimals. Now the sum must be found, multiply out as printed, and the product must equal the engine's
// FAR capacity (capacity.byFar) at the printed precision.
import { describe, expect, it } from 'vitest'
import { compute } from '../../../engine/engine'
import { buildNarration } from '../../buildNarration'
import { PRESETS, edgeNearest } from '../../../state/presets'
import { useStore, buildInput } from '../../../state/store'
import { normaliseRing } from '../../../state/geom'
function load(id: string) {
  const p = PRESETS.find((x) => x.id === id)!
  const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
  st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
  const input = buildInput(useStore.getState())!
  return { input, out: compute(input) }
}
const num = (s: string) => Number(s.replace(/,/g, ''))
describe('narration sums add up as printed (review 5)', () => {
  for (const p of PRESETS) {
    it(`${p.id}: plot area x FAR = the printed product`, () => {
      const { input, out } = load(p.id)
      const n = buildNarration(input, out)
      if (!n) return
      const s = n[0].sum
      const mm = s.match(/^([\d,]+(?:\.\d+)?) m² × FAR ([\d.]+) = ([\d,]+(?:\.\d+)?) m²$/)
      expect(mm, `unrecognised sum: ${s}`).not.toBe(null)
      const dp = (mm![3].split('.')[1] ?? '').length
      const half = 0.5 / 10 ** dp + 1e-9
      expect(Math.abs(num(mm![1]) * Number(mm![2]) - num(mm![3]))).toBeLessThanOrEqual(half)
      expect(Math.abs(out.capacity!.byFar! - num(mm![3]))).toBeLessThanOrEqual(half)
    })
  }
})
