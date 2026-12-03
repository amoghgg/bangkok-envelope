// Review check: is Design A close to the true maximum? Re-run the same search at a much finer
// resolution on 200 random plots and compare. Run with FINER=1 (optionally FINER_OUT=path,
// FINER_FROM / FINER_TO to run a seed range). Writes one JSON line per plot.
import { it } from 'vitest'
import { writeFileSync } from 'fs'
import { analyse, computeLocal, search, type SearchResolution, type Options } from '../src/engine/engine'
import { randomPlot } from '../src/engine/__tests__/randomPlots'

const steps = (hi: number, lo: number, d: number) => {
  const out: number[] = []
  for (let k = 0; hi - k * d >= lo - 1e-9; k++) out.push(+(hi - k * d).toFixed(4))
  return out
}
/** Plate width and depth fractions every 0.05 from 1 to 0.3 (default: 3 values each, 0.2-0.25 apart),
 *  podium heights 1-15 floors (default 2-6), every width for the tower (default 2), no pruning. */
export const FINE: SearchResolution = {
  widths: steps(1, 0.3, 0.05),
  depths: steps(1, 0.3, 0.05),
  podiumFloors: steps(15, 1, 1).reverse(), // ascending: the search stops at the first podium as tall as the building
  towerWidths: steps(1, 0.3, 0.05),
  prune: false,
}

it.skipIf(!process.env.FINER)('finer search vs Design A on 200 plots', () => {
  const from = Number(process.env.FINER_FROM ?? 900000), to = Number(process.env.FINER_TO ?? 900200)
  const out: string[] = []
  for (let seed = from; seed < to; seed++) {
    const p = randomPlot(seed)
    const o: Options = { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 }
    const t0 = performance.now()
    const r = computeLocal(p.ring, [p.road], o)
    const t1 = performance.now()
    const A = r.designs[0] ?? null
    let fine: { gfa: number; kind: string; storeys: number; height: number; regime: string } | null = null
    let evaluated = 0
    {
      try {
        const s = analyse(p.ring, [p.road], o)
        if (s.regime.small) for (const g of s.regimes) {
          const x = search(s, g, FINE)
          evaluated += x.survivors.length + x.rejected.length
          for (const c of x.survivors) if (!fine || c.m.gfa > fine.gfa) fine = { gfa: c.m.gfa, kind: c.kind, storeys: c.m.storeys, height: c.m.height, regime: c.regime }
        }
      } catch {
        fine = null
      }
    }
    const t2 = performance.now()
    const a = A?.gfa ?? null, f = fine?.gfa ?? null
    const gap = a !== null && f !== null ? f - a : null
    out.push(JSON.stringify({
      seed, label: p.label, error: r.error, A: a, Akind: A ? `${A.floors.length}F h${A.height}` : null,
      fine: f, fineKind: fine, gap, gapPct: gap !== null && a ? (gap / a) * 100 : null,
      msDefault: Math.round(t1 - t0), msFine: Math.round(t2 - t1), evaluated,
    }))
  }
  writeFileSync(process.env.FINER_OUT ?? `docs/review-fixes/finer-search-200.jsonl`, out.join('\n') + '\n')
}, 24 * 3600 * 1000)
