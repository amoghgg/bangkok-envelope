// Review pass 2, item 7 (holds): the plots drawn on https://assignment.amoghbajpai.com
// (docs/review/live-runs-2.json, recorded by docs/review/live-probe.mjs) re-run through the
// store and engine give the same Design A and B figures the live panel showed.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildInput, useStore } from '../../store'
import { compute } from '../../../engine/engine'
import { edgeNearest } from '../../presets'
import { normaliseRing } from '../../geom'
import { areaText } from '../../../engine/display'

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
      expect(r.A!.startsWith(areaText(o.designs[0].gfa) + ' |')).toBe(true)
      if (r.B) expect(r.B.startsWith(areaText(o.designs[1].gfa) + ' |')).toBe(true)
    })
  }
})
