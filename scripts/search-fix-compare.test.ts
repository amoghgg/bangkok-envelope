// Search fix (4 Dec), gates a, c, d, g: the old search (LEGACY_RESOLUTION) and the new one
// (DEFAULT_RESOLUTION) on the same plots in the same process, one at a time, old then new.
// Run: CMP=<set> CMP_OUT=<file> npx vitest run scripts/search-fix-compare
//   sets: p900 (seeds 900000-900199), p901 (901000-901199), sweep (reviewer's seed-9191 plots, N=300),
//         golden (cases.json inputs), presets (src/state/presets.ts), n1 (the reviewer's three N1 plots)
import { it } from 'vitest'
import { writeFileSync, appendFileSync } from 'fs'
import { analyse, computeLocal, compute, computeLimit, computeLimitLocal, search, setSearchResolution, LEGACY_RESOLUTION, DEFAULT_RESOLUTION, type Options, type SearchResolution, type EngineResult } from '../src/engine/engine'
import { randomPlot } from '../src/engine/__tests__/randomPlots'
import raw from '../src/engine/__tests__/cases.json'
import { parseCases } from '../src/rules/casesSchema'
import { PRESETS, edgeNearest } from '../src/state/presets'
import { useStore, buildInput } from '../src/state/store'
import { normaliseRing } from '../src/state/geom'
import type { Input, Ring, Road, RuleId, Use } from '../src/engine/types'
import { FINE_EXT } from './finer-search-ext.test'

type P = [number, number]
interface Item { id: string; run: () => EngineResult; limit: () => ReturnType<typeof computeLimit>; relaxed?: (ids: RuleId[]) => EngineResult; local?: { ring: Ring; roads: Road[]; o: Options } }

// The reviewer's sweep generator (src/engine/__tests__/adversarial/sweep-limits.test.ts), copied line for
// line: that file keeps it inside its test body, so it cannot be imported. Same seed, same order.
function sweepPlots(N = 300, seed0 = 9191) {
  let seed = seed0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rot = (r: P[], deg: number): P[] => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return r.map(([x, y]) => [x * c - y * s, x * s + y * c]) }
  const out: { t: number; label: string; ring: Ring; roads: Road[]; o: Options }[] = []
  for (let t = 0; t < N; t++) {
    const W = 15 + rnd() * 75, D = 20 + rnd() * 75, w = [6, 8, 9.99, 10, 12, 15, 18, 25][Math.floor(rnd() * 8)]
    const shape = rnd(); const deg = Math.floor(rnd() * 360)
    let ring: P[] = shape < 0.6 ? [[0, 0], [W, 0], [W, D], [0, D]] : shape < 0.8 ? [[0, 0], [W, 0], [W, D * 0.5], [W * 0.5, D * 0.5], [W * 0.5, D], [0, D]] : [[0, 0], [W, 0], [W * 0.85, D], [W * 0.1, D]]
    const use: Use = rnd() < 0.8 ? 'condo' : 'office'
    const st = use === 'office' ? (rnd() < 0.5 ? 2000 : 300) : null
    const roads: Road[] = [{ line: [[-100, -w / 2], [100 + W, -w / 2]], width: w, fronting: true }]
    const second = rnd(); const w2 = [4, 6, 8, 10, 12][Math.floor(rnd() * 5)]
    let tag = ''
    if (shape < 0.6 && second < 0.25) { roads.push({ line: [[-100, D + w2 / 2], [100 + W, D + w2 / 2]], width: w2, fronting: false }); tag = ` +rear ${w2}` }
    else if (shape < 0.6 && second < 0.5) { roads.push({ line: [[-w2 / 2, -100], [-w2 / 2, D + 100]], width: w2, fronting: false }); tag = ` +side ${w2}` }
    ring = rot(ring, deg); const rr = roads.map((r) => ({ ...r, line: rot(r.line as P[], deg) as [P, P] }))
    out.push({ t, label: `${W.toFixed(1)}x${D.toFixed(1)} shape${shape.toFixed(2)} rot${deg} road ${w}${tag} ${use}`, ring: ring as Ring, roads: rr, o: { use, units: null, nearestStationM: st, overrun: 3 } })
  }
  return out
}
// N1 (verdict-3.md): the three sweep plots where switching off the named rules made A smaller.
const N1 = ['30.4x38.5 shape0.80 rot209 road 9.99', '52.0x21.4 shape0.88 rot285 road 12', '36.2x22.3 shape0.99 rot281 road 10']

