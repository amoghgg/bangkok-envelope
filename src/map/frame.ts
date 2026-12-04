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

/** Amogh (4 Dec, 19:34): frame the BUILDING, tilted, with about a third of its height as margin above; the green
 *  shape may run off the top. Returns the zoom and the top/bottom padding that put the plot's centre low enough in the
 *  free area (between `top` and `bottom` px of a `W` × `H` map, `right` px taken by the panel) for the building's top,
 *  plus the margin, to sit inside it. */
export function buildingFrame(o: { area: number; heightM: number; pitch: number; W: number; H: number; top: number; bottom: number; left: number; right: number; lat: number }): { zoom: number; padTop: number; padBottom: number } {
  const p = (o.pitch * Math.PI) / 180, D = Math.sqrt(o.area)
  const fw = Math.max(100, o.W - o.left - o.right), fh = Math.max(100, o.H - o.top - o.bottom)
  const up = ((4 / 3) * o.heightM * Math.sin(p) + (D * Math.cos(p)) / 2) // above the plot's centre, in metres on screen
  const down = (D * Math.cos(p)) / 2
  const s = Math.max((up + down) / (fh * 0.92), (D * 1.2) / fw) // metres per pixel
  const yc = o.top + fh * 0.04 + up / s // where the plot's centre goes, px from the top of the map
  const padTop = yc > o.H / 2 ? Math.round(2 * yc - o.H) : 0
  const padBottom = yc < o.H / 2 ? Math.round(o.H - 2 * yc) : 0
  const zoom = Math.min(19.6, Math.log2((78271.51696 * Math.cos((o.lat * Math.PI) / 180)) / s))
  return { zoom, padTop, padBottom }
}
