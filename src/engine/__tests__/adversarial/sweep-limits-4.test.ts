// Review pass 4 (verdict-4.md): the V3/V4 limit definition checked from outside the engine (opt-in):
//   SEED=60606 N=300 M=50 OUT=<file> npx vitest run sweep-limits-4
// Ruled definition (5e7e8a7): a rule limits the plot if relaxing it alone lets Design A grow by more than
// 1%; every such rule is named; if none does, the pair with the largest joint effect ("together").
// This sweep does its own relaxations and never reads the engine's `effects` gains:
//   - the fronting road widened by moving its centreline out (my geometry), to the next legal width;
//   - another road removed from the input;
//   - a rule switched off with `active`, one rules.json rule at a time (not the engine's groups);
//   - the height line also relaxed through its own parameter (ratio 50), not only `active`;
//   - a design assumption relaxed by deleting its parameter, not through `assumptionsOff`.
// Every engine effect on the first M plots: my relaxation of the same key vs the engine's recorded gain;
// a difference over 1 percentage point is listed as DISAGREE.
// Sentences naming three or more keys are kept in full (rows marked 3+).
// All N plots: the named rules relaxed together must let A grow by more than 1% (the sentence's claim).
// First M plots: each named key relaxed alone grows A by more than 1%; each rules.json rule left out,
// relaxed alone, grows A by 1% or less (and so do the unnamed road, other-road and assumption relaxations).
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { computeLocal } from '../../engine'
import { siteSentence } from '../../display'
import { paramsOf } from '../../formulas'
import { parameterDefaults } from '../../../rules/schema'
import raw from '../../../rules/rules.json'
import type { Ring, Road, RuleId, Use } from '../../types'
type P = [number, number]
let seed = Number(process.env.SEED ?? 60606); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const rot = (r: P[], deg: number): P[] => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return r.map(([x, y]) => [x * c - y * s, x * s + y * c]) }
const ALL = ((raw as unknown as { rules: { id: string }[] }).rules ?? (raw as unknown as { id: string }[])).map((r) => r.id as RuleId)
const T = 0.01

