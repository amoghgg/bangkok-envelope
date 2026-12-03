// Ruling (4 Dec): the tie preference never costs more than 1 m2 of floor area against the best design
// found, across the 400 search-fix plots (seeds 900000-900199 and 901000-901199). Opt-in (about 10 min):
//   TIE400=1 [TIE400_OUT=file] npx vitest run tie-preference-400
// Also counts the plots where it changes Design A's shape (against the old order: lower building first).
import { expect, it } from 'vitest'
import { writeFileSync } from 'fs'
import { analyse, search, pick, type Options } from '../engine'
import { randomPlot } from './randomPlots'

it.skipIf(!process.env.TIE400)('tie preference costs at most 1 m2 on 400 plots', () => {
  const rows: string[] = []
  let plots = 0, changed = 0, worst = 0
  for (const seed of [...Array.from({ length: 200 }, (_, i) => 900000 + i), ...Array.from({ length: 200 }, (_, i) => 901000 + i)]) {
    const p = randomPlot(seed)
    const o: Options = { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 }
    const s = analyse(p.ring, [p.road], o)
    if (!s.regime.small) continue
    const surv = s.regimes.flatMap((r) => search(s, r).survivors)
    if (!surv.length) continue
    plots++
    const best = Math.max(...surv.map((c) => c.m.gfa))
    const [A] = pick(surv, true), [A0] = pick(surv, false)
    const cost = best - A.m.gfa
    worst = Math.max(worst, cost)
    expect(cost, `seed ${seed}`).toBeLessThanOrEqual(1)
    if (A !== A0) {
      changed++
      rows.push(`${seed} ${p.label}: with the rule ${A.kind} ${A.m.gfa.toFixed(2)} m2 ${A.m.height} m; lower-first ${A0.kind} ${A0.m.gfa.toFixed(2)} m2 ${A0.m.height} m`)
    }
  }
  const sum = `plots with a design ${plots}; shape changed by the rule ${changed}; largest cost ${worst.toFixed(3)} m2 (best found minus A)`
  writeFileSync(process.env.TIE400_OUT ?? 'docs/review-fixes/tie-preference-400.txt', sum + '\n' + rows.join('\n') + '\n')
}, 4 * 3600 * 1000)
