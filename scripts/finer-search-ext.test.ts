// Extended finer search (4 Dec): any podium height below the building height, plate width / depth /
// tower width every 0.02 from 1 to 0.3. Exact best by branch and bound: candidates are evaluated in
// falling estimate order and the search stops once the estimate is below 0.92 x the best survivor's exact
// floor area (the estimate is an area profile sampled every 0.25 m; maxOverEstimate records how far an
// exact area ever came above its estimate, which must stay under 1/0.92). Also records the engine's own
// Design A (computeLocal) at the time of the run: floor area, shape, every check status, Design B, time.
// Run: FINER_EXT=1 FINER_FROM=900000 FINER_TO=900200 FINER_OUT=path npx vitest run scripts/finer-search-ext
import { it } from 'vitest'
import { writeFileSync, appendFileSync } from 'fs'
import { analyse, computeLocal, search, type SearchResolution, type Options } from '../src/engine/engine'
import { randomPlot } from '../src/engine/__tests__/randomPlots'

const steps = (hi: number, lo: number, d: number) => {
  const out: number[] = []
  for (let k = 0; hi - k * d >= lo - 1e-9; k++) out.push(+(hi - k * d).toFixed(4))
  return out
}
export const BOUND = 0.92
export const FINE_EXT: SearchResolution = {
  widths: steps(1, 0.3, 0.02),
  depths: steps(1, 0.3, 0.02),
  podiumFloors: 'all',
  towerWidths: steps(1, 0.3, 0.02),
  prune: false,
  bestFirst: BOUND,
}
const RES: SearchResolution = process.env.FINER_RES === 'fine05'
  ? { widths: steps(1, 0.3, 0.05), depths: steps(1, 0.3, 0.05), podiumFloors: steps(15, 1, 1).reverse(), towerWidths: steps(1, 0.3, 0.05), prune: false, bestFirst: BOUND }
  : FINE_EXT

it.skipIf(!process.env.FINER_EXT)('extended finer search vs Design A', () => {
  const from = Number(process.env.FINER_FROM ?? 900000), to = Number(process.env.FINER_TO ?? 900200)
  const seeds = process.env.FINER_SEEDS ? process.env.FINER_SEEDS.split(',').map(Number) : Array.from({ length: to - from }, (_, i) => from + i)
  const outPath = process.env.FINER_OUT ?? `docs/review-fixes/finer-search-ext-${from}.jsonl`
  writeFileSync(outPath, '')
  for (const seed of seeds) {
    const p = randomPlot(seed)
    const o: Options = { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 }
    const t0 = performance.now()
    const r = computeLocal(p.ring, [p.road], o)
    const t1 = performance.now()
    const A = r.designs[0] ?? null
    let fine: { gfa: number; kind: string; storeys: number; height: number; regime: string } | null = null
    let evaluated = 0, maxOverEstimate = 0, err: string | null = null
    try {
      const s = analyse(p.ring, [p.road], o)
      if (s.regime.small) for (const g of s.regimes) {
        const x = search(s, g, RES)
        evaluated += x.stats?.evaluated ?? 0
        maxOverEstimate = Math.max(maxOverEstimate, x.stats?.maxOverEstimate ?? 0)
        for (const c of x.survivors) if (!fine || c.m.gfa > fine.gfa) fine = { gfa: c.m.gfa, kind: c.kind, storeys: c.m.storeys, height: c.m.height, regime: c.regime }
      }
    } catch (e) {
      err = String(e)
    }
    const t2 = performance.now()
    appendFileSync(outPath, JSON.stringify({
      seed, label: p.label, error: r.error,
      A: A ? { gfa: A.gfa, floors: A.floors.length, height: A.height, checks: A.checks.map((k) => [k.ruleId, k.status]) } : null,
      B: r.designs[1] ? r.designs[1].gfa : null,
      fine, fineError: err, evaluated, maxOverEstimate,
      msDefault: Math.round(t1 - t0), msFine: Math.round(t2 - t1),
    }) + '\n')
  }
}, 24 * 3600 * 1000)
