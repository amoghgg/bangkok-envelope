// Design step 2 (4 Dec): the drawing's rules, as plain functions. Distances on screen are pixels; lengths and
// areas on the ground are metres (equirectangular about the plot, as src/state/localFrame does).
export type LngLat = [number, number]
export type Px = { x: number; y: number }

/** Closing: a click within this many screen pixels of the first point closes the plot. */
export const CLOSE_PX = 10
/** Grabbing a corner: within 10 px on a mouse, 22 px on touch. */
export const GRAB_PX = { mouse: 10, touch: 22 } as const
/** A press that moves less than this is a click; more is a drag. */
export const CLICK_PX = 4

export const pxDist = (a: Px, b: Px) => Math.hypot(a.x - b.x, a.y - b.y)

/** True when a click at `at` closes the drawing: three points or more, and within CLOSE_PX of the first. */
export function closesAt(points: number, first: Px | null, at: Px): boolean {
  return points >= 3 && !!first && pxDist(first, at) <= CLOSE_PX
}

const M_PER_DEG = 111_320
function toM(p: LngLat, lat0: number): [number, number] {
  return [p[0] * M_PER_DEG * Math.cos((lat0 * Math.PI) / 180), p[1] * M_PER_DEG]
}

/** Ground length of a side, in metres. */
export function sideLength(a: LngLat, b: LngLat): number {
  const lat0 = (a[1] + b[1]) / 2
  const [ax, ay] = toM(a, lat0), [bx, by] = toM(b, lat0)
  return Math.hypot(ax - bx, ay - by)
}

/** Ground area of a ring (open or closed), in square metres. */
export function ringArea(ring: LngLat[]): number {
  if (ring.length < 3) return 0
  const lat0 = ring.reduce((s, p) => s + p[1], 0) / ring.length
  const m = ring.map((p) => toM(p, lat0))
  let s = 0
  for (let i = 0; i < m.length; i++) { const [x1, y1] = m[i], [x2, y2] = m[(i + 1) % m.length]; s += x1 * y2 - x2 * y1 }
  return Math.abs(s) / 2
}

function orient(a: LngLat, b: LngLat, c: LngLat) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) }
/** Proper or touching intersection of segments ab and cd. */
export function segmentsCross(a: LngLat, b: LngLat, c: LngLat, d: LngLat): boolean {
  const d1 = orient(c, d, a), d2 = orient(c, d, b), d3 = orient(a, b, c), d4 = orient(a, b, d)
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true
  const on = (p: LngLat, q: LngLat, r: LngLat) => Math.min(p[0], q[0]) <= r[0] && r[0] <= Math.max(p[0], q[0]) && Math.min(p[1], q[1]) <= r[1] && r[1] <= Math.max(p[1], q[1])
  return (d1 === 0 && on(c, d, a)) || (d2 === 0 && on(c, d, b)) || (d3 === 0 && on(a, b, c)) || (d4 === 0 && on(a, b, d))
}

/** Would adding `p` to the open chain make two sides cross? (Adjacent sides share a point and do not count.) */
export function addCrosses(points: LngLat[], p: LngLat): boolean {
  if (points.length < 2) return false
  const a = points[points.length - 1]
  for (let i = 0; i < points.length - 2; i++) if (segmentsCross(points[i], points[i + 1], a, p)) return true
  return false
}

/** Would closing the chain (last point back to the first) make two sides cross? */
export function closeCrosses(points: LngLat[]): boolean {
  if (points.length < 3) return true
  const a = points[points.length - 1], b = points[0]
  for (let i = 1; i < points.length - 2; i++) if (segmentsCross(points[i], points[i + 1], a, b)) return true
  return false
}

export const CROSS_MESSAGE = 'That point would make two sides of the plot cross, so it was not added. Click somewhere else.'
export const CLOSE_CROSS_MESSAGE = 'Closing here would make two sides of the plot cross. Add or remove a point first.'

/** The one hint line while drawing; keys named only when they can act. */
export function drawingHint(points: number): string {
  if (points === 0) return 'Click the first corner of your plot. Esc cancels.'
  if (points < 3) return 'Click the next corner. Backspace removes the last point; Esc cancels.'
  return 'Click the next corner, or close the plot: click the first point, press Enter or double-click. Backspace removes the last point; Esc cancels.'
}

/** The caption while drawing: the side being drawn and, from three points on, the plot's area. */
export function drawingCaption(points: LngLat[], cursor: LngLat | null): string | null {
  if (!points.length || !cursor) return null
  const side = `Side ${sideLength(points[points.length - 1], cursor).toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`
  if (points.length < 2) return side
  const area = Math.round(ringArea([...points, cursor])).toLocaleString('en-GB')
  return `${side} · plot ${area} m²`
}
