// Reviewer L1 (review 4): the limit sentence read "a NaN m road". No sentence the site prints may ever carry
// NaN, undefined, null, Infinity or an empty number. This scans every sentence built from an engine output:
// the headline (with the limit read), the FAR line, each design sentence, each check label and its detail.
// CI runs the golden cases, the presets and random plots 1-40. The full 911 snapshot items run with
// SENT_SET=seeds SENT_RANGE=a-b (and SENT_SET=golden); results in docs/review-fixes/no-nan-911.txt.
import { describe, expect, it } from 'vitest'
import { computeLocal, compute } from '../../engine/engine'
import { siteSentence, farUseSentence, designSentence, rowText, closestFailSentence } from '../../engine/display'
import { randomPlot } from '../../engine/__tests__/randomPlots'
import raw from '../../engine/__tests__/cases.json'
import { parseCases } from '../../rules/casesSchema'
import { PRESETS, edgeNearest } from '../presets'
import { useStore, buildInput } from '../store'
import { normaliseRing } from '../geom'

type Out = ReturnType<typeof computeLocal>
const BAD = /NaN|undefined|\bnull\b|Infinity|\b(?:a|an|of|to|at|by|about|under|over|is|are|allows?)\s+(?:m2?|%)(?=[\s.,;)]|$)|\(\s*(?:m2?|%)\b/

export function sentencesOf(o: Out, w: number, units: number | null = null): string[] {
  const out: (string | null | undefined)[] = [siteSentence(o as never, w, undefined, units)]
  if (o.rejected) out.push(closestFailSentence(o as never, w, units))
  const A = o.designs[0]
  if (A && Number.isFinite(o.capacity.byFar)) out.push(farUseSentence(o.capacity.byFar, A.gfa))
  for (const d of [...o.designs, ...(o.rejected ? [o.rejected] : [])]) {
    if ('floors' in d && 'cls' in d) out.push(designSentence(d as never))
    for (const k of d.checks) { const t = rowText(k.label); out.push(k.label, t.label, t.detail) }
  }
  return out.filter((s): s is string => typeof s === 'string')
}

const scan = (id: string, o: Out | null, w: number) => (o ? sentencesOf(o, w).filter((s) => BAD.test(s)).map((s) => `${id}: ${s}`) : [])

const golden = () => {
  const file = parseCases(raw)
  return file.golden.map((g) => {
    const c = g.input as any
    const w = c.roads.find((r: any) => r.fronting)?.width ?? 0
    return scan(`golden ${g.id}`, computeLocal(c.plot, c.roads, { use: c.use, units: c.units, nearestStationM: c.nearestStationM, floorHeight: file.defaults.floorHeight, overrun: file.defaults.overrun } as never), w)
  }).flat()
}
const presets = () => PRESETS.flatMap((p) => {
  useStore.getState().setMapRoadEdges([])
  const st = useStore.getState()
  st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
  st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
  const input = buildInput(useStore.getState())
  return scan(`preset ${p.id}`, input ? compute(input) : null, p.width)
})
const seeds = (a: number, b: number) => {
  const bad: string[] = []
  for (let s = a; s <= b; s++) {
    const p = randomPlot(s)
    bad.push(...scan(`seed ${s}`, computeLocal(p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 } as never), p.road.width))
  }
  return bad
}

describe('no sentence prints NaN, undefined, null or an empty number', () => {
  it('the pattern catches what it must', () => {
    for (const s of ['a NaN m road would allow 5% more', 'undefined', 'set by null', 'up to Infinity m', 'an  m road', 'a m road', 'allows m2 of floor area', 'grow by about %.']) expect(s, s).toMatch(BAD)
    for (const s of ['an 8 m road would allow 5% more', 'Design A reaches 9,998 m2.', 'the road setback']) expect(s, s).not.toMatch(BAD)
  })
  it('the road setback, when it limits a plot, is never read as a road (the reviewer\'s L1 plots)', () => {
    const bad: string[] = []
    for (const [W, D, w] of [[16, 67, 6], [20, 80, 6], [25, 80, 6], [54, 24, 6], [17, 60, 6], [30, 70, 6]]) {
      bad.push(...scan(`${W}x${D} road ${w}`, computeLocal([[0, 0], [W, 0], [W, D], [0, D]], [{ line: [[-100, -w / 2], [200, -w / 2]], width: w, fronting: true }], { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never), w))
    }
    expect(bad).toEqual([])
  }, 900000)
  const set = process.env.SENT_SET
  if (set === 'seeds') {
    const [a, b] = process.env.SENT_RANGE!.split('-').map(Number)
    it(`seeds ${a}-${b}`, () => expect(seeds(a, b)).toEqual([]), 3600000)
  } else if (set === 'golden') {
    it('golden cases and presets', () => expect([...golden(), ...presets()]).toEqual([]), 3600000)
  } else {
    it('golden cases, presets and random plots 1-40', () => expect([...golden(), ...presets(), ...seeds(1, 40)]).toEqual([]), 3600000)
  }
})
