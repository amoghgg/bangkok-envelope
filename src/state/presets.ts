// Block 7 (3 Dec): presets from bundled data. The first loads on page open.
// Pillar 3 (3 Dec): Soi 35 opens first: a 40 x 60 m plot found by a search of the demo area's mapped
// roads for one on a minor soi with no other public road near or through it, then checked in the app.
// The Soi 39 ring is the plot drawn on the live site (src/state/__tests__/fixtures/soi39-plot.json);
// the map shows Soi Phrom Sak running through it, so it is kept as the "lanes nearby" example.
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

const SOI35: LngLat[] = [[100.5698806, 13.7354888], [100.5698395, 13.7358481], [100.5703909, 13.7359084], [100.570432, 13.7355491]]
const SOI35_FRONT: LngLat = [100.5698601, 13.7356685]

export const PRESETS: Preset[] = [
  { id: 'soi35-8', title: 'Soi 35, 8 m road', blurb: 'A 40 x 60 m plot (about 2,400 m2) on Soi Sukhumvit 35, condo, with the road taken as 8 m wide.', ring: SOI35, frontNear: SOI35_FRONT, width: 8, use: 'condo' },
  { id: 'soi35-12', title: 'Soi 35, 12 m road', blurb: 'The same plot with the road taken as 12 m wide: tall buildings become possible.', ring: SOI35, frontNear: SOI35_FRONT, width: 12, use: 'condo' },
  { id: 'soi39-lanes', title: 'Soi 39, lanes nearby', blurb: 'A plot of about 2,388 m2 on Soi Sukhumvit 39 (8 m road) with mapped lanes beside and through it: see how the tool asks you to check them.', ring: SOI39, frontNear: SOI39_FRONT, width: 8, use: 'condo' },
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
