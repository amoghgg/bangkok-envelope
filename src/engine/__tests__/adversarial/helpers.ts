// Shared fixtures for the adversarial review (docs/review/findings.md).
// Plots in local metres; the fronting road runs along y = 0 on the south side.
import type { Ring, Road } from '../../types'

export type P = [number, number]

/** W x D rectangle with its road edge on y = 0, counter-clockwise. */
export const rect = (W: number, D: number): Ring => [[0, 0], [W, 0], [W, D], [0, D]]

/** Fronting road of width w whose near boundary is y = 0 (centreline at -w/2). */
export const road = (w: number, x0 = -100, x1 = 200): Road => ({ line: [[x0, -w / 2], [x1, -w / 2]], width: w, fronting: true })

export const rotate = (r: P[], deg: number): P[] => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return r.map(([x, y]) => [x * c - y * s, x * s + y * c])
}
export const rotateRoad = (rd: Road, deg: number): Road => ({ ...rd, line: rotate(rd.line as P[], deg) as [P, P] })

export const condo = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }
