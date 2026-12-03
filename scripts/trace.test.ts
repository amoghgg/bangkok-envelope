// Pillar 1e: print the traceability table for the two Soi 35 presets (run with TRACE_OUT=path).
import { it } from 'vitest'
import { writeFileSync } from 'fs'
import { PRESETS, edgeNearest } from '../src/state/presets'
import { useStore, buildInput } from '../src/state/store'
import { normaliseRing } from '../src/state/geom'
import { compute } from '../src/engine/engine'
import { ledger, parameterDefaults } from '../src/rules/schema'
import { siteSentence, designSentence, capacitySentence } from '../src/engine/display'

it.skipIf(!process.env.TRACE_OUT)('trace', () => {
  const ids = new Set(ledger.rules.map((r) => r.id))
  const lines: string[] = []
  for (const id of ['soi35-8', 'soi35-12']) {
    const p = PRESETS.find((x) => x.id === id)!
    const st = useStore.getState(); st.setPlot(null); st.setPlot(normaliseRing(p.ring)); st.setUse(p.use)
    st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear)); st.setFrontWidth(p.width)
    const o = compute(buildInput(useStore.getState())!)
    lines.push(`\n### ${p.title}\n`, `Site sentence: ${siteSentence(o, p.width)}`, `Capacity sentence: ${capacitySentence(o.capacity)}`, ...o.designs.map((d) => `Design sentence: ${designSentence(d)}`), '')
    lines.push('| Shown on | Number(s) | Rule id | In rules.json | Clause | Working |', '|---|---|---|---|---|---|')
    for (const d of o.designs) for (const k of d.checks) {
      const nums = [k.measured, k.limit].filter((x) => x !== null).map((x) => (x as number).toLocaleString('en-GB', { maximumFractionDigits: 2 })).join(' / ') || '(none: needs review)'
      lines.push(`| Design ${d.id} check row | ${nums} ${k.unit} | ${k.ruleId} | ${ids.has(k.ruleId) ? 'yes' : '**ORPHAN**'} | ${k.source} | ${k.label.replace(/\|/g, '/')} (${k.compare}) |`)
    }
    for (const r of o.rules) if (r.value !== null) {
      lines.push(`| Rules list | ${r.value.toLocaleString('en-GB', { maximumFractionDigits: 2 })} ${r.unit} | ${r.ruleId} | ${ids.has(r.ruleId) ? 'yes' : '**ORPHAN**'} | ${r.source} | ${(r.formula ?? '').replace(/\|/g, '/')} |`)
    }
  }
  lines.push('', `Parameters used in the sentences (rules.json "parameters"): floorHeight ${parameterDefaults.floorHeight}, overrun ${parameterDefaults.overrun}, parkingAreaPerSpace ${parameterDefaults.parkingAreaPerSpace}, liftCoreArea ${parameterDefaults.liftCoreArea}, minFloorPlate ${parameterDefaults.minFloorPlate}, maxSlenderness ${parameterDefaults.maxSlenderness}, minAvgFlatSize ${parameterDefaults.minAvgFlatSize}.`)
  writeFileSync(process.env.TRACE_OUT!, lines.join('\n'))
})
