// Review pass 2, item 7 (holds): the plots drawn on https://assignment.amoghbajpai.com
// (docs/review/live-runs-2.json, recorded by docs/review/live-probe.mjs) re-run through the
// store and engine give the same Design A and B figures the live panel showed.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildInput, useStore } from '../../store'
import { compute } from '../../../engine/engine'
import { edgeNearest } from '../../presets'
import { normaliseRing } from '../../geom'

// Review-requests 2 (rounding ruling, 4 Dec): the live panel's figures were recorded on 3 Dec, when areas
// were rounded down. They are compared with the engine's exact floor area under that rule
// (recorded <= exact < recorded + 1), not with today's formatter, so a display rounding change cannot
// break or mask the check.
const shownOn3Dec = (cell: string) => Number(cell.split(' |')[0].replace(/,/g, ''))
const sameUnder3DecRounding = (cell: string, gfa: number) => { const n = shownOn3Dec(cell); return Number.isFinite(n) && n <= gfa + 1e-6 && gfa < n + 1 }
const runs = JSON.parse(readFileSync('docs/review/live-runs-2.json', 'utf8')).runs as { name: string; ring?: [number, number][]; frontNear?: [number, number]; A: string | null; B: string | null; widthPrefilledAfterFrontClick?: string }[]
// The width typed in each draw (null: the pre-filled value was left, S2).
const TYPED: Record<string, number | null> = { 'odd angle 40x60 rotated 37 deg': 12, 'L-shape 50x50 minus 25x25, road 10': 10, 'new plot without typing a width (left over?)': null, 'redraw rect 40x60 at demo after Clear, road 12': 12 }

describe('live site and engine agree', () => {
  for (const r of runs.filter((x) => x.name in TYPED && x.ring && x.A)) {
    it(r.name, () => {
      const s = () => useStore.getState()
      const ring = normaliseRing(r.ring!)
      s().setPlot(null); s().setPlot(ring); s().setFrontEdge(edgeNearest(ring, r.frontNear!)); s().setFrontWidth(TYPED[r.name] ?? Number(r.widthPrefilledAfterFrontClick)); s().setUse('condo')
      const o = compute(buildInput(s())!)
      expect(sameUnder3DecRounding(r.A!, o.designs[0].gfa), `A shown ${r.A}, engine ${o.designs[0].gfa}`).toBe(true)
      if (r.B) expect(sameUnder3DecRounding(r.B, o.designs[1].gfa), `B shown ${r.B}, engine ${o.designs[1].gfa}`).toBe(true)
    })
  }
})