it.skipIf(!process.env.OUT)('limit definition checked from outside', () => {
  const N = Number(process.env.N ?? 300), M = Number(process.env.M ?? 50)
  const rows: string[] = []; const bad: string[] = []
  let disagree = 0, three = 0, checked = 0, togetherN = 0, sentenceWrong = 0, namedNoGrow = 0, leftOutGrows = 0, perRulePlots = 0, errors = 0
  for (let t = 0; t < N; t++) {
    const W = 15 + rnd() * 75, D = 20 + rnd() * 75, w = [6, 8, 9.99, 10, 12, 15, 18, 25][Math.floor(rnd() * 8)]
    const shape = rnd(); const deg = Math.floor(rnd() * 360)
    const ring0: P[] = shape < 0.6 ? [[0, 0], [W, 0], [W, D], [0, D]] : shape < 0.8 ? [[0, 0], [W, 0], [W, D * 0.5], [W * 0.5, D * 0.5], [W * 0.5, D], [0, D]] : [[0, 0], [W, 0], [W * 0.85, D], [W * 0.1, D]]
    const use: Use = rnd() < 0.75 ? 'condo' : 'office'
    const st = use === 'office' ? (rnd() < 0.5 ? 2000 : 300) : null
    const second = rnd(); const w2 = [4, 6, 8, 10, 12][Math.floor(rnd() * 5)]
    const others: Road[] = []
    if (shape < 0.6 && second < 0.2) others.push({ line: [[-100, D + w2 / 2], [100 + W, D + w2 / 2]], width: w2, fronting: false })
    else if (shape < 0.6 && second < 0.4) others.push({ line: [[-w2 / 2, -100], [-w2 / 2, D + 100]], width: w2, fronting: false })
    const frontAt = (width: number): Road => ({ line: [[-100, -width / 2], [100 + W, -width / 2]], width, fronting: true })
    const R = (rs: Road[]) => rs.map((r) => ({ ...r, line: rot(r.line as P[], deg) as [P, P] }))
    const ring = rot(ring0, deg) as Ring
    const roads = R([frontAt(w), ...others])
    const o = { use, units: null, nearestStationM: st, overrun: 3, floorHeight: 3 }
    const base = computeLocal(ring, roads, o as never)
    if (base.error || !base.designs.length || !base.limit) { errors++; continue }
    const A = base.designs[0].gfa
    const lim = base.limit
    const gfa = (rs: Road[], extra: Record<string, unknown> = {}, mut?: () => () => void) => {
      const undo = mut?.(); try { return computeLocal(ring, rs, { ...o, ...extra } as never).designs[0]?.gfa ?? 0 } finally { undo?.() }
    }
    const offIds = (ids: string[]) => ({ active: Object.fromEntries(ids.map((i) => [i, false])) })
    const height50 = () => { const p = paramsOf('R-55-cl44'); const r0 = p.ratio; p.ratio = 50; return () => { p.ratio = r0 } }
    const noAssume = (k: string) => () => { const v = parameterDefaults[k]; delete parameterDefaults[k]; return () => { parameterDefaults[k] = v } }
    // My relaxation of one engine key, from its name and rule ids only.
    const relax = (key: string, ruleIds: string[]): number => {
      if (/^road-\d/.test(key)) return gfa(R([frontAt(Number(key.slice(5))), ...others]))
      if (key.startsWith('other-road-')) { const i = Number(key.slice(11)); return gfa(roads.filter((_, j) => j !== i)) }
      if (key.startsWith('assume-')) return gfa(roads, {}, noAssume(key.slice(7)))
      if (key === 'height') return gfa(roads, offIds(ruleIds), height50)
      return gfa(roads, offIds(ruleIds))
    }
    const eff = (k: string) => lim.effects.find((e) => e.key === k)!
    const namedIds = new Set(lim.keys.flatMap((k) => eff(k)?.ruleIds ?? []))
    // (a) all named relaxed together
    const together = (() => {
      const ids = lim.keys.flatMap((k) => (/^road-\d/.test(k) || k.startsWith('other-road-') || k.startsWith('assume-') ? [] : eff(k).ruleIds))
      const road = lim.keys.find((k) => /^road-\d/.test(k))
      const drop = lim.keys.filter((k) => k.startsWith('other-road-')).map((k) => Number(k.slice(11)))
      const keep = others.filter((_, j) => !drop.includes(j + 1))
      const rs = R([road ? frontAt(Number(road.slice(5))) : frontAt(w), ...keep])
      const as = lim.keys.filter((k) => k.startsWith('assume-')).map((k) => k.slice(7))
      return gfa(rs, offIds(ids), () => { const u1 = lim.keys.includes('height') ? height50() : () => {}; const us = as.map((k) => noAssume(k)()); return () => { u1(); us.forEach((u) => u()) } })
    })()
    checked++; if (lim.together) togetherN++
    const gT = together / A - 1
    const tag = `plot ${t} ${W.toFixed(1)}x${D.toFixed(1)} shape${shape.toFixed(2)} rot${deg} road ${w}${others.length ? ` +${others[0].line[0][0] === -100 ? 'rear' : 'side'} ${w2}` : ''} ${use}${st !== null ? ' stn' + st : ''} | A ${A.toFixed(0)} | named ${lim.keys.join('+')}${lim.together ? ' (together)' : ''}`
    if (gT <= T) { sentenceWrong++; bad.push(`NAMED-TOGETHER-NO-GROWTH ${tag} | all named relaxed: ${together.toFixed(0)} (${(100 * gT).toFixed(1)}%) | "${siteSentence(base as never, w)}"`) }
    let line = `${tag} | together ${(100 * gT).toFixed(1)}%`
    // (b) per rule, first M plots
    if (t < M || perRulePlots < M) {
      perRulePlots++
      const parts: string[] = []
      if (!lim.together) for (const k of lim.keys) {
        const g = relax(k, eff(k).ruleIds) / A - 1
        parts.push(`${k} ${(100 * g).toFixed(1)}%`)
        if (g <= T) { namedNoGrow++; bad.push(`NAMED-NO-GROWTH ${tag} | ${k} relaxed alone by me: ${(100 * g).toFixed(1)}% (engine said ${(100 * eff(k).gain).toFixed(1)}%)`) }
      }
      const roadNamed = lim.keys.some((k) => /^road-\d/.test(k))
      for (const id of ALL) {
        if (namedIds.has(id) || (id === 'R-33-road' && roadNamed)) continue
        const g = gfa(roads, offIds([id]), id === 'R-55-cl44' ? height50 : undefined) / A - 1
        if (g > T) { leftOutGrows++; bad.push(`LEFT-OUT-GROWS ${tag} | ${id} relaxed alone by me: +${(100 * g).toFixed(1)}%`) }
      }
      // Unnamed road, other roads and assumptions.
      const fw = w, thr = [10, 18, ...(use === 'office' ? [12] : [])].filter((x) => x > fw + 1e-9).sort((a, b) => a - b)
      if (!roadNamed && thr.length) { const g = relax(`road-${thr[0]}`, []) / A - 1; if (g > T) { leftOutGrows++; bad.push(`LEFT-OUT-GROWS ${tag} | road widened to ${thr[0]} m by me: +${(100 * g).toFixed(1)}%`) } }
      others.forEach((_, j) => { const k = `other-road-${j + 1}`; if (!lim.keys.includes(k)) { const g = relax(k, []) / A - 1; if (g > T) { leftOutGrows++; bad.push(`LEFT-OUT-GROWS ${tag} | other road removed by me: +${(100 * g).toFixed(1)}%`) } } })
      for (const k of ['minFloorPlate', 'maxSlenderness']) if (!lim.keys.includes(`assume-${k}`)) { const g = relax(`assume-${k}`, []) / A - 1; if (g > T) { leftOutGrows++; bad.push(`LEFT-OUT-GROWS ${tag} | assumption ${k} deleted by me: +${(100 * g).toFixed(1)}%`) } }
      for (const e of lim.effects) {
        const mine = relax(e.key, e.ruleIds) / A - 1
        if (Math.abs(mine - e.gain) > 0.01) { disagree++; bad.push(`DISAGREE ${tag} | ${e.key}: engine ${(100 * e.gain).toFixed(1)}%, mine ${(100 * mine).toFixed(1)}%`) }
      }
      line += ` | alone: ${parts.join(', ')}`
    }
    if (lim.keys.length >= 3) { three++; line = `3+ ${line} | "${siteSentence(base as never, w)}"` }
    rows.push(line)
  }
  const sum = `plots ${N}, error/no design ${errors}, checked ${checked} (together ${togetherN}); named-together no growth ${sentenceWrong}; per-rule plots ${perRulePlots}: named alone no growth ${namedNoGrow}, left-out rule grows ${leftOutGrows}, my relaxation vs engine gain >1 point ${disagree}; sentences naming 3+ ${three}`
  writeFileSync(process.env.OUT!, sum + '\n\n' + bad.join('\n') + '\n\n' + rows.join('\n'))
  console.log(sum)
}, 14_400_000)
