// Surrounding buildings on the map (D11, Pillar 2). Display only: nothing here reaches the engine.
//
// The buildings come from the tiles' building layer, split per part and given a height from the
// bundled file (src/map/contextBuildings.ts), into a GeoJSON source 'ctx'. Four layers: measured
// or estimated height (estimated ones lighter and hatched), each solid or see-through. Only the
// buildings that hide the plot from the camera (src/map/occluders.ts) are see-through, and only
// while a design is shown. fill-extrusion-opacity cannot vary per feature, so the split is done
// with filters on the per-build feature key `k`.
import type { ExpressionSpecification, FilterSpecification, FillExtrusionLayerSpecification, GeoJSONSource, LngLat, Map as MlMap } from 'maplibre-gl'
import { buildContext, type Context } from './contextBuildings'
import { eyeFromCamera, occluders, type Blocker } from './occluders'
import { bundledHeights } from '../data/heights'
import { toLocal } from '../state/localFrame'

type P = [number, number]

export const CTX_LAYERS = ['ctx-buildings', 'ctx-buildings-est', 'ctx-buildings-see', 'ctx-buildings-est-see'] as const
const CTX_COLOR = '#d8d4cc'
const CTX_OPACITY = 0.8
const CTX_SEE_OPACITY = 0.35
/** Estimated-height hatch: lighter paper, thin diagonal lines. The legend swatch in index.css matches. */
const HATCH = { paper: '#f1efea', line: '#b0aa9e' }
/** Buildings are kept within this distance of the map centre (m). */
const RADIUS = 1500
const M_PER_DEG = 111_000

function hatchImage(): { width: number; height: number; data: Uint8Array } {
  const n = 32
  const data = new Uint8Array(n * n * 4)
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const p = rgb(HATCH.paper), l = rgb(HATCH.line)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = (x + y) % 16 < 3 ? l : p
    data.set([c[0], c[1], c[2], 255], (y * n + x) * 4)
  }
  return { width: n, height: n, data }
}

function ctxFilter(estimated: boolean, see: boolean, ids: number[]): FilterSpecification {
  const inSet: ExpressionSpecification = ['in', ['get', 'k'], ['literal', ids]]
  const est: ExpressionSpecification = estimated ? ['==', ['get', 'est'], true] : ['!=', ['get', 'est'], true]
  return ['all', est, see ? inSet : ['!', inSet]]
}

export interface ContextLayer {
  /** A design is shown (see-through on) or not. */
  want(on: boolean): void
  /** Recompute the see-through set now (plot changed). */
  update(): void
  data(): Context
  occluding(): number[]
}

/** Adds the 'ctx' source and its four layers, and keeps them in step with the tiles and the camera. */
export function addContextLayer(map: MlMap, plotRing: () => P[] | null): ContextLayer {
  const style = map.getStyle()
  // Hide the style's own extrusions; ctx-buildings replaces them.
  for (const l of style.layers) {
    if (l.type === 'fill-extrusion') map.setLayoutProperty(l.id, 'visibility', 'none')
  }
  const vsrc = Object.entries(style.sources).find(([, s]) => s.type === 'vector')?.[0] ?? 'openmaptiles'
  map.addSource('ctx', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  if (!map.hasImage('ctx-hatch')) map.addImage('ctx-hatch', hatchImage(), { pixelRatio: 2 })
  CTX_LAYERS.forEach((id, i) => {
    const est = i % 2 === 1, see = i >= 2
    const paint: FillExtrusionLayerSpecification['paint'] = {
      ...(est ? { 'fill-extrusion-pattern': 'ctx-hatch' } : { 'fill-extrusion-color': CTX_COLOR }),
      'fill-extrusion-height': ['get', 'h'],
      'fill-extrusion-base': ['get', 'base'],
      'fill-extrusion-opacity': see ? CTX_SEE_OPACITY : CTX_OPACITY,
    }
    map.addLayer({ id, type: 'fill-extrusion', source: 'ctx', minzoom: 14, filter: ctxFilter(est, see, []), paint })
  })

  let data: Context = { type: 'FeatureCollection', features: [] }
  let dirty = true
  let builtAt: LngLat | null = null
  let occluding: number[] = []
  let wanted = false

  const update = () => {
    const ring = plotRing()
    let ids: number[] = []
    if (wanted && ring && ring.length >= 3 && data.features.length) {
      const c = map.getCenter()
      const cam = eyeFromCamera({ center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), fovDeg: map.getVerticalFieldOfView(), heightPx: map.getCanvas().clientHeight })
      const { ring: plot, origin } = toLocal(ring)
      const eye = toLocal([cam.lngLat], origin).ring[0] as P
      const reach = Math.hypot(eye[0], eye[1]) + 150
      const kx = Math.cos((origin[1] * Math.PI) / 180) * M_PER_DEG
      const buildings: Blocker[] = []
      for (const f of data.features) {
        const o = f.geometry.coordinates[0] as P[]
        if (Math.hypot((o[0][0] - origin[0]) * kx, (o[0][1] - origin[1]) * M_PER_DEG) > reach) continue
        buildings.push({ id: f.properties.k, ring: toLocal(o, origin).ring as P[], height: f.properties.h, base: f.properties.base })
      }
      ids = occluders({ eye, eyeHeight: cam.altitude, plot: plot as P[], buildings })
    }
    if (ids.length === occluding.length && ids.every((x, i) => x === occluding[i])) return
    occluding = ids
    CTX_LAYERS.forEach((id, i) => map.setFilter(id, ctxFilter(i % 2 === 1, i >= 2, ids)))
  }

  const rebuild = () => {
    if (map.getZoom() < 14) return
    const c = map.getCenter()
    const k = Math.cos((c.lat * Math.PI) / 180)
    const near = (g: GeoJSON.Geometry) => {
      const p = g.type === 'Polygon' ? g.coordinates[0]?.[0] : g.type === 'MultiPolygon' ? g.coordinates[0]?.[0]?.[0] : undefined
      return !!p && Math.hypot((p[0] - c.lng) * k, p[1] - c.lat) * M_PER_DEG < RADIUS
    }
    const tile = map.querySourceFeatures(vsrc, { sourceLayer: 'building' }).filter((f) => near(f.geometry))
    data = buildContext(tile.map((f) => ({ id: f.id, properties: f.properties, geometry: f.geometry })), bundledHeights())
    builtAt = c
    dirty = false
    occluding = [] // keys are per build
    CTX_LAYERS.forEach((id, i) => map.setFilter(id, ctxFilter(i % 2 === 1, i >= 2, [])))
    ;(map.getSource('ctx') as GeoJSONSource | undefined)?.setData(data)
    update()
  }

  map.on('sourcedata', (e) => { if (e.sourceId === vsrc && e.tile) dirty = true })
  map.on('idle', () => {
    const c = map.getCenter()
    const moved = builtAt ? Math.hypot((c.lng - builtAt.lng) * Math.cos((c.lat * Math.PI) / 180), c.lat - builtAt.lat) * M_PER_DEG : Infinity
    if (dirty || moved > RADIUS / 2) rebuild()
  })
  map.on('moveend', update)

  return {
    want(on) { if (on !== wanted) { wanted = on; update() } },
    update,
    data: () => data,
    occluding: () => occluding,
  }
}
