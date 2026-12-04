// Reviewer N1 (verdict-5), Amogh's MUST (15:41): the plot-and-FAR sum multiplies out exactly as printed, so the
// plot area shows the precision the sum needs (2,400.35 m²). Reviewer N2: How to use has no undo-key line.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { compute } from '../../engine/engine'
import { buildNarration } from '../buildNarration'
import { PRESETS, edgeNearest } from '../../state/presets'
import { useStore, buildInput } from '../../state/store'
import { normaliseRing } from '../../state/geom'
const num = (s: string) => Number(s.replace(/,/g, ''))
describe('N1: plot area × FAR = the printed product, exactly', () => {
  for (const p of PRESETS) it(p.id, () => {
    const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
    st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
    const input = buildInput(useStore.getState())!; const n = buildNarration(input, compute(input)); if (!n) return
    const mm = n[0].sum.match(/^([\d,]+\.\d{3}) m² × FAR ([\d.]+) = ([\d,]+\.\d\d) m²$/)
    expect(mm, n[0].sum).not.toBeNull()
    expect(Math.abs(num(mm![1]) * Number(mm![2]) - num(mm![3]))).toBeLessThanOrEqual(0.005 + 1e-9)
  })
})
describe('N2: no undo key in How to use', () => {
  it('no Ctrl+Z or ⌘Z', () => expect(readFileSync(new URL('../HowToUse.tsx', import.meta.url), 'utf8')).not.toMatch(/Ctrl\+Z|⌘Z|undo/i))
})
