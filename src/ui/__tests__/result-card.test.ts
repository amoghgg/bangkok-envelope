// Design step 5: the result card's decisions (pure).
import { describe, expect, it } from 'vitest'
import { replayStepFor, cameraFor, floorMarkers, neighboursAnswer } from '../resultCardLogic'
import { compute } from '../../engine/engine'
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

describe('result card', () => {
  it('each shape rule replays its own step; other rules replay nothing', () => {
    expect(replayStepFor('R-55-cl41')).toBe(1)
    expect(replayStepFor('R-SMALL-SIDE')).toBe(2)
    expect(replayStepFor('BMA-55')).toBe(2)
    expect(replayStepFor('R-33-cl4')).toBe(2)
    expect(replayStepFor('R-55-cl44')).toBe(3)
    expect(replayStepFor('R-33-road')).toBe(4)
    expect(replayStepFor('Z10-FAR' as never)).toBe(null)
  })
  it('the camera looks from the road for road rules, from above for boundaries', () => {
    expect(cameraFor('R-55-cl41')).toBe('road')
    expect(cameraFor('R-55-cl44')).toBe('road')
    expect(cameraFor('R-SMALL-SIDE')).toBe('top')
    expect(cameraFor('R-33-cl4')).toBe('top')
    expect(cameraFor('Z10-FAR' as never)).toBe('tilt')
  })
  it('one marker per floor at its top, then the overrun', () => {
    const { out } = load('soi35-12')
    const A = out.designs[0]
    const mk = floorMarkers(A)
    expect(mk.length).toBe(A.floors.length + 1)
    expect(mk[0]).toEqual({ z: A.floors[0].z1, text: `Floor 1 · ${A.floors[0].z1.toFixed(1)} m` })
    expect(mk[mk.length - 1].text).toBe(`Top of the overrun · ${A.height.toFixed(1)} m`)
  })
  it('says why neighbours can be taller, with this plot\'s own road and height line', () => {
    const { input, out } = load('soi35-8')
    const t = neighboursAnswer(input, out)
    expect(t).toMatch(/8\.0 m road/)
    expect(t).toMatch(/20\.0 m at the setback line/)
    expect(t).toMatch(/under 23\.0 m/)
    expect(t.split(/(?<=\.)\s/).length).toBeLessThanOrEqual(3)
  })
})
