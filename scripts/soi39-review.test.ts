// On demand: SOI39=out.txt npx vitest run scripts/soi39-review.test.ts
// The three Soi 39 scenarios through the app path (store -> buildInput -> compute).
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { buildInput, useStore } from '../src/state/store'
import { compute } from '../src/engine/engine'
import { capacitySentence } from '../src/engine/display'
import ring from '../src/state/__tests__/fixtures/soi39-plot.json'
import type { Use } from '../src/engine/types'

const runs: [string, number, Use][] = [['condo-8m', 8, 'condo'], ['condo-12m', 12, 'condo'], ['office-10m', 10, 'office']]
it.runIf(!!process.env.SOI39)('soi 39 scenarios', () => {
  const out: string[] = []
  for (const [name, w, use] of runs) {
    const s = useStore.getState()
    s.setPlot(null); s.setPlot(ring as [number, number][]); s.setFrontEdge(2); s.setFrontWidth(w); s.setUse(use)
    const st = useStore.getState()
    const o = compute(buildInput(st)!)
    out.push(`=== ${name}: front edges ${st.frontEdges.map((e) => e + 1).join(', ')}; error ${o.error}`)
    out.push(capacitySentence(o.capacity))
    for (const d of o.designs) {
      out.push(`Design ${d.id}: ${d.goal}`)
      for (const k of d.checks) out.push(`  ${k.status.padEnd(6)} ${k.ruleId.padEnd(15)} ${k.measured === null ? '-' : +k.measured.toFixed(2)} ${k.compare} ${k.limit === null ? '-' : +k.limit.toFixed(2)} ${k.unit}  | ${k.label}`)
    }
  }
  writeFileSync(process.env.SOI39!, out.join('\n') + '\n')
})
