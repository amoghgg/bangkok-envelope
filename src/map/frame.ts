// Item 9 (Amogh, 4 Dec): during the build steps the plot fills about a third of the free map area.
// MapLibre zoom uses 512 px tiles: metres per pixel = 78271.517 * cos(lat) / 2^zoom.

/** The zoom at which a plot of `area` m², seen from above, covers a third of a free area of w × h px. */
export function stepZoom(area: number, w: number, h: number, lat: number): number {
  const mpp = Math.sqrt((3 * area) / (w * h)) // metres per pixel
  return Math.log2((78271.51696 * Math.cos((lat * Math.PI) / 180)) / mpp)
}

/** Amogh (4 Dec, 18:45): the zoom at which a plot of `area` m² with something `heightM` tall on it, seen at `pitch`
 *  degrees, fits a free area of w × h px with a margin. Up from the centre: the height plus half the footprint's depth;
 *  across: the footprint. */
export function fitZoom(o: { area: number; heightM: number; pitch: number; w: number; h: number; lat: number; margin?: number }): number {
  const D = Math.sqrt(o.area), p = (o.pitch * Math.PI) / 180, k = o.margin ?? 1.3
  const up = (o.heightM * Math.sin(p) + (D * Math.cos(p)) / 2) * k
  const mppNeeded = Math.max(up / (o.h / 2), (D * k) / o.w)
  return Math.log2((78271.51696 * Math.cos((o.lat * Math.PI) / 180)) / mppNeeded)
}
