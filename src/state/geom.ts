// Draw-time ring normalisation and rejection (docs/EDGE-CASES.md section 3).
import { toLocal, type LngLat, type Pt } from './localFrame'

/** Shoelace signed area; positive = counter-clockwise. Units of the input. */
export function signedArea(ring: Pt[]): number {
  let a = 0
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i]
    const [x1, y1] = ring[(i + 1) % ring.length]
    a += x0 * y1 - x1 * y0
  }
  return a / 2
}

/**
 * Open (no repeated closing point), no consecutive duplicates, no collinear
 * vertices, counter-clockwise. Input is lng/lat, closed or open.
 */
export function normaliseRing(input: LngLat[]): LngLat[] {
  let r: LngLat[] = []
  for (const p of input) {
    const q = r[r.length - 1]
    if (!q || q[0] !== p[0] || q[1] !== p[1]) r.push([p[0], p[1]])
  }
  while (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop()
  if (r.length < 3) return r

  // Collinear removal in local metres: drop a vertex whose triangle with its
  // neighbours has area under 1 cm2.
  let changed = true
  while (changed && r.length > 3) {
    changed = false
    const { ring: m } = toLocal(r)
    for (let i = 0; i < m.length; i++) {
      const a = m[(i - 1 + m.length) % m.length]
      const b = m[i]
      const c = m[(i + 1) % m.length]
      const tri = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2
      if (tri < 1e-4) {
        r = r.filter((_, j) => j !== i)
        changed = true
        break
      }
    }
  }
  if (signedArea(r) < 0) r.reverse()
  return r
}

function orient(a: Pt, b: Pt, c: Pt): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
}

function onSeg(a: Pt, b: Pt, p: Pt): boolean {
  return (
    Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) &&
    Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1])
  )
}

function segmentsIntersect(p1: Pt, p2: Pt, p3: Pt, p4: Pt): boolean {
  const d1 = orient(p3, p4, p1)
  const d2 = orient(p3, p4, p2)
  const d3 = orient(p1, p2, p3)
  const d4 = orient(p1, p2, p4)
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true
  if (d1 === 0 && onSeg(p3, p4, p1)) return true
  if (d2 === 0 && onSeg(p3, p4, p2)) return true
  if (d3 === 0 && onSeg(p1, p2, p3)) return true
  if (d4 === 0 && onSeg(p1, p2, p4)) return true
  return false
}

/** True if any two non-adjacent edges of the open ring touch or cross. */
export function selfIntersects(ring: Pt[]): boolean {
  const n = ring.length
  for (let i = 0; i < n; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % n]
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1 || (i === 0 && j === n - 1)) continue // adjacent edges share a vertex
      if (segmentsIntersect(a, b, ring[j], ring[(j + 1) % n])) return true
    }
  }
  return false
}

export type PlotValidation =
  | { ok: true }
  | { ok: false; code: 'plot-self-intersecting' | 'plot-too-small' | 'plot-too-large' | 'plot-edge-too-short' | 'plot-too-few-points'; message: string }

/** Draw-time rejection. Ring is normalised lng/lat. */
export function validatePlotRing(ring: LngLat[]): PlotValidation {
  if (ring.length < 3) {
    return { ok: false, code: 'plot-too-few-points', message: 'A plot needs at least three corners. Draw it again.' }
  }
  const { ring: m } = toLocal(ring)
  if (selfIntersects(m)) {
    return {
      ok: false,
      code: 'plot-self-intersecting',
      message: 'The sides of this plot cross each other. Draw it again so no two sides cross.',
    }
  }
  for (let i = 0; i < m.length; i++) {
    const a = m[i]
    const b = m[(i + 1) % m.length]
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.1) {
      return { ok: false, code: 'plot-edge-too-short', message: 'One side of this plot is shorter than 10 cm. Remove that corner.' }
    }
  }
  const area = Math.abs(signedArea(m))
  if (area < 100) {
    return { ok: false, code: 'plot-too-small', message: `This plot is ${area.toFixed(0)} m2; the tool needs at least 100 m2. Redraw it larger.` }
  }
  let span = 0
  for (const p of m) for (const q of m) span = Math.max(span, Math.hypot(p[0] - q[0], p[1] - q[1]))
  if (span > 500) {
    return { ok: false, code: 'plot-too-large', message: `This plot spans ${span.toFixed(0)} m; the tool supports up to 500 m. Redraw it smaller, or split it into separate plots.` }
  }
  return { ok: true }
}
