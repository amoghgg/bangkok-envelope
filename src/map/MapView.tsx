// MapLibre map, plot drawing, road-edge picking and design floors.
// Layer order (docs/LLD.md section 7): base, ctx-buildings, plot-fill,
// front-edge, design-floors, then Terra Draw's own layers on top.
// Agent 7 takes over the 3D layers in src/map/layers.ts.
import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { Map as MlMap, MapMouseEvent, StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre 6 loads its worker from a separate module next to maplibre-gl.mjs;
// once Vite bundles the main file that relative URL is gone, so point at it.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { createDraw, type DrawControl } from './draw'
import { MAP_TILES_FAILED } from '../ui/deadEnds'
import { useStore, type AppState } from '../state/store'
import { toLngLat, toLocal } from '../state/localFrame'
import { edgesNearLines, canBePublicRoad, roadInPlot } from '../state/roadsNear'
import { unmarkedRoadEdges } from '../state/store'
import polygonClipping from 'polygon-clipping'
import { createEnvelopeOverlay, type EnvelopeOverlay, type Scene, type SceneLabel } from './envelopeLayer'
import { sceneLabels } from './sceneLabels'
import { addContextLayer, type ContextLayer } from './contextLayer'
import { estimatedShare } from './contextBuildings'
import { setGesture } from '../state/history'
import { CLICK_PX } from './drawGeom'
import { zoneOutline } from '../ui/intro'
import { floorMarkers } from '../ui/resultCardLogic'

export const STYLE_URLS = [
  'https://tiles.openfreemap.org/styles/liberty',
  'https://tiles.openfreemap.org/styles/positron',
] as const

maplibregl.setWorkerUrl(maplibreWorkerUrl)

const CENTER: [number, number] = [100.5735, 13.74] // Sukhumvit Soi 39
const TILT = 55

/** Camera helpers: draw in a flat top view, look at results in 3D. */
let mapRef: MlMap | null = null
let orbitRaf = 0
const orbitFns = new Set<(on: boolean) => void>()
export const camera = {
  top() {
    mapRef?.easeTo({ pitch: 0, bearing: 0, duration: 600 })
  },
  /** Design step 2: drawing starts in a flat top view, close enough that a lot fills a good part of the screen. */
  drawView() {
    if (!mapRef) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    mapRef.easeTo({ pitch: 0, bearing: 0, zoom: Math.max(mapRef.getZoom(), 18.3), duration: reduce ? 0 : 600 })
  },
  tilt() {
    mapRef?.easeTo({ pitch: TILT, duration: 600 })
  },
  isTop: () => (mapRef ? mapRef.getPitch() < 5 : false),
  /** Design step 1: where the plan map stands, so the opening can land on it. */
  view(): { center: [number, number]; zoom: number; pitch: number; bearing: number } | null {
    if (!mapRef) return null
    const c = mapRef.getCenter()
    return { center: [c.lng, c.lat], zoom: mapRef.getZoom(), pitch: mapRef.getPitch(), bearing: mapRef.getBearing() }
  },
  /** Pillar 2: ease to a three-quarter view from across the fronting road. */
  threeQuarter(ring: [number, number][], frontEdges: number[]) {
    if (!mapRef || !frontEdges.length) return
    const k = Math.cos((ring[0][1] * Math.PI) / 180)
    const c: [number, number] = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length]
    const e = frontEdges[0], a = ring[e], b = ring[(e + 1) % ring.length]
    const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    // Facing from the road into the plot, turned 30 degrees for a three-quarter view.
    const fx = (c[0] - m[0]) * k, fy = c[1] - m[1]
    const bearing = (Math.atan2(fx, fy) * 180) / Math.PI + 30
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    mapRef.easeTo({ center: c, bearing, pitch: TILT, duration: reduce ? 0 : 1400 })
  },
  demoArea() {
    mapRef?.flyTo({ center: CENTER, zoom: 16.5, pitch: 0, bearing: 0, duration: 1200 })
  },
  /** Block 7: jump (no animation) to frame a ring, top view, before a preset is loaded. */
  frame(ring: [number, number][]) {
    if (!mapRef) return
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1])
    mapRef.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 120, maxZoom: 18.3, pitch: 0, bearing: 0, duration: 0 })
  },
  /** Design step 5: keep `px` on the map's right for a card, so camera moves centre the plot in the rest. */
  reserveRight(px: number) {
    // The toolbar keeps 72 px on the left whenever a card is on the right.
    const left = px > 0 ? 72 : 0
    if (!mapRef || (mapRef.getPadding().right === px && mapRef.getPadding().left === left)) return
    // Set at once, as the card appears: an eased padding is cut short by the camera move that follows.
    mapRef.setPadding({ top: 0, bottom: 0, left, right: px })
  },
  /** Design step 5: turn the view by `deg` degrees (reduced motion: at once). */
  rotate(deg: number) {
    if (!mapRef) return
    camera.orbit(false)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    mapRef.easeTo({ bearing: mapRef.getBearing() + deg, duration: reduce ? 0 : 500 })
  },
  /** Design step 5: a slow orbit round the plot until stopped (by the button, a press on the map or any camera action). */
  orbit(on: boolean) {
    cancelAnimationFrame(orbitRaf); orbitRaf = 0
    orbitFns.forEach((f) => f(on))
    if (!on || !mapRef) return
    const m = mapRef
    let last = performance.now()
    const stop = () => camera.orbit(false)
    m.getCanvasContainer().addEventListener('pointerdown', stop, { once: true })
    m.getCanvasContainer().addEventListener('wheel', stop, { once: true })
    const step = (now: number) => {
      m.setBearing(m.getBearing() + (now - last) * 0.008); last = now
      orbitRaf = requestAnimationFrame(step)
    }
    orbitRaf = requestAnimationFrame(step)
  },
  onOrbit(fn: (on: boolean) => void) { orbitFns.add(fn); return () => { orbitFns.delete(fn) } },
  orbiting: () => orbitRaf !== 0,
  /** Design step 4: show only the floors that start below `z` metres (null shows them all): floors stacking. */
  floorsUpTo(z: number | null) {
    if (!mapRef?.getLayer('design-floors')) return
    mapRef.setFilter('design-floors', z === null ? null : ['<', ['get', 'base'], z])
  },
  /** Design step 3: the plot in the map space left of a card on the right (card width + margins). */
  frameBeside(ring: [number, number][], rightPx: number) {
    if (!mapRef) return
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1])
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    mapRef.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: { top: 110, bottom: 60, left: 60, right: rightPx }, maxZoom: 19, duration: reduce ? 0 : 500 })
  },
  onPitch(fn: (top: boolean) => void) {
    if (!mapRef) return () => {}
    const m = mapRef
    const h = () => fn(m.getPitch() < 5)
    m.on('pitchend', h)
    return () => m.off('pitchend', h)
  },
}
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

