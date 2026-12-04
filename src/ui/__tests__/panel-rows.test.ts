// bangkok3.html (4 Dec, Amogh's prototype): the right panel's seven rows, each an engine figure.
import { describe, expect, it } from 'vitest'
import { compute } from '../../engine/engine'
import { PRESETS } from '../../state/presets'
import { useStore, buildInput } from '../../state/store'
import { edgeNearest } from '../../state/presets'
import { PANEL_ROWS, panelValues, optionLabel } from '../panelLogic'

function designOf(id: string) {
  const p = PRESETS.find((x) => x.id === id)!
  const st = useStore.getState()
  st.setPlot(p.ring as never, 'draw' as never); st.setUse(p.use); st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
  return (compute(buildInput(useStore.getState())! as never) as unknown as { designs: never[] }).designs
}

describe('panel rows (prototype)', () => {
  it('names the seven rows of the prototype, in order', () => {
    expect(PANEL_ROWS).toEqual(['Road setback', 'Boundary clearance', 'Height at the front', 'Class line', 'Floor area', 'Open ground', 'Parking'])
  })
  it('Soi 35, 8 m road: engine figures in the prototype format', () => {
    const [A, B] = designOf('soi35-8')
    expect(panelValues(A)).toEqual(['2.00', '3.00', '21.00', 'under 23.00', '9,998 m²', '731 m²', '68 spaces'])
    expect(optionLabel(A)).toBe('Most floor area')
    expect(optionLabel(B)).toBe('More planted ground')
  })
  it('Soi 35, 12 m road: a large building', () => {
    const [A] = designOf('soi35-12')
    expect(panelValues(A)).toEqual(['1.20', '6.00', '63.00', 'high-rise allowed', '19,202 m²', '1,440 m²', '130 spaces'])
  })
})
