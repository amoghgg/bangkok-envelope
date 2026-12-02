// Minimal local tangent frame, per docs/LLD.md section 4 (toLocal).
// TEMPORARY: Agent 2 owns src/engine/project.ts; swap to it when it lands.
// Used only to place output rings (local metres) back on the map and to
// measure the drawn plot for draw-time rejection.

export type Pt = [number, number]
export type LngLat = [number, number]

function metresPerDegree(lat0: number): { mLat: number; mLng: number } {
  const f = (lat0 * Math.PI) / 180
  const mLat = 111132.92 - 559.82 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f)
  const mLng = 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f)
  return { mLat, mLng }
}

/** Area centroid of an open ring (planar in degrees; fine at plot scale). */
export function centroid(ring: LngLat[]): LngLat {
  let a = 0
  let cx = 0
  let cy = 0
  const n = ring.length
  for (let i = 0; i < n; i++) {
    const [x0, y0] = ring[i]
    const [x1, y1] = ring[(i + 1) % n]
    const c = x0 * y1 - x1 * y0
    a += c
    cx += (x0 + x1) * c
    cy += (y0 + y1) * c
  }
  if (Math.abs(a) < 1e-20) {
    const s = ring.reduce((p, q) => [p[0] + q[0], p[1] + q[1]], [0, 0])
    return [s[0] / n, s[1] / n]
  }
  return [cx / (3 * a), cy / (3 * a)]
}

export function toLocal(ring: LngLat[], origin: LngLat = centroid(ring)): { ring: Pt[]; origin: LngLat } {
  const { mLat, mLng } = metresPerDegree(origin[1])
  return {
    ring: ring.map(([lng, lat]) => [(lng - origin[0]) * mLng, (lat - origin[1]) * mLat]),
    origin,
  }
}

export function toLngLat(ring: Pt[], origin: LngLat): LngLat[] {
  const { mLat, mLng } = metresPerDegree(origin[1])
  return ring.map(([x, y]) => [origin[0] + x / mLng, origin[1] + y / mLat])
}
