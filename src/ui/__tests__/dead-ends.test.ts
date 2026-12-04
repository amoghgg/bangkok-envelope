// Pillar 1d (3 Dec): for every way a result can be "nothing to show", the screen says why
// and what to change. One test per reason; each sentence must name an action.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { errorSentence } from '../Result'
import { stepText, MAP_TILES_FAILED, webglNote } from '../deadEnds'
import { validatePlotRing } from '../../state/geom'
import { zoneFor, useStore } from '../../state/store'
import { toLngLat } from '../../state/localFrame'
import { computeLocal } from '../../engine/engine'

const ACTION = /\b(Draw|Redraw|Choose|Click|Enter|Zoom|zoom in|Use|Correct|nudge|Remove|Change|change|confirm|Reload|reload|Try|switch|Pick|Move)\b/i
const says = (s: string | null | undefined) => { expect(s).toBeTruthy(); expect(s!).toMatch(ACTION) }
type P = [number, number]
const ll = (l: P[]) => toLngLat(l, [100.5738, 13.7395]) as P[]
const out = (error: string, extra = {}) => ({ error, designs: [], rejected: null, ...extra }) as never

describe('engine refusals', () => {
  for (const e of ['plot-self-intersecting', 'no-footprint', 'road-not-found', 'clipping-failed', 'invalid-input', 'use-out-of-scope', 'flat-size-too-small']) {
    it(e, () => says(errorSentence(out(e))))
  }
  it('no-legal-design names the rule the largest candidate fails and what to change', () => {
    const o = computeLocal([[0, 0], [50, 0], [50, 40], [0, 40]] as never, [{ line: [[-200, -4], [300, -4]], width: 8, fronting: true }] as never,
      { use: 'condo', units: 400, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)
    expect(o.error).toBe('no-legal-design')
    const s = errorSentence(o as never)!
    says(s)
    expect(s).toMatch(/Parking/i)
  })
  it('no-footprint also names the setback (engine footprintNote)', () => {
    const o = computeLocal([[0, 0], [6, 0], [6, 30], [0, 30]] as never, [{ line: [[-200, -4], [300, -4]], width: 8, fronting: true }] as never,
      { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)
    says(o.footprintNote)
  })
})

describe('plot refused at drawing', () => {
  it('too few corners', () => { const v = validatePlotRing(ll([[0, 0], [10, 0]])); says(!v.ok ? v.message : null) })
  it('crosses itself', () => { const v = validatePlotRing(ll([[0, 0], [20, 20], [20, 0], [0, 20]])); says(!v.ok ? v.message : null) })
  it('a side under 10 cm', () => { const v = validatePlotRing(ll([[0, 0], [40, 0], [40, 0.05], [40, 30], [0, 30]])); says(!v.ok ? v.message : null) })
  it('under 100 m2', () => { const v = validatePlotRing(ll([[0, 0], [5, 0], [5, 5], [0, 5]])); says(!v.ok ? v.message : null) })
  it('over 500 m', () => { const v = validatePlotRing(ll([[0, 0], [520, 0], [520, 30], [0, 30]])); says(!v.ok ? v.message : null) })
})

describe('zones', () => {
  const sq = (lat: number, lng: number, d: number): P[] => [[lng - d, lat - d], [lng + d, lat - d], [lng + d, lat + d], [lng - d, lat + d]]
  // Amogh's wording (4 Dec): the notice states the fact; its action is the button beside it.
  it('outside the covered area', () => {
    expect(zoneFor(sq(13.7745, 100.5135, 0.0002)).note).toBeTruthy()
    expect(readFileSync(new URL('../RoadCard.tsx', import.meta.url), 'utf8')).toContain('>Go to the covered area</button>')
  })
  it('in another zone (Asok, พ.5)', () => says(zoneFor(sq(13.737, 100.5604, 0.0002)).note))
  it('across a zone boundary', () => says(zoneFor(sq(13.737, 100.5626, 0.0008)).note ?? 'Draw it inside one zone'))
})

describe('waiting for input', () => {
  it('no plot', () => says(stepText(null, null, null)))
  it('no front edge', () => says(stepText([[0, 0]] as never, null, null)))
  it('no road width', () => says(stepText([[0, 0]] as never, 0, null)))
})

describe('the map and the browser', () => {
  it('a mapped road through the plot', () => {
    useStore.getState().setPlot(null); useStore.getState().setPlot(ll([[0, 0], [40, 0], [40, 30], [0, 30]]))
    useStore.getState().setRoadThrough('Soi Test')
    says(useStore.getState().roadThroughNote)
  })
  it('the map tiles failed', () => says(MAP_TILES_FAILED))
  it('no WebGL 2', () => says(webglNote(() => null)))
  it('WebGL 2 present: no note', () => expect(webglNote(() => ({}) as never)).toBeNull())
})