async function loadStyle(): Promise<{ style: StyleSpecification; url: string } | null> {
  for (const url of STYLE_URLS) {
    try {
      const ctl = new AbortController()
      const t = setTimeout(() => ctl.abort(), 8000)
      const res = await fetch(url, { signal: ctl.signal })
      clearTimeout(t)
      if (res.ok) return { style: (await res.json()) as StyleSpecification, url }
    } catch {
      /* try the next one */
    }
  }
  return null
}

function addContextBuildings(map: MlMap): ContextLayer {
  // D11: heights from the bundled file, estimated ones marked; see src/map/contextLayer.ts.
  const ctx = addContextLayer(map, () => useStore.getState().plotRing)
  // Pillar 2: one light direction for every extrusion (three-tone sides).
  map.setLight({ anchor: 'map', position: [1.5, 210, 40], color: '#ffffff', intensity: 0.35 })
  return ctx
}

function addOwnLayers(map: MlMap) {
  map.addSource('plot', { type: 'geojson', data: EMPTY })
  map.addSource('front-edge', { type: 'geojson', data: EMPTY })
  map.addSource('side-roads', { type: 'geojson', data: EMPTY })
  map.addSource('design-floors', { type: 'geojson', data: EMPTY })
  map.addSource('design-shadow', { type: 'geojson', data: EMPTY })
  // Design step 3: outside ย.10 the zone is outlined, dashed: approximate (third-party extraction, no licence).
  map.addSource('zone-y10', { type: 'geojson', data: { type: 'FeatureCollection', features: zoneOutline().features } })
  map.addLayer({ id: 'zone-y10', type: 'line', source: 'zone-y10', layout: { visibility: 'none' }, paint: { 'line-color': '#946200', 'line-width': 2.5, 'line-dasharray': [3, 2] } })
  map.addLayer({ id: 'plot-fill', type: 'fill', source: 'plot', paint: { 'fill-color': '#f2c94c', 'fill-opacity': 0.25 } })
  map.addLayer({ id: 'front-edge', type: 'line', source: 'front-edge', paint: { 'line-color': '#141210', 'line-width': 7 } }) // design step 3: the road side, a heavy line
  // Decision 1: other marked road edges (solid dark red) and edges the map shows a road near (dashed amber).
  map.addLayer({ id: 'side-roads', type: 'line', source: 'side-roads', filter: ['==', ['get', 'kind'], 'marked'], paint: { 'line-color': '#7a0012', 'line-width': 5 } })
  map.addLayer({ id: 'side-roads-flagged', type: 'line', source: 'side-roads', filter: ['==', ['get', 'kind'], 'flagged'], paint: { 'line-color': '#c77700', 'line-width': 5, 'line-dasharray': [1.5, 1] } })
  // Pillar 2: a soft contact shadow under the design (two rings, the outer fainter).
  map.addLayer({ id: 'design-shadow', type: 'fill', source: 'design-shadow', paint: { 'fill-color': '#16181d', 'fill-opacity': ['get', 'o'] } })
  map.addLayer({
    id: 'design-floors',
    type: 'fill-extrusion',
    source: 'design-floors',
    paint: {
      'fill-extrusion-color': ['get', 'color'],
      'fill-extrusion-base': ['get', 'base'],
      'fill-extrusion-height': ['get', 'top'],
      'fill-extrusion-opacity': 0.96,
      'fill-extrusion-vertical-gradient': true,
    },
  })
}

