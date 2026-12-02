// Scenario report, run on demand only:  SCENARIOS=out.txt npx vitest run scripts/scenarios.test.ts
// Writes every design's checks for fixed plots, so a refactor can be diffed
// for any change in what a check reports.
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { computeLocal } from '../src/engine/engine'
import type { Ring, Road, Use } from '../src/engine/types'

const rect: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const ell: Ring = [[-20, -30], [20, -30], [20, 0], [0, 0], [0, 30], [-20, 30]]
const road = (w: number): Road[] => [{ line: [[-100, -30 - w / 2], [100, -30 - w / 2]], width: w, fronting: true }]
const runs: [string, Ring, number, Use, number | null][] = [
  ['rect road 8 condo', rect, 8, 'condo', null],
  ['rect road 12 condo', rect, 12, 'condo', null],
  ['rect road 10 office stn 1100', rect, 10, 'office', 1100],
  ['rect road 10 office stn 400', rect, 10, 'office', 400],
  ['L road 12 condo', ell, 12, 'condo', null],
]
const f = (x: number | null) => (x === null ? '-' : String(+x.toFixed(2)))

it.runIf(!!process.env.SCENARIOS)('scenario report', () => {
  const lines: string[] = []
  for (const [name, ring, w, use, stn] of runs) {
    const o = computeLocal(ring, road(w), { use, units: null, nearestStationM: stn })
    lines.push(`=== ${name}: error ${o.error} capacity ${JSON.stringify(o.capacity)}`)
    for (const d of o.designs) {
      lines.push(`Design ${d.id} [${d.regime}] gfa ${f(d.gfa)} h ${f(d.height)} floors ${d.floors.length} open ${f(d.openGround)} planted ${f(d.plantedGround)} parking ${d.parking.spaces}`)
      for (const k of d.checks) lines.push(`  ${k.status.padEnd(6)} ${k.ruleId.padEnd(15)} ${f(k.measured)} ${k.compare} ${f(k.limit)} ${k.unit}`)
    }
    if (o.rejected) lines.push(`Rejected ${f(o.rejected.gfa)} ${f(o.rejected.height)}: ${o.rejected.checks.filter((k) => k.status === 'fail').map((k) => k.ruleId).join(', ')}`)
  }
  writeFileSync(process.env.SCENARIOS!, lines.join('\n') + '\n')
})
