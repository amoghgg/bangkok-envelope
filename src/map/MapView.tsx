// MapLibre map, plot drawing, road-edge picking and design floors.
// Layer order (docs/LLD.md section 7): base, ctx-buildings, plot-fill,
// front-edge, design-floors, then Terra Draw's own layers on top.
// Agent 7 takes over the 3D layers in src/map/layers.ts.
import { stepZoom, fitZoom, buildingFrame } from './frame'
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
// The 3D overlay (deck.gl, about half the script) loads once the map is up, not before the first screen (4 Dec 21:20).
import type { EnvelopeOverlay, Scene } from './envelopeLayer'
import { setGesture } from '../state/history'
import { CLICK_PX } from './drawGeom'
import { zoneOutline } from '../ui/intro'
import { IMAGERY } from '../ui/intro'

/** bangkok3.html (4 Dec): the prototype's map. Esri World Imagery under a plan map drawn from OpenFreeMap's
 *  vector tiles; the plan shows by default and the satellite photograph fades in from the toolbar. */
export function protoStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    light: { anchor: 'map', position: [1.4, 215, 38], intensity: 0.55, color: '#fff3df' },
    sources: {
      sat: { type: 'raster', tiles: [...IMAGERY.tiles], tileSize: 256, maxzoom: IMAGERY.maxzoom, attribution: IMAGERY.attribution },
      ofm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>' },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#E4E3DB' } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': -0.12, 'raster-contrast': 0.08, 'raster-fade-duration': 300, 'raster-opacity': 0 } },
      { id: 'b3d', type: 'fill-extrusion', source: 'ofm', 'source-layer': 'building', minzoom: 14.5, layout: { visibility: 'none' },
        paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 9], 0, '#f2f6fb', 60, '#dbe6f3', 200, '#c3d4ea'],
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 9], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0, 'fill-extrusion-vertical-gradient': true } },
      { id: 'v-water', type: 'fill', source: 'ofm', 'source-layer': 'water', paint: { 'fill-color': '#C5D6D8' } },
      { id: 'v-park', type: 'fill', source: 'ofm', 'source-layer': 'park', paint: { 'fill-color': '#CBE2CC' } },
      { id: 'v-green', type: 'fill', source: 'ofm', 'source-layer': 'landcover', paint: { 'fill-color': '#DCE6D6' } },
      { id: 'v-bldg', type: 'fill', source: 'ofm', 'source-layer': 'building', minzoom: 14, paint: { 'fill-color': '#D5D1C8', 'fill-outline-color': '#BDB9B1' } },
      { id: 'v-road', type: 'line', source: 'ofm', 'source-layer': 'transportation', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], '#FEFEFE', ['secondary', 'tertiary'], '#FBFAF7', '#F6F5F1'],
          'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 12, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 2, 0.6], 18, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 30, ['secondary', 'tertiary'], 20, 11]] } },
      { id: 'v-label', type: 'symbol', source: 'ofm', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': 12 },
        paint: { 'text-color': '#5E5B56', 'text-halo-color': '#F3F2EF', 'text-halo-width': 1.4 } },
    ],
  } as StyleSpecification
}

const PLAN_FILLS = ['v-water', 'v-park', 'v-green', 'v-bldg']
/** bangkok3.html: cross-fade between the plan map and the satellite photograph (1.3 s; at once under reduced motion).
 *  On the photograph the 3D buildings show, except those standing on the plot. */