function setData(map: MlMap, id: string, data: GeoJSON.GeoJSON) {
  const s = map.getSource(id) as maplibregl.GeoJSONSource | undefined
  s?.setData(data)
}

function floorsGeoJSON(s: AppState): GeoJSON.FeatureCollection {
  if (!s.output || !s.plotRing || s.shownDesign === 'none') return EMPTY
  const d = s.output.designs.find((x) => x.id === s.shownDesign)
  if (!d) return EMPTY
  // Guard: a design is only drawn clipped to the buildable footprint the same
  // engine returned. No footprint, no floors. Whatever the engine says, nothing
  // can be drawn outside the plot's buildable area.
  const fp = s.output.footprint
  if (!fp || fp.length < 3) return EMPTY
  const origin = s.output.origin
  const close = (r: [number, number][]) => [...r, r[0]]
  const features: GeoJSON.Feature[] = []
  d.floors.forEach((f, k) => {
    let clipped: [number, number][][][] = []
    try {
      clipped = polygonClipping.intersection([close(f.ring)], [close(fp)]) as [number, number][][][]
    } catch {
      return
    }
    for (const poly of clipped) {
      const rings = poly.map((r) => {
        const ll = toLngLat(r.slice(0, -1) as [number, number][], origin)
        return [...ll, ll[0]]
      })
      features.push({
        type: 'Feature',
        // Pillar 2: a 0.15 m seam under each slab draws the floor lines (display only; height stays f.z1).
        properties: { design: d.id, floor: k + 1, base: f.z0, height: f.z1, top: Math.max(f.z0 + 0.1, f.z1 - 0.15), color: d.id === 'A' ? '#3949ab' : '#2b8a6e' },
        geometry: { type: 'Polygon', coordinates: rings },
      })
    }
  })
  return { type: 'FeatureCollection', features }
}

/** Pillar 2: the contact shadow, from the design's ground floor (display only). */
function shadowGeoJSON(floors: GeoJSON.FeatureCollection): GeoJSON.FeatureCollection {
  const ground = floors.features.filter((f) => (f.properties as { floor: number }).floor === 1)
  const scaled = (g: GeoJSON.Polygon, s: number): GeoJSON.Polygon => {
    const r = g.coordinates[0]
    const c = [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length]
    return { type: 'Polygon', coordinates: g.coordinates.map((ring) => ring.map((p) => [c[0] + (p[0] - c[0]) * s, c[1] + (p[1] - c[1]) * s])) }
  }
  return {
    type: 'FeatureCollection',
    features: ground.flatMap((f) => [
      { type: 'Feature', properties: { o: 0.08 }, geometry: scaled(f.geometry as GeoJSON.Polygon, 1.08) },
      { type: 'Feature', properties: { o: 0.14 }, geometry: scaled(f.geometry as GeoJSON.Polygon, 1.03) },
    ] as GeoJSON.Feature[]),
  }
}

