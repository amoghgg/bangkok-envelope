// bangkok3.html (4 Dec, Amogh's prototype): the right panel's seven rows, each an engine figure.
import { describe, expect, it } from 'vitest'
import { compute } from '../../engine/engine'
import { PRESETS } from '../../state/presets'
import { useStore, buildInput } from '../../state/store'
import { edgeNearest } from '../../state/presets'
import { PANEL_ROWS, panelValues, optionLabel, noDesignCap, parkingCap } from '../panelLogic'

function designOf(id: string) {
  const p = PRESETS.find((x) => x.id === id)!
  const st = useStore.getState()
  st.setPlot(p.ring as never, 'draw' as never); st.setUse(p.use); st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
  return (compute(buildInput(useStore.getState())! as never) as unknown as { designs: never[] }).designs
}

describe('panel rows (prototype)', () => {
  it('names the seven rows of the prototype, in order', () => {
    expect(PANEL_ROWS).toEqual(['Road setback', 'Boundary clearance', 'Height at the front', 'Building class', 'Floor area', 'Open ground', 'Parking'])
  })
  it('Soi 35, 8 m road: engine figures in the prototype format', () => {
    const [A, B] = designOf('soi35-8')
    expect(panelValues(A)).toEqual(['2.00 m', '3.00 m', '21.00 m', 'must stay under 23.00 m', '9,998 m²', '731 m²', '68 spaces'])
    expect(optionLabel(A)).toBe('Most floor area')
    expect(optionLabel(B)).toBe('More planted ground')
  })
  it('Soi 35, 12 m road: a large building', () => {
    const [A] = designOf('soi35-12')
    expect(panelValues(A)).toEqual(['1.20 m', '6.00 m', '63.00 m', 'may be a high-rise', '19,202 m²', '1,440 m²', '130 spaces'])
  })
})

describe('client wording (4 Dec): no design, and the parking i', () => {
  it('a plot with no design gets a result caption, not an alarm: what happened and what to try', () => {
    const c = noDesignCap('After the road setback and the boundary distances nothing buildable is left. Draw a larger or wider plot.')
    expect(c.t).toBe('Result · No building fits')
    expect(c.s).toBe('nothing can be placed on this plot as drawn')
    expect(c.x).toMatch(/^After the road setback/)
  })
  it('the parking i: provided and required, in one short line, and whether a person must confirm it', () => {
    const [A] = designOf('soi35-8')
    const k = (A as { checks: { ruleId: string }[] }).checks.find((x) => x.ruleId === 'PARK-BMA') as never
    expect(parkingCap(k)).toEqual({ t: 'How many cars come with it?', s: '68 spaces', x: '68 spaces inside the building. The rules ask for at least 68. This reading of the parking rule is assumed. A person should confirm it.' })
  })
})
