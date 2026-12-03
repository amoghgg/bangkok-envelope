// One-off search (pillar 3): an opening plot in ย.10 on a minor soi with no other mapped road near or through it.
import { it } from 'vitest'
import { readFileSync, writeFileSync } from 'fs'
import { zoneFor } from '../src/state/store'
import { toLocal } from '../src/state/localFrame'
import { edgesNearLines, lineThroughPlot } from '../src/state/roadsNear'
type P = [number, number]
it.skipIf(!process.env.ROADLINES)('find', () => {
  const lines = JSON.parse(readFileSync(process.env.ROADLINES!, 'utf8')) as { cls: string; pub: boolean; c: P[] }[]
  const pub = lines.filter((l) => l.pub)
  const out: string[] = []
  const M = [108150, 110637]
  for (const l of lines.filter((x) => x.cls === 'minor')) for (let k = 0; k + 1 < l.c.length; k++) {
    const a = l.c[k], b = l.c[k + 1]
    const dx = (b[0] - a[0]) * M[0], dy = (b[1] - a[1]) * M[1], L = Math.hypot(dx, dy)
    if (L < 50) continue
    const t = [dx / L, dy / L]
    for (const side of [1, -1]) {
      const n = [-t[1] * side, t[0] * side]
      const m0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const Q = (s: number, d: number): P => [m0[0] + (t[0] * s + n[0] * d) / M[0], m0[1] + (t[1] * s + n[1] * d) / M[1]]
      const ring: P[] = [Q(-20, 4), Q(20, 4), Q(20, Number(process.env.DEPTH ?? 44)), Q(-20, Number(process.env.DEPTH ?? 44))]
      if (zoneFor(ring).zone?.id !== 'ย.10') continue
      const loc = toLocal(ring)
      const near = pub.map((x) => toLocal(x.c, loc.origin).ring as P[])
      const flagged = edgesNearLines(loc.ring as P[], near)
      const through = near.some((x) => lineThroughPlot(loc.ring as P[], x))
      if (!through && flagged.length === 1 && flagged[0] === 0) out.push(JSON.stringify({ ring: ring.map((q) => q.map((v) => +v.toFixed(7))), front: Q(0, 4).map((v) => +v.toFixed(7)) }))
    }
  }
  writeFileSync(process.env.FOUND!, out.join('\n'))
}, 600000)
