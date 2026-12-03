// Ruling (4 Dec, gate f): ties. DESIGN ASSUMPTION, NOT LAW. Order of preference: larger floor area
// (beyond the 1 m2 tolerance), then a single block over a design with a set-back top, then the lower building.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { computeLocal, compute, pick, setSearchResolution, LEGACY_RESOLUTION, DEFAULT_RESOLUTION, TIE_PREFERENCE, type EngineResult } from '../engine'
import raw from './cases.json'
import { parseCases } from '../../rules/casesSchema'
import { siteSentence } from '../display'
import { PRESETS, edgeNearest } from '../../state/presets'
import { useStore, buildInput } from '../../state/store'
import { normaliseRing } from '../../state/geom'
import type { Ring, Road, Use } from '../types'

const c = (gfa: number, height: number, kind: string) => ({ m: { gfa, height, planted: 0 }, regime: 'small', kind }) as never
const gfaOf = (x: unknown) => (x as { m: { gfa: number; height: number }; kind: string })

describe('tie preference (design assumption, not law)', () => {
  it('is declared as a design assumption', () => {
    expect(TIE_PREFERENCE.status).toBe('DESIGN ASSUMPTION, NOT LAW')
  })
  it('is shown in Method and limits, labelled as a design assumption, not law', () => {
    const app = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8')
    const method = app.slice(app.indexOf('id="method"'), app.indexOf('</section>', app.indexOf('id="method"')))
    expect(method).toContain('<strong>Ties (design assumption, not law):</strong> among designs within 1')
    expect(method).toContain('a single block comes before a design whose upper floors are set back, then the lower building')
  })
  it('within 1 m2, a single block beats a lower design with a set-back top', () => {
    const [A] = pick([c(10000, 27, 'podium 8F + tower 1F w1'), c(9999.2, 30, 'block 9F w1 d1')])
    expect(gfaOf(A).kind).toBe('block 9F w1 d1')
  })
  it('then the lower building', () => {
    const [A] = pick([c(10000, 30, 'block 9F w1 d1'), c(9999.2, 27, 'block 8F w1 d1')])
    expect(gfaOf(A).m.height).toBe(27)
  })
  it('more than 1 m2 larger always wins', () => {
    const [A] = pick([c(10001.5, 27, 'podium 8F + tower 1F w1'), c(10000, 30, 'block 9F w1 d1')])
    expect(gfaOf(A).kind).toBe('podium 8F + tower 1F w1')
  })
})

// The designs, the named limit and the limit sentence are byte-identical to the search before the fix.
// Not compared: the relaxed searches' own floor areas (limit.effects[].gfa / gain) and capacity.byEnvelope
// (the allowed space): both search with a rule switched off, where the new search finds larger designs
// (docs/review-fixes/search-fix.md).
describe('tie preference keeps these results as before the search fix', () => {
  const file = parseCases(raw)
  const same = (run: () => EngineResult, w: number) => {
    const at = (r: typeof LEGACY_RESOLUTION) => {
      setSearchResolution(r)
      try {
        const o = run()
        const L = o.limit
        const named = L && { ruleIds: L.ruleIds, labels: L.labels, assumptions: L.assumptions, together: L.together, keys: L.keys }
        return JSON.stringify({ designs: o.designs, named, sentence: siteSentence(o, w) })
      } finally { setSearchResolution(DEFAULT_RESOLUTION) }
    }
    expect(at(DEFAULT_RESOLUTION)).toBe(at(LEGACY_RESOLUTION))
  }
  for (const id of ['A', 'E', 'D-no-station']) {
    it(`golden ${id}`, () => {
      const g = file.golden.find((x) => x.id === id)!
      const k = g.input as unknown as { plot: Ring; roads: Road[]; use: Use; units: number | null; nearestStationM: number | null }
      same(() => computeLocal(k.plot, k.roads, { use: k.use, units: k.units, nearestStationM: k.nearestStationM, floorHeight: file.defaults.floorHeight as number, overrun: file.defaults.overrun as number }), k.roads[0].width)
    }, 60_000)
  }
  it('preset Soi 35, 12 m', () => {
    const p = PRESETS.find((x) => x.id === 'soi35-12')!
    const st = useStore.getState()
    st.setMapRoadEdges([]); st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
    st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
    const input = buildInput(useStore.getState())!
    same(() => compute(input), p.width)
  }, 60_000)
})
