// Item 9 (Amogh, 4 Dec): during the build steps the plot fills about a third of the free map area.
// MapLibre zoom uses 512 px tiles: metres per pixel = 78271.517 * cos(lat) / 2^zoom.

/** The zoom at which a plot of `area` m², seen from above, covers a third of a free area of w × h px. */
export function stepZoom(area: number, w: number, h: number, lat: number): number {
  const mpp = Math.sqrt((3 * area) / (w * h)) // metres per pixel
  return Math.log2((78271.51696 * Math.cos((lat * Math.PI) / 180)) / mpp)
}