function setBase(m: MlMap, sat: boolean) {
  if (sat) {
    let ids: (string | number)[] = []
    const ring = useStore.getState().plotRing
    try {
      if (ring) {
        const c = ring.map((q) => m.project(q)), xs = c.map((q) => q.x), ys = c.map((q) => q.y)
        ids = m.queryRenderedFeatures([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { layers: ['v-bldg'] }).map((f) => f.id).filter((v): v is string | number => v !== undefined && v !== null)
      }
    } catch { /* no buildings hidden */ }
    m.setFilter('b3d', ids.length ? ['!', ['in', ['id'], ['literal', ids]]] : null)
    m.setLayoutProperty('b3d', 'visibility', 'visible')
  }
  const apply = (a: number) => {
    m.setPaintProperty('sat', 'raster-opacity', a)
    m.setPaintProperty('b3d', 'fill-extrusion-opacity', 0.5 * a)
    for (const id of PLAN_FILLS) m.setPaintProperty(id, 'fill-opacity', 1 - a)
    m.setPaintProperty('v-road', 'line-opacity', 1 - a)
  }
  // Amogh (4 Dec, 19:45): on the photograph the road names stay (light text, dark halo), the plot outline turns white
  // and the road side yellow, so all three stay readable.
  m.setPaintProperty('v-label', 'text-color', sat ? '#FEFEFE' : '#5E5B56')
  m.setPaintProperty('v-label', 'text-halo-color', sat ? 'rgba(20,18,16,.85)' : '#F3F2EF')
  if (m.getLayer('plot-line')) m.setPaintProperty('plot-line', 'line-color', sat ? '#FEFEFE' : '#004E23')
  if (m.getLayer('front-edge')) m.setPaintProperty('front-edge', 'line-color', sat ? '#FFD23F' : '#E0A800')
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const t0 = performance.now(), ms = reduce ? 0 : 1300
  const frame = (now: number) => {
    const p = ms ? Math.min(1, (now - t0) / ms) : 1, q = p * p * (3 - 2 * p)
    apply(sat ? q : 1 - q)
    if (p < 1) requestAnimationFrame(frame)
    else if (!sat) m.setLayoutProperty('b3d', 'visibility', 'none')
  }
  requestAnimationFrame(frame)
}

maplibregl.setWorkerUrl(maplibreWorkerUrl)

const CENTER: [number, number] = [100.5735, 13.74] // Sukhumvit Soi 39
/** Where drawing starts after the opening: beside Soi Sukhumvit 35 (the prototype's street). */
export const SOI35: [number, number] = [100.57014, 13.7357]
const TILT = 55

/** Camera helpers: draw in a flat top view, look at results in 3D. */
let mapRef: MlMap | null = null
// BLOCKER guard (4 Dec): the plan map takes no drags, zooms or rotations while the opening plays over it.
let interactive = true
const HANDLERS = ['dragPan', 'scrollZoom', 'dragRotate', 'doubleClickZoom', 'touchZoomRotate', 'keyboard', 'boxZoom'] as const
function applyInteractive(m: MlMap) { for (const h of HANDLERS) { if (interactive) m[h].enable(); else m[h].disable() } }
let orbitRaf = 0
const orbitFns = new Set<(on: boolean) => void>()
// New plot (Amogh, 4 Dec 20:40): the old plot leaves at once with a transition, not abruptly. Its outline, road
// side, building and allowed space fade out while the building sinks; the caller then clears the plot and calls
// unvanish(), which puts the layers' own opacity back (they are empty by then).
const VANISH: [string, string][] = [['plot-fill', 'fill-opacity'], ['plot-line', 'line-opacity'], ['front-edge', 'line-opacity'], ['side-roads', 'line-opacity'], ['side-roads-flagged', 'line-opacity'], ['design-floors', 'fill-extrusion-opacity']]
let vanished: [string, string, unknown][] = []
// Paint properties by name (the typed API wants a literal key).
const paint = (m: MlMap) => m as unknown as { getPaintProperty(l: string, p: string): unknown; setPaintProperty(l: string, p: string, v: unknown): void }
let lastFloors: GeoJSON.GeoJSON | null = null
const overlayCanvases = (m: MlMap) => [...m.getContainer().querySelectorAll('canvas')].filter((c) => c !== m.getCanvas()) as HTMLElement[]
export const camera = {
  vanish(ms = 700): Promise<void> {
    const m = mapRef
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!m || reduce) return Promise.resolve()
    vanished = []
    // Terra Draw's own layers (the plot's handles and outline) fade with it.
    const td: [string, string][] = (m.getStyle().layers ?? []).filter((l) => l.id.startsWith('td-')).flatMap((l) => l.type === 'fill' ? [[l.id, 'fill-opacity']] : l.type === 'line' ? [[l.id, 'line-opacity']] : l.type === 'circle' ? [[l.id, 'circle-opacity'], [l.id, 'circle-stroke-opacity']] : []) as [string, string][]
    for (const [id, prop] of [...VANISH, ...td]) {
      if (!m.getLayer(id)) continue
      vanished.push([id, prop, paint(m).getPaintProperty(id, prop)])
      paint(m).setPaintProperty(id, `${prop}-transition`, { duration: ms, delay: 0 })
      paint(m).setPaintProperty(id, prop, 0)
    }
    for (const c of overlayCanvases(m)) { c.style.transition = `opacity ${ms}ms ease, transform ${ms}ms ease`; c.style.opacity = '0' }
    m.getContainer().classList.add('vanishing'); document.body.classList.add('plot-leaving')
    // The building sinks into the ground as it fades.
    const t0 = performance.now(), src = m.getSource('design-floors') as maplibregl.GeoJSONSource | undefined
    const feats = lastFloors && 'features' in lastFloors ? (lastFloors as GeoJSON.FeatureCollection).features : null
    if (src && feats?.length) {
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms), e = 1 - k * k
        src.setData({ type: 'FeatureCollection', features: feats.map((f) => ({ ...f, properties: { ...f.properties, b: (f.properties?.b ?? 0) * e, h: (f.properties?.h ?? 0) * e } })) })
        if (k < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }
    return new Promise((r) => window.setTimeout(r, ms))
  },
  unvanish() {
    const m = mapRef
    if (!m) return
    for (const [id, prop, v] of vanished) if (m.getLayer(id)) { paint(m).setPaintProperty(id, `${prop}-transition`, { duration: 0, delay: 0 }); paint(m).setPaintProperty(id, prop, v ?? (prop === 'fill-opacity' ? 0.35 : 1)) }
    vanished = []
    for (const c of overlayCanvases(m)) { c.style.transition = ''; c.style.opacity = '' }
    m.getContainer().classList.remove('vanishing'); document.body.classList.remove('plot-leaving')
  },
  setInteractive(on: boolean) { interactive = on; if (mapRef) applyInteractive(mapRef) },
  top() {
    mapRef?.easeTo({ pitch: 0, bearing: 0, padding: { ...(mapRef?.getPadding() ?? {}), top: 0 }, duration: 600 })
  },
  /** Design step 2: drawing starts in a flat top view, close enough that a lot fills a good part of the screen. */
  drawView(ms = 600) {
    if (!mapRef) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    mapRef.easeTo({ pitch: 0, bearing: 0, zoom: Math.max(mapRef.getZoom(), 18.3), padding: { ...mapRef.getPadding(), top: 0 }, duration: reduce ? 0 : ms, easing: (t) => t * t * (3 - 2 * t) })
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
    const left = 0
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
  frameBeside(ring: [number, number][], rightPx: number, leftPx = 60) {
    if (!mapRef) return
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1])
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    mapRef.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: { top: 110, bottom: 200, left: leftPx, right: rightPx }, maxZoom: 19, duration: reduce ? 0 : 500 })
  },
  /** bangkok3.html: the result view, the plot centred beside the panel, tilted 60 degrees; `turn` adds bearing slowly. */
  /** Item 9: during the build steps, the plot fills about a third of the free map area (left of the panel,
   *  above the caption card). */
  stepFrame(ms = 1400) {
    const g = plotGeo(); if (!mapRef || !g) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    // 19:34: the building framed with a third of its height above it, above the caption card, left of the panel.
    const c = mapRef.getContainer(), f = buildingFrame({ area: g.area, heightM: buildingTop(), pitch: 50, W: c.clientWidth, H: c.clientHeight, top: 92, bottom: 230, left: 16, right: 392, lat: g.c[1] })
    mapRef.easeTo({ center: g.c, zoom: Math.min(stepZoom(g.area, c.clientWidth - 392, c.clientHeight - 230, g.c[1]), f.zoom), pitch: 50, padding: { ...mapRef.getPadding(), top: f.padTop, bottom: f.padBottom }, duration: reduce ? 0 : ms })
  },
  home(ms = 1400, turn = 0) {
    const g = plotGeo(); if (!mapRef || !g) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    // 19:34: the result frames the building (a third of its height above it), not the taller green shape.
    const c = mapRef.getContainer(), right = Math.max(mapRef.getPadding().right || 0, 0)
    const f = buildingFrame({ area: g.area, heightM: buildingTop(), pitch: 60, W: c.clientWidth, H: c.clientHeight, top: 92, bottom: 200, left: 16, right: right + 16, lat: g.c[1] })
    mapRef.easeTo({ center: g.c, zoom: Math.min(Math.max(17.2, 19.2 - Math.log2(Math.sqrt(g.area) / 30)) + 0.6, f.zoom), pitch: 60, bearing: mapRef.getBearing() + turn, padding: { ...mapRef.getPadding(), top: f.padTop, bottom: f.padBottom }, duration: reduce ? 0 : ms })
  },
  /** bangkok3.html: where an i looks from: above, from the side, or tilted round the building. */
  look(kind: 'top' | 'side' | 'tilt' | 'close') {
    const g = plotGeo(); if (!mapRef || !g) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const z0 = Math.max(17.4, 19.5 - Math.log2(Math.sqrt(g.area) / 30)), b = mapRef.getBearing()
    // Tilted views fit the height too (4 Dec, 18:45); the view from above needs only the plot.
    const c0 = mapRef.getContainer(), fw = c0.clientWidth - (mapRef.getPadding().right || 0) - 32, fh = c0.clientHeight - 230
    const z = kind === 'top' ? z0 : Math.min(z0, fitZoom({ area: g.area, heightM: tallest(), pitch: kind === 'side' ? 74 : kind === 'tilt' ? 62 : 50, w: fw, h: fh, lat: g.c[1] }) + (kind === 'close' ? 0 : 0.2))
    const v = kind === 'top' ? { zoom: z, pitch: 0, bearing: b, duration: 1300 }
      : kind === 'side' ? { zoom: z - 0.2, pitch: 74, bearing: b + 60, duration: 1500 }
      : kind === 'tilt' ? { zoom: z, pitch: 62, bearing: b + 30, duration: 1400 }
      : { zoom: z + 0.7, pitch: 50, bearing: b - 30, duration: 1400 }
    mapRef.easeTo({ center: g.c, ...v, duration: reduce ? 0 : v.duration })
  },
  /** bangkok3.html: the open-ground i shows the plot in dark green. */
  plotTint(dark: boolean) {
    if (!mapRef?.getLayer('plot-fill')) return
    mapRef.setPaintProperty('plot-fill', 'fill-color', dark ? '#1E7F3A' : '#95D7A2')
    mapRef.setPaintProperty('plot-fill', 'fill-opacity', dark ? 0.55 : 0.35)
  },
  /** bangkok3.html: screen positions for the level buttons: the building's right-most corner and pixels per metre up. */
  levelAnchor(ll: [number, number]): { x: number; y: number; k: number } | null {
    if (!mapRef) return null
    const p = mapRef.project(ll), lat = mapRef.getCenter().lat
    const ppm = (512 * Math.pow(2, mapRef.getZoom())) / (40075016.686 * Math.cos((lat * Math.PI) / 180))
    return { x: p.x, y: p.y, k: ppm * Math.sin((mapRef.getPitch() * Math.PI) / 180) }
  },
  project(ll: [number, number]): { x: number; y: number } | null { return mapRef ? mapRef.project(ll) : null },
  onMove(fn: () => void) { const m = mapRef; if (!m) return () => {}; m.on('move', fn); return () => { m.off('move', fn) } },
  onPitch(fn: (top: boolean) => void) {
    if (!mapRef) return () => {}
    const m = mapRef
    const h = () => fn(m.getPitch() < 5)
    m.on('pitchend', h)
    return () => m.off('pitchend', h)
  },
}
/** The shown design's height in metres (the building only; 4 Dec 19:34), 0 with no design. */
function buildingTop(): number {
  const s = useStore.getState(), ds = s.output?.designs ?? []
  return (ds.find((d) => d.id === s.shownDesign) ?? ds[0])?.height ?? 0
}

