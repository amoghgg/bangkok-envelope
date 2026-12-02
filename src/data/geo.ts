// Small lng/lat geometry helpers for the bundled-data lookups. Pure, no deps.
// Distances use a local equirectangular projection: fine at the few-km scale
// of the demo area (error well under 0.1%).

export type LngLat = [number, number];

const M_PER_DEG_LAT = 110_574;
const M_PER_DEG_LNG_EQ = 111_320;

/** Project to metres around a reference latitude. */
export function projector(refLat: number): (p: LngLat) => [number, number] {
  const kx = M_PER_DEG_LNG_EQ * Math.cos((refLat * Math.PI) / 180);
  return (p) => [p[0] * kx, p[1] * M_PER_DEG_LAT];
}

/** Drop a repeated closing vertex. */
export function openRing(ring: LngLat[]): LngLat[] {
  const n = ring.length;
  if (n > 1 && ring[0][0] === ring[n - 1][0] && ring[0][1] === ring[n - 1][1]) return ring.slice(0, -1);
  return ring;
}

/** Ray casting; works on open or closed rings. Boundary points may go either way. */
export function pointInRing(p: LngLat, ring: LngLat[]): boolean {
  const r = openRing(ring);
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i];
    const [xj, yj] = r[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Point in a GeoJSON polygon (outer ring minus holes). */
export function pointInPolygon(p: LngLat, rings: LngLat[][]): boolean {
  if (!rings.length || !pointInRing(p, rings[0])) return false;
  for (let k = 1; k < rings.length; k++) if (pointInRing(p, rings[k])) return false;
  return true;
}

/** Planar area of a lng/lat ring in m2 (absolute). */
export function ringAreaM2(ring: LngLat[]): number {
  const r = openRing(ring);
  if (r.length < 3) return 0;
  const proj = projector(r[0][1]);
  const m = r.map(proj);
  let a = 0;
  for (let i = 0; i < m.length; i++) {
    const [x0, y0] = m[i];
    const [x1, y1] = m[(i + 1) % m.length];
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a / 2);
}

type XY = [number, number];

function segPointDist(a: XY, b: XY, p: XY): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
}

function cross(o: XY, a: XY, b: XY): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

function segsIntersect(a: XY, b: XY, c: XY, d: XY): boolean {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function segSegDist(a: XY, b: XY, c: XY, d: XY): number {
  if (segsIntersect(a, b, c, d)) return 0;
  return Math.min(segPointDist(c, d, a), segPointDist(c, d, b), segPointDist(a, b, c), segPointDist(a, b, d));
}

/** Segments of a path; closed=true adds the closing edge. */
function segments(pts: XY[], closed: boolean): [XY, XY][] {
  if (pts.length === 1) return [[pts[0], pts[0]]];
  const out: [XY, XY][] = [];
  for (let i = 0; i + 1 < pts.length; i++) out.push([pts[i], pts[i + 1]]);
  if (closed && pts.length > 2) out.push([pts[pts.length - 1], pts[0]]);
  return out;
}

/**
 * Minimum distance in metres between a plot ring (polygon, lng/lat) and a
 * target: a point, a line (open path) or a polygon outer ring.
 * 0 when they touch, overlap, or one contains the other.
 */
export function distanceRingTo(
  plot: LngLat[],
  target: { kind: 'point'; p: LngLat } | { kind: 'line'; path: LngLat[] } | { kind: 'polygon'; ring: LngLat[] },
): number {
  const ring = openRing(plot);
  const proj = projector(ring[0][1]);
  const P = ring.map(proj);
  const plotSegs = segments(P, true);
  let tPts: LngLat[];
  let closed: boolean;
  if (target.kind === 'point') {
    if (pointInRing(target.p, ring)) return 0;
    tPts = [target.p];
    closed = false;
  } else if (target.kind === 'line') {
    if (target.path.some((q) => pointInRing(q, ring))) return 0;
    tPts = target.path;
    closed = false;
  } else {
    const tr = openRing(target.ring);
    if (tr.some((q) => pointInRing(q, ring)) || ring.some((q) => pointInRing(q, tr))) return 0;
    tPts = tr;
    closed = true;
  }
  const T = tPts.map(proj);
  let best = Infinity;
  for (const [a, b] of plotSegs) for (const [c, d] of segments(T, closed)) best = Math.min(best, segSegDist(a, b, c, d));
  return best;
}
