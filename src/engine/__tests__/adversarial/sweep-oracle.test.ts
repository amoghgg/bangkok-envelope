// Review pass 2 oracle sweep (opt-in, ~25 min for 1,500 plots): N=1500 BASE=70000 OUT=<file> npx vitest run sweep-oracle
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { randomPlot } from '../randomPlots'
import { computeLocal } from '../../engine'
import type { Ring, Road } from '../../types'
type P = [number, number]
const areaOf = (r: P[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
const segDist = (p: P, a: P, b: P) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1; const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2)); return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy) }
const inside = (ring: P[], p: P) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c } return c }
// distance from p to the FAR side of road r (infinite line, perpendicular), plot side assumed
const farSide = (p: P, r: Road) => { const [a, b] = r.line; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const d = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / L; return d + r.width / 2 }
it.skipIf(!process.env.OUT)('oracle', () => {
  const N = Number(process.env.N ?? 300), base = Number(process.env.BASE ?? 50000)
  const lines: string[] = []; const cnt: Record<string, number> = {}
  const bump = (k: string, msg: string) => { cnt[k] = (cnt[k] ?? 0) + 1; if (cnt[k] <= 6) lines.push(`${k}: ${msg}`) }
  let designs = 0
  for (let seed = base; seed < base + N; seed++) {
    const p = randomPlot(seed); const ring = p.ring as P[]
    const roads: Road[] = [p.road]
    // half the plots: a second road along the edge opposite edge 0 (or edge 2), centreline outside
    if (seed % 2 === 0) {
      const e = 2 % ring.length, a = ring[e], b = ring[(e + 1) % ring.length]
      const w2 = [4, 6, 8, 12][seed % 4]
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L
      const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length, cy = ring.reduce((s, q) => s + q[1], 0) / ring.length
      if ((cx - a[0]) * nx + (cy - a[1]) * ny > 0) { nx = -nx; ny = -ny }
      const tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L
      roads.push({ line: [[a[0] + nx * w2 / 2 - tx * 50, a[1] + ny * w2 / 2 - ty * 50], [b[0] + nx * w2 / 2 + tx * 50, b[1] + ny * w2 / 2 + ty * 50]], width: w2, fronting: false })
    }
    let o
    try { o = computeLocal(p.ring as Ring, roads, { use: p.use, units: null, nearestStationM: p.station, overrun: 3, avgFlatSize: p.use === 'condo' ? 60 : null }) } catch (e) { bump('THROW', `${p.label} ${String(e).slice(0, 120)}`); continue }
    if (o.error === 'clipping-failed') bump('CLIPPING-FAILED', p.label + (roads.length > 1 ? ' +2nd road' : ''))
    const plot = areaOf(ring)
    for (const d of o.designs) {
      designs++
      const tag = `${p.label}${roads.length > 1 ? ` +2nd road ${roads[1].width}` : ''} design ${d.id} ${d.gfa.toFixed(0)} m2 ${d.height} m`
      if (d.checks.some((k) => k.status === 'fail')) continue // offered with a fail is shown as failing
      const hr = d.height >= 23 - 1e-6, xl = d.gfa >= 10000
      if ((hr || xl) && (p.w < 10 - 1e-6)) bump('CLASS ON NARROW ROAD', tag)
      if (d.gfa > 8 * plot + 0.01) bump('OVER FAR', tag)
      let minEdge = Infinity, worstH = Infinity
      for (const [k, f] of d.floors.entries()) {
        const top = k === d.floors.length - 1 ? d.height : f.z1
        for (const v of f.ring as P[]) {
          if (!inside(ring, v) && Math.min(...ring.map((a, i) => segDist(v, a, ring[(i + 1) % ring.length]))) > 1e-3) bump('OUTSIDE PLOT', tag)
          minEdge = Math.min(minEdge, ...ring.map((a, i) => segDist(v, a, ring[(i + 1) % ring.length])))
          for (const r of roads) worstH = Math.min(worstH, 2 * farSide(v, r) - top)
        }
      }
      if (worstH < -1e-3) bump('HEIGHT LINE', `${tag} over by ${(-worstH).toFixed(3)} m`)
      if (d.height > 15 + 1e-6 && minEdge < 2 - 1e-3) bump('BMA-55 2m', `${tag} min edge ${minEdge.toFixed(3)}`)
      if ((hr || xl) && minEdge < 6 - 1e-3) bump('R-33-cl4 6m', `${tag} min edge ${minEdge.toFixed(3)}`)
      const ground = areaOf(d.floors[0].ring as P[])
      if (p.use === 'condo' && plot - ground < 0.3 * plot - 0.01) bump('BMA-52-1 30%', `${tag} open ${(plot - ground).toFixed(1)} < ${(0.3 * plot).toFixed(1)}`)
      if (plot - ground < 0.04 * d.gfa - 0.01) bump('OSR', tag)
      if (d.parking.provided < d.parking.required) bump('PARKING SHORT', tag)
      const nonPk = d.gfa - d.parking.area
      if (d.gfa > 2000 && d.parking.required < Math.ceil(nonPk / 120 - 1e-9)) bump('PARKING REQUIRED TOO LOW', `${tag} req ${d.parking.required} < ${Math.ceil(nonPk / 120)}`)
      if (d.flats.count !== null && d.parking.required < d.flats.count) bump('PARKING < 1 PER FLAT', `${tag} req ${d.parking.required} flats ${d.flats.count}`)
      const fs = d.floors.map((f) => areaOf(f.ring as P[]))
      if (Math.abs(fs.reduce((a, b) => a + b, 0) - d.gfa) > 1) bump('GFA != SUM OF FLOORS', `${tag} sum ${fs.reduce((a, b) => a + b, 0).toFixed(1)}`)
    }
  }
  const sum = `plots ${N} from seed ${base}, designs ${designs}\n` + Object.entries(cnt).map(([k, v]) => `  ${v} ${k}`).join('\n')
  writeFileSync(process.env.OUT!, sum + '\n\n' + lines.join('\n'))
  console.log(sum)
})