/** The taller of the allowed space (the green shape) and the design shown, in metres; 0 with no result. */
function tallest(): number {
  const o = useStore.getState().output
  let top = 0
  const pos = o?.mesh?.positions
  if (pos) for (let j = 2; j < pos.length; j += 3) top = Math.max(top, pos[j])
  for (const d of o?.designs ?? []) top = Math.max(top, d.height)
  return top
}

function plotGeo(): { c: [number, number]; area: number } | null {
  const r = useStore.getState().plotRing
  if (!r || r.length < 3) return null
  const c: [number, number] = [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length]
  const k = Math.cos((c[1] * Math.PI) / 180) * 111320
  let a = 0
  for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += (p[0] * k) * (q[1] * 111320) - (q[0] * k) * (p[1] * 111320) }
  return { c, area: Math.abs(a) / 2 }
}
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }

function addOwnLayers(map: MlMap) {
  map.addSource('plot', { type: 'geojson', data: EMPTY })
  map.addSource('front-edge', { type: 'geojson', data: EMPTY })
  map.addSource('side-roads', { type: 'geojson', data: EMPTY })
  map.addSource('design-floors', { type: 'geojson', data: EMPTY })
  // Design step 3: outside ย.10 the zone is outlined, dashed: approximate (third-party extraction, no licence).
  map.addSource('zone-y10', { type: 'geojson', data: { type: 'FeatureCollection', features: zoneOutline().features } })
  map.addLayer({ id: 'zone-y10', type: 'line', source: 'zone-y10', layout: { visibility: 'none' }, paint: { 'line-color': '#946200', 'line-width': 2.5, 'line-dasharray': [3, 2] } })
  map.addLayer({ id: 'plot-fill', type: 'fill', source: 'plot', paint: { 'fill-color': '#95D7A2', 'fill-opacity': 0.35 } })
  map.addLayer({ id: 'plot-line', type: 'line', source: 'plot', paint: { 'line-color': '#004E23', 'line-width': 3, 'line-dasharray': [3, 1.5] } })
  map.addLayer({ id: 'front-edge', type: 'line', source: 'front-edge', paint: { 'line-color': '#E0A800', 'line-width': 6 } }) // the road side, yellow on both maps (outside review 19)
  // Decision 1: other marked road edges (solid dark red) and edges the map shows a road near (dashed amber).
  map.addLayer({ id: 'side-roads', type: 'line', source: 'side-roads', filter: ['==', ['get', 'kind'], 'marked'], paint: { 'line-color': '#7a0012', 'line-width': 5 } })
  map.addLayer({ id: 'side-roads-flagged', type: 'line', source: 'side-roads', filter: ['==', ['get', 'kind'], 'flagged'], paint: { 'line-color': '#c77700', 'line-width': 5, 'line-dasharray': [1.5, 1] } })
  map.addLayer({
    id: 'design-floors',
    type: 'fill-extrusion',
    source: 'design-floors',
    paint: {
      'fill-extrusion-color': ['get', 'color'],
      'fill-extrusion-base': ['get', 'b'],
      'fill-extrusion-height': ['get', 'h'],
      'fill-extrusion-opacity': 1,
    },
  })
}

