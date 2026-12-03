// Which neighbouring buildings hide the plot from the camera (display only, pure).
//
// All coordinates are local metres (x east, y north) on the ground. The camera is a point
// `eyeHeight` metres above `eye`. A sightline runs from the eye to a point on the plot's ground;
// the targets are the plot boundary sampled every `spacing` metres plus its centre, so together
// they sweep the strip from the camera's ground position to the plot. A building hides the plot
// when one sightline passes through its prism: the line crosses the footprint, and over that
// stretch its height overlaps the building's [base, height].
//
// Sightline height at fraction s of the way from eye to target (target on the ground):
// z(s) = eyeHeight * (1 - s). Over a crossing [a, b] it runs from z(b) up to z(a).

import { toLngLat } from '../state/localFrame'

export type Pt = [number, number]

export interface MapCamera {
  center: [number, number]
  zoom: number
  /** Degrees from straight down. */
  pitch: number
  /** Degrees clockwise from north: the direction the camera faces. */
  bearing: number
  /** Vertical field of view, degrees (map.getVerticalFieldOfView()). */
  fovDeg: number
  /** Viewport height, CSS pixels. */
  heightPx: number
}

/**
 * Where the camera is: its ground position (lng/lat) and its height above the ground (m).
 * MapLibre puts the camera 0.5 / tan(fov / 2) viewport heights from the centre, along the view
 * direction, at 512 px tiles. No terrain: the centre is on the ground.
 */
export function eyeFromCamera(c: MapCamera): { lngLat: [number, number]; altitude: number } {
  const rad = Math.PI / 180
  const mpp = (40075016.686 * Math.cos(c.center[1] * rad)) / (512 * 2 ** c.zoom)
  const dist = (0.5 / Math.tan((c.fovDeg * rad) / 2)) * c.heightPx * mpp
  const back = dist * Math.sin(c.pitch * rad)
  const b = c.bearing * rad
  const lngLat = toLngLat([[-back * Math.sin(b), -back * Math.cos(b)]], c.center)[0] as [number, number]
  return { lngLat, altitude: dist * Math.cos(c.pitch * rad) }
}

export interface Blocker<Id = number> {
  id: Id
  /** Footprint, open or closed ring, local metres. */
  ring: Pt[]
  height: number
  base?: number
}

export interface OccluderInput<Id = number> {
  eye: Pt
  eyeHeight: number
  /** Plot ring, open or closed, local metres. */
  plot: Pt[]
  buildings: Blocker<Id>[]
  /** Spacing of the sightline targets along the plot boundary, metres. */
  spacing?: number
}

function open(r: Pt[]): Pt[] {
  const n = r.length
  return n > 1 && r[0][0] === r[n - 1][0] && r[0][1] === r[n - 1][1] ? r.slice(0, -1) : r
}

function inside(p: Pt, r: Pt[]): boolean {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** Fractions along segment p->q where it crosses the ring's edges. */
function crossings(p: Pt, q: Pt, r: Pt[]): number[] {
  const out: number[] = []
  const dx = q[0] - p[0], dy = q[1] - p[1]
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length]
    const ex = b[0] - a[0], ey = b[1] - a[1]
    const den = dx * ey - dy * ex
    if (Math.abs(den) < 1e-12) continue
    const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den
    const u = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / den
    if (t > 0 && t < 1 && u >= 0 && u <= 1) out.push(t)
  }
  return out
}

/** Sightline targets: the plot boundary every `spacing` m, plus its vertex mean. */
export function plotTargets(plot: Pt[], spacing = 2): Pt[] {
  const r = open(plot)
  const out: Pt[] = []
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length]
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / spacing))
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  }
  out.push([r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length])
  return out
}

/** Ids of the buildings that hide part of the plot from the camera, in input order. */
export function occluders<Id>({ eye, eyeHeight, plot, buildings, spacing = 2 }: OccluderInput<Id>): Id[] {
  const pr = open(plot)
  if (pr.length < 3 || !(eyeHeight > 0)) return []
  const targets = plotTargets(pr, spacing)
  // The strip from the camera to the plot, as a bounding box for a quick reject.
  const xs = [eye[0], ...pr.map((p) => p[0])], ys = [eye[1], ...pr.map((p) => p[1])]
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  const hit: Id[] = []
  for (const b of buildings) {
    const r = open(b.ring)
    if (r.length < 3) continue
    const bx = r.map((p) => p[0]), by = r.map((p) => p[1])
    if (Math.max(...bx) < minX || Math.min(...bx) > maxX || Math.max(...by) < minY || Math.min(...by) > maxY) continue
    const base = b.base ?? 0
    let blocks = false
    for (const t of targets) {
      const ts = [0, ...crossings(eye, t, r), 1].sort((u, v) => u - v)
      for (let k = 0; k + 1 < ts.length && !blocks; k++) {
        const a = ts[k], c = ts[k + 1]
        if (c - a < 1e-9) continue
        const m = (a + c) / 2
        if (!inside([eye[0] + (t[0] - eye[0]) * m, eye[1] + (t[1] - eye[1]) * m], r)) continue
        const zLow = eyeHeight * (1 - c), zHigh = eyeHeight * (1 - a)
        if (b.height > zLow + 1e-6 && base < zHigh) blocks = true
      }
      if (blocks) break
    }
    if (blocks) hit.push(b.id)
  }
  return hit
}