/** Design step 5: a marker at the top of each floor, on the design's corner furthest from the plot's centre. */
function markersOf(d: NonNullable<AppState['output']>['designs'][number]): SceneLabel[] {
  const top = d.floors[d.floors.length - 1]
  if (!top) return []
  const c = top.ring.reduce((s, p) => [s[0] + p[0] / top.ring.length, s[1] + p[1] / top.ring.length], [0, 0])
  const corner = top.ring.reduce((b, p) => (Math.hypot(p[0] - c[0], p[1] - c[1]) > Math.hypot(b[0] - c[0], b[1] - c[1]) ? p : b), top.ring[0])
  return floorMarkers(d).map((mk) => ({ at: [corner[0], corner[1], mk.z] as [number, number, number], text: mk.text, offset: [10, 0] as [number, number] }))
}

/** Pillar 2: the 3D scene for the deck.gl overlay, from engine output (display only). */
function sceneOf(s: AppState): Scene {
  const origin = s.output?.origin ?? null
  const design = s.stepMesh ? undefined : s.output?.designs.find((d) => d.id === s.shownDesign)
  const ring = s.plotRing && origin ? (toLocal(s.plotRing, origin).ring as [number, number][]) : []
  const top = design?.floors[design.floors.length - 1]
  return {
    mesh: s.stepMesh ?? s.output?.mesh ?? null,
    origin,
    showSpace: s.stepMesh ? true : s.showEnvelope,
    floorHeight: s.floorHeight,
    overrun: !s.stacking && design && top && design.height > top.z1 + 0.01 ? { ring: top.ring as [number, number][], z0: top.z1, z1: design.height, design: design.id } : null,
    labels: !s.stacking && s.output && s.frontWidth !== null && ring.length
      ? [...sceneLabels({ output: s.output, ring, frontEdges: s.frontEdges, width: s.frontWidth, design }), ...(s.floorMarks && design ? markersOf(design) : [])]
      : [],
  }
}

function frontGeoJSON(s: AppState): GeoJSON.FeatureCollection {
  if (!s.plotRing || s.frontEdge === null || s.frontEdges.length === 0) return EMPTY
  const r = s.plotRing
  const vs = [...s.frontEdges, (s.frontEdges[s.frontEdges.length - 1] + 1) % r.length]
  return {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: vs.map((i) => r[i]) } }],
  }
}

function sideRoadsGeoJSON(s: AppState): GeoJSON.FeatureCollection {
  if (!s.plotRing) return EMPTY
  const r = s.plotRing
  const edge = (i: number, kind: string): GeoJSON.Feature => ({ type: 'Feature', properties: { kind }, geometry: { type: 'LineString', coordinates: [r[i], r[(i + 1) % r.length]] } })
  return {
    type: 'FeatureCollection',
    features: [
      ...s.sideRoads.filter((x) => x.edge < r.length).map((x) => edge(x.edge, 'marked')),
      ...unmarkedRoadEdges(s).filter((i) => i < r.length && !s.sideRoads.some((x) => x.edge === i)).map((i) => edge(i, 'flagged')),
    ],
  }
}

/** Decision 1: plot edges with a mapped road (OpenMapTiles transportation layer) running along them. */
function detectMapRoads(map: MlMap, ring: [number, number][]): { edges: number[]; names: Record<number, string>; through: string | null; justInside: boolean } {
  const src = Object.entries(map.getStyle().sources).find(([, s]) => s.type === 'vector')?.[0]
  if (!src) return { edges: [], names: {}, through: null, justInside: false }
  const lines: [number, number][][] = []
  const throughCandidates: { line: [number, number][]; cls: string }[] = []
  for (const f of map.querySourceFeatures(src, { sourceLayer: 'transportation' })) {
    if (!canBePublicRoad(f.properties)) continue // ruling 3: public-road classes only
    const g = f.geometry
    const parts: [number, number][][] = g.type === 'LineString' ? [g.coordinates as [number, number][]] : g.type === 'MultiLineString' ? (g.coordinates as [number, number][][]) : []
    for (const c of parts) { lines.push(c); throughCandidates.push({ line: c, cls: String(f.properties?.class ?? '') }) }
  }
  if (!lines.length) return { edges: [], names: {}, through: null, justInside: false }
  const plot = toLocal(ring)
  const local = (l: [number, number][]) => toLocal(l, plot.origin).ring as [number, number][]
  // Pillar 1c: a road through the plot. Service ways are left out: driveways inside private plots are common.
  let through: string | null = null
  let justInside = false
  for (const c of throughCandidates) {
    if (c.cls === 'service') continue
    // S9 ruling: over 4 m inside blocks; up to 4 m inside is a road alongside, with the height check for review.
    const where = roadInPlot(plot.ring as [number, number][], local(c.line))
    if (where === 'through') { through = nameNear(map, src, c.line) ?? ''; break }
    if (where === 'just-inside') justInside = true
  }
  const edges = edgesNearLines(plot.ring as [number, number][], lines.map(local))
  // S3: the mapped road along each flagged side, so an answer stays tied to that road.
  const names: Record<number, string> = {}
  for (const c of lines) {
    if (edges.every((e) => names[e] !== undefined)) break
    for (const e of edgesNearLines(plot.ring as [number, number][], [local(c)])) if (names[e] === undefined) names[e] = nameNear(map, src, c) ?? ''
  }
  return { edges, names, through, justInside }
}