function setData(map: MlMap, id: string, data: GeoJSON.GeoJSON) {
  const s = map.getSource(id) as maplibregl.GeoJSONSource | undefined
  s?.setData(data)
}

/** A ring moved in towards its centre by about `d` metres (the prototype's inset; display only). */
function insetRing(r: [number, number][], d: number): [number, number][] {
  const c = r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0])
  let a = 0
  for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1] }
  const k = Math.max(0.2, 1 - d / (Math.sqrt(Math.abs(a) / 2) / 2))
  return r.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k])
}

/** bangkok3.html: each floor a white slab and a band of glass (the ground floor darker, the picked floor green),
 *  a roof slab and the lift core above. Every ring is the engine's floor, clipped to its footprint. */
function floorsGeoJSON(s: AppState): GeoJSON.FeatureCollection {
  if (!s.output || !s.plotRing || s.shownDesign === 'none') return EMPTY
  const d = s.output.designs.find((x) => x.id === s.shownDesign)
  if (!d) return EMPTY
  // Guard: a design is only drawn clipped to the buildable footprint the same engine returned.
  const fp = s.output.footprint
  if (!fp || fp.length < 3) return EMPTY
  const origin = s.output.origin
  const close = (r: [number, number][]) => [...r, r[0]]
  const ll = (r: [number, number][]) => { const x = toLngLat(r, origin); return [...x, x[0]] }
  const features: GeoJSON.Feature[] = []
  const add = (ring: [number, number][], base: number, b: number, h: number, color: string, floor: number) =>
    features.push({ type: 'Feature', properties: { design: d.id, floor, base, b, h, color }, geometry: { type: 'Polygon', coordinates: [ll(ring)] } })
  let roof: { ring: [number, number][]; z: number } | null = null
  d.floors.forEach((f, k) => {
    let clipped: [number, number][][][] = []
    try { clipped = polygonClipping.intersection([close(f.ring)], [close(fp)]) as [number, number][][][] } catch { return }
    for (const poly of clipped) {
      const r = poly[0].slice(0, -1) as [number, number][]
      add(r, f.z0, f.z0, f.z0 + 0.35, '#ffffff', k + 1)
      add(insetRing(r, 0.4), f.z0, f.z0 + 0.35, f.z1, s.hiFloor === k ? '#1E7F3A' : k === 0 ? '#5d6b7e' : k % 2 ? '#6fb9e6' : '#8ccdf2', k + 1)
      if (k === d.floors.length - 1) roof = { ring: r, z: f.z1 }
    }
  })
  const top = roof as { ring: [number, number][]; z: number } | null
  if (top) {
    add(top.ring, top.z, top.z, top.z + 0.4, '#f4f6f9', d.floors.length + 1)
    if (d.height > top.z + 0.5) add(insetRing(top.ring, Math.sqrt(Math.abs(d.gfa / d.floors.length)) * 0.41), top.z, top.z + 0.4, d.height, '#d5dbe3', d.floors.length + 1)
  }
  return { type: 'FeatureCollection', features }
}

