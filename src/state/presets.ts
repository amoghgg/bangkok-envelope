// Block 7 (3 Dec): three presets from bundled data. The first loads on page open.
// The Soi 39 ring is the plot drawn on the live site (src/state/__tests__/fixtures/soi39-plot.json).
// Hand-check figures for each are in docs/PRESETS.md.
import type { Use } from './engineClient'

type LngLat = [number, number]
export interface Preset {
  id: string
  title: string
  /** One line shown under the buttons. */
  blurb: string
  ring: LngLat[]
  /** A point on the road side; the plot edge nearest it becomes the frontage. */
  frontNear: LngLat
  width: number
  use: Use
}

const SOI39: LngLat[] = [[100.572335952, 13.737098576], [100.572342966, 13.737460054], [100.571788281, 13.737470339], [100.571790321, 13.737289497], [100.571781267, 13.737108861]]
const SOI39_FRONT: LngLat = [100.5717855, 13.7372895]

export const PRESETS: Preset[] = [
  { id: 'soi39-8', title: 'Soi 39, 8 m road', blurb: 'A plot of about 2,388 m2 on Soi Sukhumvit 39, condo, with the road taken as 8 m wide.', ring: SOI39, frontNear: SOI39_FRONT, width: 8, use: 'condo' },
  { id: 'soi39-12', title: 'Soi 39, 12 m road', blurb: 'The same plot with the road taken as 12 m wide: tall buildings become possible.', ring: SOI39, frontNear: SOI39_FRONT, width: 12, use: 'condo' },
  {
    id: 'narrow-lot',
    title: 'Blocked: 6 m lot',
    blurb: 'A 6 m wide, 30 m deep lot on the same soi (8 m road): the side distances leave nothing to build on.',
    ring: [[100.571781, 13.7370368], [100.572058, 13.7370368], [100.572058, 13.737091], [100.571781, 13.737091]],
    frontNear: [100.571781, 13.7370639],
    width: 8,
    use: 'condo',
  },
]

/** Index of the ring edge whose midpoint is nearest `p` (degrees scaled to metres). */
export function edgeNearest(ring: LngLat[], p: LngLat): number {
  const k = Math.cos((p[1] * Math.PI) / 180)
  let best = 0, bestD = Infinity
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const d = Math.hypot(((a[0] + b[0]) / 2 - p[0]) * k, (a[1] + b[1]) / 2 - p[1])
    if (d < bestD) { bestD = d; best = i }
  })
  return best
}