/** The name of the mapped road at a line's midpoint, from the transportation_name layer. */
function nameNear(map: MlMap, src: string, line: [number, number][]): string | null {
  const m = line[Math.floor(line.length / 2)]
  let best: string | null = null, bestD = Infinity
  for (const f of map.querySourceFeatures(src, { sourceLayer: 'transportation_name' })) {
    const name = (f.properties?.['name:en'] ?? f.properties?.name) as string | undefined
    if (!name) continue
    const g = f.geometry
    const pts = g.type === 'LineString' ? g.coordinates : g.type === 'MultiLineString' ? g.coordinates.flat() : []
    for (const q of pts as [number, number][]) { const d = Math.hypot(q[0] - m[0], q[1] - m[1]); if (d < bestD) { bestD = d; best = name } }
  }
  return bestD < 0.0003 ? best : null
}

/** Index of the plot edge within `tol` pixels of the click, else null. */
function pickEdge(map: MlMap, ring: [number, number][], p: { x: number; y: number }, tol = 14): number | null {
  let best: number | null = null
  let bestD = tol
  for (let i = 0; i < ring.length; i++) {
    const a = map.project(ring[i])
    const b = map.project(ring[(i + 1) % ring.length])
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2))
    const d = Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best
}

export interface MapViewProps {
  onReady(draw: DrawControl): void
}