/** The 3D scene for the deck.gl overlay: the allowed space (display only). */
function sceneOf(s: AppState): Scene {
  return {
    mesh: s.stepMesh ?? s.output?.mesh ?? null,
    origin: s.output?.origin ?? null,
    showSpace: true,
    strong: !!s.stepMesh,
    flat: s.flatSpace,
    floorHeight: s.floorHeight,
    overrun: null,
    labels: [],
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

    Promise.resolve(protoStyle()).then((style) => {
      if (cancelled || !el.current) return
      const m = new maplibregl.Map({
        container: el.current,
        style,
        center: SOI35,
        zoom: 18.3,
        pitch: 0,
        maxPitch: 75,
        // Design step 1: credits collapsed by default (the i button opens them).
        attributionControl: { compact: true },
        // Design step 2: a press that moves less than 4 px is a click, so drawing never pans by accident.
        clickTolerance: CLICK_PX,
        // Phones at 2.6–3x density draw 2x: sharp, and far less work per frame (4 Dec 21:20).
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      })
      map = m
      mapRef = m
      applyInteractive(m)
      m.once('load', () => el.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
      // ?debug exposes the map for the scripted browser checks (docs/night).
      const debug = new URLSearchParams(location.search).has('debug')
      if (debug) Object.assign(window as unknown as Record<string, unknown>, { __map: m, __store: useStore })
      m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right')
      // The plan tiles failing leaves a blank map: say so.
      let tileErrors = 0
      m.on('error', (e) => { if (/ofm|openfreemap/i.test(String((e as { sourceId?: string }).sourceId ?? '') + String(e.error?.message ?? '')) && ++tileErrors === 3) useStore.getState().setMessage(MAP_TILES_FAILED) })

      m.on('load', () => {
        if (cancelled) return
        addOwnLayers(m)
        draw = createDraw(m, {
          onPlot: (ring, kind) => useStore.getState().setPlot(ring, kind),
          onReject: (msg) => useStore.getState().setMessage(msg),
          // Item 5 (19:45): when the plot closes, the map switches to the satellite photograph (the toolbar switches back).
          onFinished: () => { camera.top(); useStore.getState().setSatellite(true) },
          onGesture: (on) => setGesture(on),
          onDrawingState: (s) => window.dispatchEvent(new CustomEvent('drawing-state', { detail: s })),
        })
        // Keep the fronting-edge highlight above Terra Draw's outline.
        m.moveLayer('front-edge')
        readyRef.current(draw)
        let lastScene: Scene | null = null
        const loadOverlay = () => import('./envelopeLayer').then(({ createEnvelopeOverlay }) => {
          if (cancelled || envelope) return
          envelope = createEnvelopeOverlay(m)
          if (lastScene) envelope.set(lastScene)
        })
        void loadOverlay()

        const render = (s: AppState, p?: AppState) => {
          if (!p || s.plot !== p.plot) setData(m, 'plot', s.plot ? { type: 'Feature', properties: {}, geometry: s.plot } : EMPTY)
          if (!p || s.plotRing !== p.plotRing || s.frontEdges !== p.frontEdges) setData(m, 'front-edge', frontGeoJSON(s))
          if (!p || s.zoneNote !== p.zoneNote) m.setLayoutProperty('zone-y10', 'visibility', s.zoneNote ? 'visible' : 'none')
          if (!p || s.plotRing !== p.plotRing || s.frontEdges !== p.frontEdges || s.sideRoads !== p.sideRoads || s.mapRoadEdges !== p.mapRoadEdges || s.clearedEdges !== p.clearedEdges) setData(m, 'side-roads', sideRoadsGeoJSON(s))
          if (s.plotRing && (!p || s.plotRing !== p.plotRing)) {
            const ring = s.plotRing
            // Pillar 1c: below zoom 15 the tiles leave out small sois, so the check waits for street level.
            let tries = 0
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
              // Amogh (4 Dec, 19:34): a first check can run before the street tiles of the new view are in (the camera
              // moves when the plot closes), find nothing, and say "No road found" beside a soi. With nothing found,
              // look again when the map is next idle (up to 3 times) before saying so.
              if (!r.edges.length && tries < 3) { tries++; st.setRoadCheckPending(true); window.setTimeout(() => { m.once('idle', run); m.triggerRepaint() }, 400); return }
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
          if (!p || s.output !== p.output || s.shownDesign !== p.shownDesign || s.plotRing !== p.plotRing || s.stepMesh !== p.stepMesh || s.hiFloor !== p.hiFloor) {
            const fl = s.stepMesh ? EMPTY : floorsGeoJSON(s)
            setData(m, 'design-floors', fl); lastFloors = fl
          }
          if (p && s.satellite !== p.satellite) setBase(m, s.satellite)
          if (!p || s.output !== p.output || s.stepMesh !== p.stepMesh || s.flatSpace !== p.flatSpace) {
            lastScene = sceneOf(s); envelope?.set(lastScene)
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
    </>
  )
}
