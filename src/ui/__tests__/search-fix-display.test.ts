// Search fix, gate a as ruled (4 Dec): every number and sentence the site displays for the golden cases and
// the presets is unchanged by the new search. Renders what the panel shows for each design (card, check
// rows, design assumptions, dropped candidates, rules list) plus the limit sentence and the FAR line, with
// the old search (LEGACY_RESOLUTION) and the new one, and compares the text. Opt-in (a few minutes):
//   SEARCHFIX_DISPLAY=1 [SEARCHFIX_DISPLAY_OUT=file] npx vitest run search-fix-display
import { expect, it } from 'vitest'
import { writeFileSync } from 'fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DesignPicker, ChecksList } from '../Checks'
import { AssumptionsNote, DisqualifiedNote, RulesList } from '../Result'
import { compute, computeLimit, computeLocal, computeLimitLocal, setSearchResolution, LEGACY_RESOLUTION, DEFAULT_RESOLUTION, type EngineResult } from '../../engine/engine'
import { siteSentence, farUseSentence } from '../../engine/display'
import raw from '../../engine/__tests__/cases.json'
import { parseCases } from '../../rules/casesSchema'
import { PRESETS, edgeNearest } from '../../state/presets'
import { useStore, buildInput } from '../../state/store'
import { normaliseRing } from '../../state/geom'
import type { Ring, Road, Use } from '../../engine/types'

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
function shown(o: EngineResult, L: ReturnType<typeof computeLimit>, w: number): string[] {
  const out = { ...o, limit: L.limit, limitPending: false, capacity: L.binding ? { ...o.capacity, binding: L.binding } : o.capacity }
  const lines = [`sentence: ${siteSentence(out as never, w)}`]
  if (!o.designs.length) return lines
  lines.push(`far: ${farUseSentence(o.capacity.byFar, o.designs[0].gfa)}`)
  lines.push(`cards: ${text(renderToStaticMarkup(createElement(DesignPicker, { designs: o.designs as never, shown: 'A', onShow: () => {}, drops: o.assumptionDrops })))}`)
  for (const d of o.designs) {
    lines.push(`${d.id} checks: ${text(renderToStaticMarkup(createElement(ChecksList, { checks: d.checks as never })))}`)
    lines.push(`${d.id} assumptions: ${text(renderToStaticMarkup(createElement(AssumptionsNote, { design: d as never, drops: o.assumptionDrops })))}`)
  }
  lines.push(`dropped: ${text(renderToStaticMarkup(createElement(DisqualifiedNote, { list: o.disqualified as never })))}`)
  lines.push(`rules: ${text(renderToStaticMarkup(createElement(RulesList, { rules: o.rules as never })))}`)
  return lines
}

it.skipIf(!process.env.SEARCHFIX_DISPLAY)('golden cases and presets: the displayed text is unchanged', () => {
  const file = parseCases(raw)
  const cases: { id: string; w: number; run: () => EngineResult; limit: () => ReturnType<typeof computeLimit> }[] = []
  for (const g of file.golden) {
    const c = g.input as unknown as { plot: Ring; roads: Road[]; use: Use; units: number | null; nearestStationM: number | null }
    const o = { use: c.use, units: c.units, nearestStationM: c.nearestStationM, floorHeight: file.defaults.floorHeight as number, overrun: file.defaults.overrun as number }
    cases.push({ id: `golden ${g.id}`, w: c.roads[0].width, run: () => computeLocal(c.plot, c.roads, { ...o, limits: 'later' }), limit: () => computeLimitLocal(c.plot, c.roads, o) })
  }
  for (const p of PRESETS) {
    const st = useStore.getState()
    st.setMapRoadEdges([]); st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
    st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
    const input = buildInput(useStore.getState())!
    cases.push({ id: `preset ${p.id}`, w: p.width, run: () => compute({ ...input, limits: 'later' }), limit: () => computeLimit(input) })
  }
  const report: string[] = []
  const diffs: string[] = []
  for (const c of cases) {
    const at = (r: typeof LEGACY_RESOLUTION) => { setSearchResolution(r); try { return shown(c.run(), c.limit(), c.w) } finally { setSearchResolution(DEFAULT_RESOLUTION) } }
    const a = at(LEGACY_RESOLUTION), b = at(DEFAULT_RESOLUTION)
    const changed = a.map((l, i) => [l, b[i]] as const).filter(([x, y]) => x !== y)
    if (a.length !== b.length) changed.push([`${a.length} lines`, `${b.length} lines`])
    report.push(`${c.id}: ${changed.length ? `${changed.length} displayed line(s) differ` : 'identical'}`)
    for (const [x, y] of changed) {
      // Show the first point of difference in each line.
      let i = 0
      while (i < x.length && x[i] === y[i]) i++
      report.push(`  old: …${x.slice(Math.max(0, i - 80), i + 120)}`, `  new: …${y.slice(Math.max(0, i - 80), i + 120)}`)
      diffs.push(c.id)
    }
  }
  if (process.env.SEARCHFIX_DISPLAY_OUT) writeFileSync(process.env.SEARCHFIX_DISPLAY_OUT, report.join('\n') + '\n')
  expect(diffs).toEqual([])
}, 3600_000)
