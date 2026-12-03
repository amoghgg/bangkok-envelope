// Plane geometry in local metres (docs/LLD.md §4, docs/GEOMETRY.md).
import polygonClipping, { type MultiPolygon, type Polygon as PcPolygon } from 'polygon-clipping';
import type { Pt, Ring, Road } from './types';

export function signedArea(r: Ring): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const [x1, y1] = r[i];
    const [x2, y2] = r[(i + 1) % r.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}
export const area = (r: Ring) => Math.abs(signedArea(r));
export const ccw = (r: Ring): Ring => (signedArea(r) >= 0 ? r : [...r].reverse());

const closed = (r: Ring): [number, number][] => [...r, r[0]];
const pc = (r: Ring): PcPolygon => [closed(r)];

/** Largest outer ring of a clipping result, open and counter-clockwise. */
function largest(m: MultiPolygon): Ring | null {
  let best: Ring | null = null;
  let bestA = 0;
  for (const poly of m) {
    const outer = poly[0].slice(0, -1) as Ring;
    const a = area(outer) - poly.slice(1).reduce((s, h) => s + area(h.slice(0, -1) as Ring), 0);
    if (a > bestA) {
      bestA = a;
      best = outer;
    }
  }
  return best ? ccw(best) : null;
}

/** Thrown by the strict clipping helpers: the library failed (review M1), as opposed to an empty result. */
export class ClipError extends Error {
  constructor(cause: unknown) {
    super(`clipping failed: ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = 'ClipError';
  }
}

/** a ∩ b..., largest piece; null only when the result is empty. Throws ClipError when the library fails. */
export function intersectStrict(a: Ring, ...b: Ring[]): Ring | null {
  let m: MultiPolygon;
  try {
    m = polygonClipping.intersection(pc(a), ...b.map(pc));
  } catch (e) {
    throw new ClipError(e);
  }
  return largest(m);
}

/** a minus b..., largest piece; null only when the result is empty. Throws ClipError when the library fails. */
export function differenceStrict(a: Ring, ...b: Ring[]): Ring | null {
  let m: MultiPolygon;
  try {
    m = polygonClipping.difference(pc(a), ...b.map(pc));
  } catch (e) {
    throw new ClipError(e);
  }
  return largest(m);
}

export function intersect(a: Ring, ...b: Ring[]): Ring | null {
  try {
    return largest(polygonClipping.intersection(pc(a), ...b.map(pc)));
  } catch {
    return null;
  }
}

/** Every piece of a ∩ b... (outer rings only, CCW, open). */
export function intersectAll(a: Ring, ...b: Ring[]): Ring[] {
  try {
    return polygonClipping.intersection(pc(a), ...b.map(pc))
      .map((poly) => ccw(poly[0].slice(0, -1) as Ring))
      .filter((r) => area(r) > 1e-6);
  } catch {
    return [];
  }
}

export function difference(a: Ring, ...b: Ring[]): Ring | null {
  try {
    return largest(polygonClipping.difference(pc(a), ...b.map(pc)));
  } catch {
    return null;
  }
}

const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const len = (a: Pt) => Math.hypot(a[0], a[1]);
const unit = (a: Pt): Pt => mul(a, 1 / (len(a) || 1));

export function distToSeg(p: Pt, a: Pt, b: Pt): number {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  return len(sub(p, add(a, mul(ab, t))));
}

export function centroid(r: Ring): Pt {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < r.length; i++) {
    const [x0, y0] = r[i];
    const [x1, y1] = r[(i + 1) % r.length];
    const c = x0 * y1 - x1 * y0;
    a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  }
  return Math.abs(a) < 1e-12 ? r[0] : [cx / (3 * a), cy / (3 * a)];
}

/**
 * Road frame. u runs along the road, v is the distance from the road's NEAR
 * boundary into the plot. The far side of the road is at v = -width, so the
 * MR55 ข้อ 44 limit at a point is 2 x (v + width).
 */
export interface Frame {
  o: Pt; // a point on the near boundary
  t: Pt; // along the road
  n: Pt; // into the plot (left of t)
  width: number;
}

export function frameFor(road: Road, plotCentre: Pt): Frame {
  const [a, b] = road.line;
  let t = unit(sub(b, a));
  let n: Pt = [-t[1], t[0]];
  if (dot(sub(plotCentre, a), n) < 0) {
    t = mul(t, -1);
    n = [-t[1], t[0]];
  }
  // Review M9: anchor the frame at the foot of the plot centre on the road, not
  // at the line's start, so a long road line never puts the plot outside the
  // fixed-size half-planes built around o.
  const foot = add(a, mul(t, dot(sub(plotCentre, a), t)));
  return { o: add(foot, mul(n, road.width / 2)), t, n, width: road.width };
}

/**
 * Review M9: the part of a road line that runs along the plot, extended by
 * `margin` metres each way. Lines that end before the plot keep their ends.
 */
export function clipRoadToPlot(road: Road, ring: Ring, margin = 100): Road {
  const [a, b] = road.line;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 1e-9) return road;
  const t = unit(sub(b, a));
  const us = ring.map((p) => dot(sub(p, a), t));
  const lo = Math.max(0, Math.min(...us) - margin);
  const hi = Math.min(L, Math.max(...us) + margin);
  if (hi <= lo) return road;
  return { ...road, line: [add(a, mul(t, lo)), add(a, mul(t, hi))] };
}

export const uOf = (f: Frame, p: Pt) => dot(sub(p, f.o), f.t);
export const vOf = (f: Frame, p: Pt) => dot(sub(p, f.o), f.n);
export const fromUV = (f: Frame, u: number, v: number): Pt => add(add(f.o, mul(f.t, u)), mul(f.n, v));

/** A rectangle given in the frame, as a CCW ring in local metres. */
export function rectUV(f: Frame, u0: number, u1: number, v0: number, v1: number): Ring {
  return [fromUV(f, u0, v0), fromUV(f, u1, v0), fromUV(f, u1, v1), fromUV(f, u0, v1)];
}

/** Half-plane v >= c as a big rectangle (1 km) in the frame. */
export const halfPlaneV = (f: Frame, c: number): Ring => rectUV(f, -1000, 1000, c, c + 1000);

/** Edges of the plot that face this road: within 15 degrees and within 3 m of its near boundary. */
export function frontEdgesOf(ring: Ring, f: Frame, tolDeg = 15, tolM = 3): number[] {
  const out: number[] = [];
  const cosTol = Math.cos((tolDeg * Math.PI) / 180);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const d = unit(sub(b, a));
    if (Math.abs(dot(d, f.t)) < cosTol) continue;
    if (Math.abs(vOf(f, a)) <= tolM && Math.abs(vOf(f, b)) <= tolM) out.push(i);
  }
  return out;
}

export function edgeLength(ring: Ring, i: number): number {
  return len(sub(ring[(i + 1) % ring.length], ring[i]));
}

/** n-gon that CONTAINS the circle of radius r (circumscribed), so cutting it
 *  away keeps every remaining point at least r from c. An inscribed n-gon
 *  leaves flats at r cos(pi/n) (2.94 m for 3 m): AI-MISSES 46. */
function disc(c: Pt, r: number, n = 16): Ring {
  const R = r / Math.cos(Math.PI / n);
  return Array.from({ length: n }, (_, k) => {
    const a = (2 * Math.PI * k) / n;
    return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)] as Pt;
  });
}

/**
 * LLD buildableFootprint: plot minus an inward strip per edge (each edge its
 * own distance) and a disc at every reflex vertex. Largest piece; null under 36 m2.
 */
export function buildableFootprint(ring: Ring, d: number[]): Ring | null {
  const r = ccw(ring);
  const n = r.length;
  const cut: Ring[] = [];
  for (let i = 0; i < n; i++) {
    if (d[i] <= 0) continue;
    const a = r[i];
    const b = r[(i + 1) % n];
    const e = unit(sub(b, a));
    const inward: Pt = [-e[1], e[0]];
    const ext = mul(e, 0.001);
    // Pillar 1a: the strip also reaches OUTSIDE the plot, so its outer edge never lies on the
    // plot boundary (coincident, near-collinear segments made the clipping library fail on
    // rotated plots: property seeds 130, 169). The margin is at most d[i], so at a reflex
    // corner the extra sliver stays inside that corner's disc and removes no extra ground.
    const out = mul(inward, -Math.min(0.5, d[i]));
    cut.push([add(sub(a, ext), out), add(add(b, ext), out), add(add(b, ext), mul(inward, d[i])), add(sub(a, ext), mul(inward, d[i]))]);
  }
  for (let i = 0; i < n; i++) {
    const p = r[(i - 1 + n) % n], c = r[i], q = r[(i + 1) % n];
    const cross = (c[0] - p[0]) * (q[1] - c[1]) - (c[1] - p[1]) * (q[0] - c[0]);
    const dd = Math.max(d[(i - 1 + n) % n], d[i]);
    if (cross < 0 && dd > 0) cut.push(disc(c, dd));
  }
  // Strict: a library failure throws ClipError instead of reading as "nothing buildable" (review M1).
  const fp = cut.length ? differenceStrict(r, ...cut) : r;
  return fp && area(fp) >= 36 ? fp : null;
}

/** Pillar 1c: how many pieces of at least 36 m2 the setbacks leave, and their total area. */
export function footprintPieces(ring: Ring, d: number[]): { count: number; total: number } {
  const r = ccw(ring);
  const fp = buildableFootprint(r, d);
  if (!fp) return { count: 0, total: 0 };
  // The same cut as buildableFootprint, all pieces kept.
  const n = r.length;
  const cut: Ring[] = [];
  for (let i = 0; i < n; i++) {
    if (d[i] <= 0) continue;
    const a = r[i], b = r[(i + 1) % n];
    const e = unit(sub(b, a));
    const inward: Pt = [-e[1], e[0]];
    const ext = mul(e, 0.001);
    const out = mul(inward, -Math.min(0.5, d[i]));
    cut.push([add(sub(a, ext), out), add(add(b, ext), out), add(add(b, ext), mul(inward, d[i])), add(sub(a, ext), mul(inward, d[i]))]);
  }
  for (let i = 0; i < n; i++) {
    const p = r[(i - 1 + n) % n], c = r[i], q = r[(i + 1) % n];
    const cross = (c[0] - p[0]) * (q[1] - c[1]) - (c[1] - p[1]) * (q[0] - c[0]);
    const dd = Math.max(d[(i - 1 + n) % n], d[i]);
    if (cross < 0 && dd > 0) cut.push(disc(c, dd));
  }
  let m: MultiPolygon;
  try { m = cut.length ? polygonClipping.difference(pc(r), ...cut.map(pc)) : [[closed(r)]]; } catch (e) { throw new ClipError(e); }
  const areas = m.map((poly) => area(poly[0].slice(0, -1) as Ring) - poly.slice(1).reduce((s, h) => s + area(h.slice(0, -1) as Ring), 0)).filter((a) => a >= 36);
  return { count: areas.length, total: areas.reduce((s, a) => s + a, 0) };
}

function multiArea(m: MultiPolygon): number {
  let a = 0;
  for (const poly of m) poly.forEach((r, k) => (a += (k === 0 ? 1 : -1) * area(r.slice(0, -1) as Ring)));
  return a;
}

/**
 * Ground taken by a fire road of width w round the building (parameter
 * fireRoadGround = ringRoundBuilding): the plate grown by w with square
 * corners (as in cases.notes.md fixture arithmetic, corners 4 x w^2),
 * clipped to the plot, minus the plate. null if it cannot be computed.
 */
export function fireRingArea(plate: Ring, plot: Ring, f: Frame, w: number): number | null {
  const r = ccw(plate);
  const P = ccw(plot);
  let grown: MultiPolygon;
  try {
    const parts: PcPolygon[] = [pc(r)];
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const b = r[(i + 1) % r.length];
      const e = unit(sub(b, a));
      const out: Pt = [e[1], -e[0]];
      parts.push(pc([a, b, add(b, mul(out, w)), add(a, mul(out, w))]));
      const c = (du: number, dv: number) => add(a, add(mul(f.t, du), mul(f.n, dv)));
      parts.push(pc([c(-w, -w), c(w, -w), c(w, w), c(-w, w)]));
    }
    grown = polygonClipping.union(parts[0], ...parts.slice(1));
  } catch {
    return null;
  }
  // Usual case: the building keeps 6 m from every boundary, so the ring lies
  // inside the plot with its outer edge ON the boundary. Clipping coincident
  // edges is where polygon-clipping fails ("Unable to complete output ring"),
  // so skip the clip when every grown vertex is inside or on the plot.
  const onOrIn = (p: Pt) => pointInRing(p, P) || P.some((q, k) => distToSeg(p, q, P[(k + 1) % P.length]) < 1e-6);
  if (grown.every((poly) => poly.every((ring) => ring.every((p) => onOrIn(p as Pt))))) {
    return Math.max(0, multiArea(grown) - area(r));
  }
  // Otherwise clip; on the coincident-edge failure retry against the plot
  // grown by a few micrometres about its centroid.
  for (const k of [1, 1 + 1e-7]) {
    try {
      const c = centroid(P);
      const Pk = k === 1 ? P : P.map((p) => add(c, mul(sub(p, c), k)));
      return Math.max(0, multiArea(polygonClipping.intersection(grown, pc(Pk))) - area(r));
    } catch {
      /* next */
    }
  }
  return null;
}

/** Point strictly inside a ring (even-odd). */
export function pointInRing(p: Pt, r: Ring): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Min distance between a plate and a set of plot edges (both directions). */
export function minDistToEdges(plate: Ring, ring: Ring, edges: number[]): number {
  let m = Infinity;
  for (const i of edges) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    for (const p of plate) m = Math.min(m, distToSeg(p, a, b));
    for (let k = 0; k < plate.length; k++) {
      const c = plate[k];
      const d = plate[(k + 1) % plate.length];
      m = Math.min(m, distToSeg(a, c, d), distToSeg(b, c, d));
    }
  }
  return m;
}

/** Extent of a ring in the frame. */
export function boundsUV(f: Frame, r: Ring) {
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const p of r) {
    const u = uOf(f, p), v = vOf(f, p);
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  return { u0, u1, v0, v1 };
}

/** Total chord length of ring along the line v = c, limited to [ua, ub]. */
function chord(uv: Pt[], c: number, ua: number, ub: number): number {
  const xs: number[] = [];
  for (let i = 0; i < uv.length; i++) {
    const [u1, v1] = uv[i];
    const [u2, v2] = uv[(i + 1) % uv.length];
    if ((v1 <= c && v2 > c) || (v2 <= c && v1 > c)) xs.push(u1 + ((c - v1) / (v2 - v1)) * (u2 - u1));
  }
  xs.sort((a, b) => a - b);
  let L = 0;
  for (let k = 0; k + 1 < xs.length; k += 2) L += Math.max(0, Math.min(ub, xs[k + 1]) - Math.max(ua, xs[k]));
  return L;
}

/**
 * Cumulative area of `ring ∩ {ua <= u <= ub}` from v0 up to v, sampled every
 * `step` m. Used only to rank candidates quickly; final plates are clipped exactly.
 */
export function areaProfile(f: Frame, ring: Ring, ua: number, ub: number, step = 0.25) {
  const uv: Pt[] = ring.map((p) => [uOf(f, p), vOf(f, p)]);
  const { v0, v1 } = boundsUV(f, ring);
  const n = Math.max(1, Math.ceil((v1 - v0) / step));
  const cum = new Float64Array(n + 1);
  let prev = chord(uv, v0 + 1e-9, ua, ub);
  for (let k = 1; k <= n; k++) {
    const v = Math.min(v1 - 1e-9, v0 + k * step);
    const L = chord(uv, v, ua, ub);
    cum[k] = cum[k - 1] + ((prev + L) / 2) * step;
    prev = L;
  }
  const at = (v: number) => {
    const x = Math.max(0, Math.min(n, (v - v0) / step));
    const k = Math.floor(x);
    return k >= n ? cum[n] : cum[k] + (cum[k + 1] - cum[k]) * (x - k);
  };
  return { v0, v1, between: (a: number, b: number) => Math.max(0, at(b) - at(a)) };
}

/** Largest square side (in the frame's orientation) that fits inside `plate`. */
// ---- Clear squares (MR33 ข้อ 29 roof deck; review F5, decision 2) ----------
// The square is axis-aligned in the road frame f (u along the road, v back).
// Centres where a square of side s fits = plate minus (complement grown by the
// square). Growing a polygon by a square = the polygon plus, for every edge,
// the convex hull of the square at both ends. Exact for any plate shape.

const toUV = (f: Frame, p: Pt): Pt => [p[0] * f.t[0] + p[1] * f.t[1], p[0] * f.n[0] + p[1] * f.n[1]];

function hull(pts: Pt[]): Pt[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: Pt[] = [], up: Pt[] = [];
  for (const p of s) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of [...s].reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

function isConvex(r: Ring): boolean {
  let sign = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length], c = r[(i + 2) % r.length];
    const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(z) < 1e-9) continue;
    if (sign === 0) sign = Math.sign(z);
    else if (Math.sign(z) !== sign) return false;
  }
  return true;
}

/** Centres (uv) where an s x s square fits inside `region` (uv). Throws ClipError if the library fails. */
function squareCentres(region: MultiPolygon, s: number): MultiPolygon {
  const h = s / 2;
  const xs = region.flat(2).map((p) => p[0]), ys = region.flat(2).map((p) => p[1]);
  if (!xs.length) return [];
  const m = s + 1;
  const box: PcPolygon = [[[Math.min(...xs) - m, Math.min(...ys) - m], [Math.max(...xs) + m, Math.min(...ys) - m], [Math.max(...xs) + m, Math.max(...ys) + m], [Math.min(...xs) - m, Math.max(...ys) + m], [Math.min(...xs) - m, Math.min(...ys) - m]]];
  try {
    const outside = polygonClipping.difference(box, region);
    const sweeps: PcPolygon[] = [];
    for (const poly of outside) for (const ring of poly) for (let k = 0; k + 1 < ring.length; k++) {
      const a = ring[k], b = ring[k + 1];
      const corners: Pt[] = [];
      for (const [du, dv] of [[-h, -h], [h, -h], [h, h], [-h, h]]) corners.push([a[0] + du, a[1] + dv], [b[0] + du, b[1] + dv]);
      const hl = hull(corners);
      sweeps.push([[...hl, hl[0]]]);
    }
    const forbidden = polygonClipping.union(outside, ...sweeps);
    return polygonClipping.difference(region, forbidden);
  } catch (e) {
    throw new ClipError(e);
  }
}

/** Does an s x s square (frame-aligned) fit in the plate? */
export function squareFits(f: Frame, plate: Ring, s: number): boolean {
  if (isConvex(plate)) {
    // Convex: intersecting the four corner-shifted copies is the exact erosion.
    const h = s / 2;
    const shifted = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([du, dv]) => plate.map((p) => add(p, add(mul(f.t, du), mul(f.n, dv)))));
    return intersect(shifted[0], ...shifted.slice(1)) !== null;
  }
  return squareCentres([pc(plate.map((p) => toUV(f, p)))], s).length > 0;
}

/** Side of the largest frame-aligned square that fits in the plate, to about 1 mm. S14 (review 2): when
 *  `atLeast` is given and a square of that side fits (to 1 micrometre), it is returned exactly, so a
 *  plate exactly 10.000 m wide is not reported as 9.999 m. */
export function largestSquare(f: Frame, plate: Ring, maxSide = 60, atLeast?: number): number {
  let lo = 0, hi = maxSide;
  if (!squareFits(f, plate, 0.01)) return 0;
  if (atLeast !== undefined && atLeast > 0.01 && squareFits(f, plate, atLeast - 1e-6) && !squareFits(f, plate, atLeast + 1e-3)) return atLeast;
  for (let k = 0; k < 16; k++) {
    const mid = (lo + hi) / 2;
    if (squareFits(f, plate, mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Decision 2: a clear deck x deck square AND a lift core of coreArea m2 (taken
 * as a square) side by side in the top plate. 'no-room' is proven (area too
 * small, or the deck alone does not fit); 'fits' is a placement found; 'unknown'
 * means none of the deck positions tried left room for the core.
 */
export function deckWithCore(f: Frame, plate: Ring, deck: number, coreArea: number): 'fits' | 'no-room' | 'unknown' {
  if (area(plate) < deck * deck + coreArea - 1e-6) return 'no-room';
  const uv: MultiPolygon = [pc(plate.map((p) => toUV(f, p)))];
  // S14 (review 2): a deck exactly as wide as the plate leaves a zero-width band of centres; 1 micrometre
  // of tolerance keeps it, so the deck can sit flush with both sides.
  const centres = squareCentres(uv, deck - 1e-6);
  if (!centres.length) return 'no-room';
  const core = Math.sqrt(coreArea);
  const h = deck / 2;
  // Deck positions to try: every vertex of the region of possible deck centres (the extreme placements).
  const tries = centres.flat(2);
  for (const c of tries) {
    const sq: PcPolygon = [[[c[0] - h, c[1] - h], [c[0] + h, c[1] - h], [c[0] + h, c[1] + h], [c[0] - h, c[1] + h], [c[0] - h, c[1] - h]]];
    let rest: MultiPolygon;
    try { rest = polygonClipping.difference(uv, sq); } catch (e) { throw new ClipError(e); }
    if (rest.length && squareCentres(rest, core).length) return 'fits';
  }
  return 'unknown';
}

/** Narrowest width of a ring: the least distance between two parallel lines enclosing it (convex hull, rotating calipers). */
export function minWidth(r: Ring): number {
  const pts = [...r].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return 0;
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Pt[] = [];
  const upper: Pt[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  let best = Infinity;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-12) continue;
    let far = 0;
    for (const p of hull) far = Math.max(far, Math.abs(cross(a, b, p)) / L);
    best = Math.min(best, far);
  }
  return best === Infinity ? 0 : best;
}
