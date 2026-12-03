// Random plots for the property tests (seeded).
import type { Ring, Road } from '../types'

type P = [number, number]
function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const WIDTHS = [4, 5.99, 6, 8, 9.99, 10, 12, 16, 20, 20.01, 30]

export interface Plot { ring: Ring; road: Road; w: number; frontage: number; use: 'condo' | 'office'; station: number | null; label: string }
export function randomPlot(seed: number): Plot {
  const r = rng(seed)
  const W = 10 + r() * 90, D = 10 + r() * 90
  const shape = r()
  let local: P[]
  if (shape < 0.5) local = [[0, 0], [W, 0], [W, D], [0, D]]
  else if (shape < 0.8) { // a tapered or skewed quad, front edge 0 straight
    const j = () => (r() - 0.5) * Math.min(W, D) * 0.4
    local = [[0, 0], [W, 0], [W + j(), D + j()], [j(), D + j()]]
  } else { // L-shape
    const a = W * (0.4 + r() * 0.4), b = D * (0.4 + r() * 0.4)
    local = [[0, 0], [W, 0], [W, b], [a, b], [a, D], [0, D]]
  }
  const th = r() * Math.PI * 2, c = Math.cos(th), s = Math.sin(th)
  const rot = (p: P): P => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]
  const w = WIDTHS[Math.floor(r() * WIDTHS.length)]
  const ring = local.map(rot) as Ring
  // road centreline parallel to edge 0, w/2 outside it, long enough to pass the plot
  const road: Road = { line: [rot([-300, -w / 2]), rot([400, -w / 2])] as [P, P], width: w, fronting: true }
  const use = r() < 0.7 ? 'condo' : 'office'
  const station = r() < 0.5 ? null : Math.round(r() * 1500)
  return { ring, road, w, frontage: W, use, station, label: `seed ${seed}: ${shape < 0.5 ? 'rect' : shape < 0.8 ? 'quad' : 'L'} ${W.toFixed(1)} x ${D.toFixed(1)}, road ${w} m, ${use}, rot ${(th * 180 / Math.PI).toFixed(0)}` }
}

