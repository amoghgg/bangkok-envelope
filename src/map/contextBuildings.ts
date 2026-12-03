// Surrounding buildings for the 3D view (D11, display only).
//
// The map tiles merge buildings with the same render_height into one MultiPolygon, so the
// tile features are split here into one feature per part, each given a height by
// src/data/heights.ts: the bundled OSM height when one matches, else the tile's
// render_height or the default, both marked estimated. `k` is a per-build feature id
// that the map's filters use (translucent occluders).
import type { Feature, Geometry, MultiPolygon, Polygon } from 'geojson'
import type { HeightIndex } from '../data/heights'
import { projector } from '../data/geo'

type LL = [number, number]

export interface TileBuilding {
  id?: string | number
  properties: Record<string, unknown> | null
  geometry: Geometry
}

export interface CtxProps {
  k: number
  h: number
  base: number
  est: boolean
}

export type CtxFeature = Feature<Polygon, CtxProps>

export interface Context {
  type: 'FeatureCollection'
  features: CtxFeature[]
}

export function buildContext(tile: TileBuilding[], index: HeightIndex): Context {
  const features: CtxFeature[] = []
  const seen = new Set<string>()
  for (const f of tile) {
    const g = f.geometry
    const parts: LL[][][] = g.type === 'Polygon' ? [g.coordinates as LL[][]] : g.type === 'MultiPolygon' ? (g.coordinates as LL[][][]) : []
    for (const rings of parts) {
      const outer = rings[0]
      if (!outer || outer.length < 4) continue
      const key = `${f.id ?? ''}|${outer.length}|${outer.map((p) => `${p[0].toFixed(7)},${p[1].toFixed(7)}`).join(';')}`
      if (seen.has(key)) continue
      seen.add(key)
      const part: Feature<Polygon> = { type: 'Feature', properties: f.properties ?? {}, geometry: { type: 'Polygon', coordinates: rings } }
      const r = index.heightFor(part as Feature<Polygon | MultiPolygon>)
      const mh = f.properties?.render_min_height
      const base = typeof mh === 'number' && mh > 0 && mh < r.height ? mh : 0
      features.push({ type: 'Feature', id: features.length, properties: { k: features.length, h: r.height, base, est: r.estimated }, geometry: { type: 'Polygon', coordinates: rings } })
    }
  }
  return { type: 'FeatureCollection', features }
}

function distToSeg(p: [number, number], a: [number, number], b: [number, number]): number {
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const l2 = dx * dx + dy * dy || 1
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

/** Metres from a point to an open ring (0 inside). */
function distToRing(p: [number, number], r: [number, number][]): number {
  let ins = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) ins = !ins
  }
  if (ins) return 0
  let d = Infinity
  for (let i = 0; i < r.length; i++) d = Math.min(d, distToSeg(p, r[i], r[(i + 1) % r.length]))
  return d
}

/**
 * Of the buildings whose centre (mean of the outer ring's vertices) lies within `radiusM` of
 * the plot (0 inside it), how many have an estimated height.
 */
export function estimatedShare(features: CtxFeature[], plot: LL[], radiusM: number): { total: number; estimated: number; share: number } {
  const proj = projector(plot[0][1])
  const pr = plot.map(proj)
  let total = 0, estimated = 0
  for (const f of features) {
    const o = f.geometry.coordinates[0]
    const n = o.length - 1 || 1
    const c: LL = [o.slice(0, n).reduce((s, p) => s + p[0], 0) / n, o.slice(0, n).reduce((s, p) => s + p[1], 0) / n]
    if (distToRing(proj(c), pr) > radiusM) continue
    total++
    if (f.properties.est) estimated++
  }
  return { total, estimated, share: total ? estimated / total : 0 }
}