export default function MapView({ onReady }: MapViewProps) {
  const el = useRef<HTMLDivElement>(null)
  const readyRef = useRef(onReady)
  readyRef.current = onReady

  useEffect(() => {
    let map: MlMap | null = null
    let draw: DrawControl | null = null
    let unsub: (() => void) | null = null
    let envelope: EnvelopeOverlay | null = null
    let cancelled = false

    loadStyle().then((loaded) => {
      if (cancelled || !el.current) return
      if (!loaded) {
        useStore.getState().setMessage(MAP_TILES_FAILED)
        return
      }
      if (loaded.url !== STYLE_URLS[0]) {
        useStore.getState().setMessage(`The main map style failed; using the fallback style (${loaded.url}).`)
      }
      const m = new maplibregl.Map({
        container: el.current,
        style: loaded.style,
        center: CENTER,
        zoom: 16.5,
        pitch: 0,
        maxPitch: 75,
        // Design step 1: credits collapsed by default (the i button opens them).
        attributionControl: { compact: true },
        // Design step 2: a press that moves less than 4 px is a click, so drawing never pans by accident.
        clickTolerance: CLICK_PX,
      })
      map = m
      mapRef = m
      m.once('load', () => el.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
      // ?debug exposes the map for the scripted browser checks (docs/night).
      const debug = new URLSearchParams(location.search).has('debug')
      if (debug) Object.assign(window as unknown as Record<string, unknown>, { __map: m, __store: useStore })
      m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }))

      m.on('load', () => {
        if (cancelled) return
        const ctx = addContextBuildings(m)
        // ?debug: the estimated-height share and the see-through set, for the scripted checks (docs/review-fixes).
        if (debug) Object.assign(window, {
          __ctx: {
            share: (ring: [number, number][], r: number) => estimatedShare(ctx.data().features, ring, r),
            occluding: () => ctx.occluding(),
            count: () => ctx.data().features.length,
          },
        })
        addOwnLayers(m)
        draw = createDraw(m, {
          onPlot: (ring, kind) => useStore.getState().setPlot(ring, kind),
          onReject: (msg) => useStore.getState().setMessage(msg),
          onFinished: () => camera.top(),
          onGesture: (on) => setGesture(on),
          onDrawingState: (s) => window.dispatchEvent(new CustomEvent('drawing-state', { detail: s })),
        })
        // Keep the fronting-edge highlight above Terra Draw's outline.
        m.moveLayer('front-edge')
        readyRef.current(draw)
        envelope = createEnvelopeOverlay(m)

        const render = (s: AppState, p?: AppState) => {
          if (!p || s.plot !== p.plot) setData(m, 'plot', s.plot ? { type: 'Feature', properties: {}, geometry: s.plot } : EMPTY)
          if (!p || s.plotRing !== p.plotRing || s.frontEdges !== p.frontEdges) setData(m, 'front-edge', frontGeoJSON(s))
          if (!p || s.zoneNote !== p.zoneNote) m.setLayoutProperty('zone-y10', 'visibility', s.zoneNote ? 'visible' : 'none')
          if (!p || s.plotRing !== p.plotRing || s.frontEdges !== p.frontEdges || s.sideRoads !== p.sideRoads || s.mapRoadEdges !== p.mapRoadEdges || s.clearedEdges !== p.clearedEdges) setData(m, 'side-roads', sideRoadsGeoJSON(s))
          if (s.plotRing && (!p || s.plotRing !== p.plotRing)) {
            const ring = s.plotRing
            // Pillar 1c: below zoom 15 the tiles leave out small sois, so the check waits for street level.
            const run = () => {
              const st = useStore.getState()
              if (st.plotRing !== ring) return
              if (m.getZoom() < 15) {
                st.setRoadCheckPending(true)
                const again = () => { if (m.getZoom() >= 15) { m.off('moveend', again); m.once('idle', run) } }
                m.on('moveend', again)
                return
              }
              const r = detectMapRoads(m, ring)
              st.setRoadCheckPending(false)
              st.setMapRoadEdges(r.edges, r.names)
              st.setRoadThrough(r.through)
              st.setRoadJustInside(r.justInside)
            }
            // Always on the next idle: right after the camera jumps, areTilesLoaded() can still report the
            // previous view's tiles, and the check would find no roads (Soi 39 opened without its warning).
            m.once('idle', run)
            m.triggerRepaint()
          }
          // Moment 1: while a shape step is shown, the map shows that step's space and no design.
          if (!p || s.output !== p.output || s.shownDesign !== p.shownDesign || s.plotRing !== p.plotRing || s.stepMesh !== p.stepMesh) {
            const fl = s.stepMesh ? EMPTY : floorsGeoJSON(s)
            setData(m, 'design-floors', fl)
            setData(m, 'design-shadow', shadowGeoJSON(fl))
            // Pillar 2: while a design is shown, only the neighbours that hide the plot go see-through.
            ctx.want(fl.features.length > 0)
            if (!p || s.plotRing !== p.plotRing) ctx.update()
          }
          if (!p || s.output !== p.output || s.showEnvelope !== p.showEnvelope || s.stepMesh !== p.stepMesh || s.shownDesign !== p.shownDesign || s.frontEdges !== p.frontEdges || s.frontWidth !== p.frontWidth || s.stacking !== p.stacking || s.floorMarks !== p.floorMarks) {
            envelope?.set(sceneOf(s))
          }
        }
        render(useStore.getState())
        unsub = useStore.subscribe(render)

        m.on('click', (e: MapMouseEvent) => {
          const s = useStore.getState()
          if (!s.plotRing || !draw) return
          if (performance.now() - draw.lastFinishAt() < 400) return // the click that closed the polygon
          // Design step 5: a click on the building shows or hides its floor markers.
          if (s.output?.designs.length && !s.stepMesh && m.queryRenderedFeatures(e.point, { layers: ['design-floors'] }).length) { s.setFloorMarks(!s.floorMarks); return }
          const i = pickEdge(m, s.plotRing, e.point)
          if (i === null) return
          if (s.pickMode === 'road') { s.addRoadEdge(i); s.setPickMode('front') }
          else s.setFrontEdge(i)
        })
      })
    })

    return () => {
      cancelled = true
      unsub?.()
      envelope?.remove()
      draw?.stop()
      map?.remove()
      mapRef = null
    }
  }, [])

  return (
    <>
      <div ref={el} style={{ position: 'absolute', inset: 0 }} />
      {/* D11: the estimated-height treatment, explained on the map. */}
      <div className="map-legend" aria-label="Map legend">
        <div><span className="sw" aria-hidden="true" />height mapped</div>
        <div><span className="sw est" aria-hidden="true" />height estimated</div>
      </div>
    </>
  )
}
