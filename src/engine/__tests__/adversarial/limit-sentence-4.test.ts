// Adversarial review, fourth pass (docs/review/limit-sentence-4.md), found on b35877e by the random-plot run.
// L1: the limit key 'road-setback' (R-55-cl41) starts with 'road-', and display.ts:156 treats every such key
// as a road widening, so the sentence reads "a NaN m road would allow 5% more" (11 of 300 random plots).
// L2: when nothing grows Design A by more than 1%, the "together" fallback (engine.ts:1110) names the first
// two effects even when their gain is 0, including the office rule on a condo plot.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../../engine'
import { siteSentence } from '../../display'
import { rect, road, condo } from './helpers'
import type { Ring, Road } from '../../types'
type P = [number, number]

const plots: [number, number, number][] = [[16, 67, 6], [20, 80, 6], [25, 80, 6], [54, 24, 6], [17, 60, 6], [30, 70, 6]]

describe('limit sentence (fourth pass, b35877e)', () => {
  it('L1: a sentence naming the road setback never reads it as a road of NaN m', () => {
    const named: string[] = [], bad: string[] = []
    for (const [W, D, w] of plots) {
      const o = computeLocal(rect(W, D), [road(w)], condo)
      if (!o.limit?.keys.includes('road-setback')) continue
      named.push(`${W}x${D}`)
      const s = siteSentence(o as never, w) ?? ""
      if (/NaN/.test(s)) bad.push(`${W}x${D} ${w} m: ${s}`)
    }
    expect(named.length, 'no plot names the road setback: the check would be vacuous').toBeGreaterThan(0)
    expect(bad).toEqual([])
  }, 900000)
  it('L2: on a condo plot the sentence never names the office rule (random plots 26, 45, 206 of seed 60606)', () => {
    // Same generator as sweep-limits-4.test.ts; only the three plots are computed.
    let seed = 60606; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const rot = (r: P[], deg: number): P[] => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return r.map(([x, y]) => [x * c - y * s, x * s + y * c]) }
    const bad: string[] = [], seen: string[] = []
    for (let t = 0; t <= 206; t++) {
      const W = 15 + rnd() * 75, D = 20 + rnd() * 75, w = [6, 8, 9.99, 10, 12, 15, 18, 25][Math.floor(rnd() * 8)]
      const shape = rnd(); const deg = Math.floor(rnd() * 360)
      const ring0: P[] = shape < 0.6 ? [[0, 0], [W, 0], [W, D], [0, D]] : shape < 0.8 ? [[0, 0], [W, 0], [W, D * 0.5], [W * 0.5, D * 0.5], [W * 0.5, D], [0, D]] : [[0, 0], [W, 0], [W * 0.85, D], [W * 0.1, D]]
      const use = rnd() < 0.75 ? 'condo' : 'office'
      if (use === 'office') rnd()
      const second = rnd(); const w2 = [4, 6, 8, 10, 12][Math.floor(rnd() * 5)]
      if (![26, 45, 206].includes(t)) continue
      const others: Road[] = []
      if (shape < 0.6 && second < 0.2) others.push({ line: [[-100, D + w2 / 2], [100 + W, D + w2 / 2]], width: w2, fronting: false })
      else if (shape < 0.6 && second < 0.4) others.push({ line: [[-w2 / 2, -100], [-w2 / 2, D + 100]], width: w2, fronting: false })
      const roads = [{ line: [[-100, -w / 2], [100 + W, -w / 2]] as [P, P], width: w, fronting: true }, ...others].map((r) => ({ ...r, line: rot(r.line as P[], deg) as [P, P] }))
      const o = computeLocal(rot(ring0, deg) as Ring, roads, { use, units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)
      seen.push(`${t} ${use}`)
      if (use === 'condo' && o.limit?.keys.includes('use')) bad.push(`plot ${t}: ${siteSentence(o as never, w)}`)
    }
    expect(seen).toEqual(['26 condo', '45 condo', '206 condo'])
    expect(bad).toEqual([])
  }, 900000)
})