function items(set: string): Item[] {
  const local = (id: string, ring: Ring, roads: Road[], o: Options): Item => ({
    // The main result as the worker posts it first (limits 'later'), and the limit it posts second.
    id, local: { ring, roads, o }, run: () => computeLocal(ring, roads, { ...o, limits: 'later' }), limit: () => computeLimitLocal(ring, roads, o),
    relaxed: (ids) => computeLocal(ring, roads, { ...o, active: Object.fromEntries(ids.map((i) => [i, false])) }),
  })
  if (set === 'seeds') return process.env.CMP_SEEDS!.split(',').map(Number).map((seed) => {
    const p = randomPlot(seed)
    return local(String(seed), p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 })
  })
  if (set === 'prop') {
    // The property tests' plots (src/engine/__tests__/property.test.ts, BASE 0): seeds 1..CMP_N.
    return Array.from({ length: Number(process.env.CMP_N ?? 500) }, (_, i) => {
      const p = randomPlot(i + 1)
      return local(String(i + 1), p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 })
    })
  }
  if (set === 'p900' || set === 'p901') {
    const from = set === 'p900' ? 900000 : 901000
    return Array.from({ length: 200 }, (_, i) => {
      const p = randomPlot(from + i)
      return local(String(from + i), p.ring, [p.road], { use: p.use, units: null, nearestStationM: p.station, overrun: 3, floorHeight: 3 })
    })
  }
  if (set === 'sweep') return sweepPlots().map((x) => local(`${x.t} ${x.label}`, x.ring, x.roads, x.o))
  if (set === 'n1') return sweepPlots().filter((x) => N1.some((k) => x.label.startsWith(k))).map((x) => local(`${x.t} ${x.label}`, x.ring, x.roads, x.o))
  if (set === 'golden') {
    const file = parseCases(raw)
    return file.golden.map((g) => {
      const c = g.input as unknown as { plot: Ring; roads: Road[]; use: Use; units: number | null; nearestStationM: number | null }
      return local(g.id, c.plot, c.roads, { use: c.use, units: c.units, nearestStationM: c.nearestStationM, floorHeight: file.defaults.floorHeight as number, overrun: file.defaults.overrun as number })
    })
  }
  if (set === 'presets') {
    return PRESETS.map((p) => {
      const st = useStore.getState()
      st.setMapRoadEdges([])
      st.setPlot(null)
      st.setPlot(normaliseRing(p.ring))
      st.setUse(p.use)
      st.setFrontEdge(edgeNearest(useStore.getState().plotRing!, p.frontNear))
      st.setFrontWidth(p.width)
      const input: Input = buildInput(useStore.getState())!
      return { id: p.id, run: () => compute({ ...input, limits: 'later' }), limit: () => computeLimit(input) }
    })
  }
  throw new Error(`unknown set ${set}`)
}

const summary = (r: EngineResult, ms: number, L: { r: ReturnType<typeof computeLimit>; ms: number } | null) => {
  const A = r.designs[0]
  return {
    ms: +ms.toFixed(1), limitMs: L ? +L.ms.toFixed(1) : null, error: r.error,
    A: A ? { gfa: A.gfa, floors: A.floors.length, height: A.height, tiers: new Set(A.floors.map((f) => JSON.stringify(f.ring))).size, checks: A.checks.map((k) => [k.ruleId, k.status]) } : null,
    B: r.designs[1] ? { gfa: r.designs[1].gfa, floors: r.designs[1].floors.length } : null,
    limit: L ? L.r.limit : null, binding: L ? L.r.binding : null,
    tiers: A?.tiers ?? null,
    capacity: r.capacity,
  }
}
const timed = <T,>(res: SearchResolution, f: () => T) => {
  setSearchResolution(res)
  try { const t = performance.now(); const r = f(); return { r, ms: performance.now() - t } } finally { setSearchResolution(DEFAULT_RESOLUTION) }
}
// CMP_LIMIT=0 skips the limit (only the result is timed and compared).
const withLimit = process.env.CMP_LIMIT !== '0'

it.skipIf(!process.env.CMP)('old vs new search', () => {
  const set = process.env.CMP!, out = process.env.CMP_OUT ?? `docs/review-fixes/search-fix-${set}.jsonl`
  writeFileSync(out, '')
  const list = items(set)
  // Warm-up (untimed): the first item once with each search, so neither pays the first-run cost.
  if (list.length) { timed(LEGACY_RESOLUTION, list[0].run); timed(DEFAULT_RESOLUTION, list[0].run) }
  for (const it of list) {
    // One at a time: old result, old limit, new result, new limit.
    const o = timed(LEGACY_RESOLUTION, it.run), oL = withLimit ? timed(LEGACY_RESOLUTION, it.limit) : null
    const n = timed(DEFAULT_RESOLUTION, it.run), nL = withLimit ? timed(DEFAULT_RESOLUTION, it.limit) : null
    const row: Record<string, unknown> = { id: it.id, old: summary(o.r, o.ms, oL), new: summary(n.r, n.ms, nL) }
    if (set === 'n1' && it.local && it.relaxed) {
      // The reviewer's check: switch off the named rules together and search again, old and new.
      const ids = (oL?.r.limit?.ruleIds ?? []) as RuleId[], idsN = (nL?.r.limit?.ruleIds ?? []) as RuleId[]
      row.oldRelaxed = { named: ids, gfa: timed(LEGACY_RESOLUTION, () => it.relaxed!(ids)).r.designs[0]?.gfa ?? null }
      row.newRelaxed = { named: idsN, gfa: timed(DEFAULT_RESOLUTION, () => it.relaxed!(idsN)).r.designs[0]?.gfa ?? null }
      // The extended finer search on the same plot (every regime, best survivor).
      const s = analyse(it.local.ring, it.local.roads, it.local.o)
      let fine: { gfa: number; kind: string } | null = null
      if (s.regime.small) for (const g of s.regimes) for (const c of search(s, g, FINE_EXT).survivors) if (!fine || c.m.gfa > fine.gfa) fine = { gfa: c.m.gfa, kind: c.kind }
      row.fine = fine
    }
    appendFileSync(out, JSON.stringify(row) + '\n')
  }
}, 24 * 3600 * 1000)
