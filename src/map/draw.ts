// Terra Draw wiring: one plot polygon, drawn then edited.
// APIs used (terra-draw 1.40.0, terra-draw-maplibre-gl-adapter 1.5.0):
//   new TerraDraw({ adapter, modes }), draw.start(), draw.setMode(),
//   draw.on('finish' | 'change'), draw.getSnapshotFeature(), draw.removeFeatures(),
//   draw.selectFeature(), draw.clear(), draw.stop();
//   TerraDrawPolygonMode({ validation }), TerraDrawSelectMode({ flags }),
//   ValidateNotSelfIntersecting, new TerraDrawMapLibreGLAdapter({ map }).
import type { Map as MlMap } from 'maplibre-gl'
import {
  TerraDraw,
  TerraDrawPolygonMode,
  TerraDrawSelectMode,
  ValidateNotSelfIntersecting,
  type GeoJSONStoreFeatures,
} from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'
import { normaliseRing, validatePlotRing } from '../state/geom'
import type { LngLat } from '../state/localFrame'
import { CLICK_PX, CLOSE_PX, GRAB_PX, CROSS_MESSAGE, CLOSE_CROSS_MESSAGE, addCrosses, closeCrosses, closesAt, drawingCaption, drawingHint, pxDist } from './drawGeom'
import { inTextField } from '../ui/keys'

export interface DrawCallbacks {
  /** A valid, normalised plot ring (open, counter-clockwise), or null when cleared. */
  /** kind: 'new' for a finished drawing, an example or a clear; 'edit' for a drag (S2). */
  onPlot(ring: LngLat[] | null, kind: 'new' | 'edit'): void
  /** Called once when a new polygon is closed. */
  onFinished?(): void
  /** Design step 2: a press on the plot starts (true) or ends (false) one drag: one undo step. */
  onGesture?(on: boolean): void
  /** Design step 2: the drawing's one hint line and caption changed (null when not drawing). */
  onDrawingState?(s: { hint: string; caption: string | null; message: string | null; points?: number } | null): void
  /** A sentence explaining why the drawn or edited plot was refused; null clears it. */
  onReject(message: string | null): void
}

export interface DrawControl {
  /** `why`: a reason shown beside the drawing from the start (a crossing shape, 4 Dec 19:15). */
  startDrawing(why?: string): void
  /** Block 7: put a ready-made plot on the map, editable like a drawn one. */
  load(ring: LngLat[]): void
  clear(): void
  /** Pillar 3 (undo, the link): put a plot on the map, or none, without telling the store (it already has it). */
  show(ring: LngLat[] | null): void
  /** BLOCKER guard (4 Dec): the closed plot shape on the map, whether or not the store has it. */
  shape(): LngLat[] | null
  /** BLOCKER guard: make a closed shape the store does not have the plot ('adopted'), or remove it when it is not a
   *  valid plot ('cleared'); 'none' when there is no shape. */
  adopt(): 'adopted' | 'cleared' | 'crossed' | 'none'
  /** Pillar 3: true while a new polygon is being drawn. */
  isDrawing(): boolean
  /** Pillar 3 (Esc): stop drawing. Returns whether there was a plot when the drawing started. */
  cancelDrawing(): boolean
  /** performance.now() of the last finished polygon; the closing click must not pick an edge. */
  lastFinishAt(): number
  /** Design step 2: undo and redo inside a drawing. undoPoint removes the last point (as Backspace). */
  undoPoint(): boolean
  /** Puts back a point removed by undo, or closes again a plot reopened by undo. */
  redoPoint(): boolean
  /** Undo right after closing: reopen the drawing at its last point. */
  reopen(): boolean
  /** True while the last change was closing a drawn plot (so undo reopens it). */
  canReopen(): boolean
  forgetReopen(): void
  /** Called when a drawing closes into a plot. */
  onClosed(fn: () => void): () => void
  stop(): void
}

/** Amogh (4 Dec, 19:15): a plot whose sides cross is never dropped silently; this is said where it is drawn. */
export const SELF_X = 'The sides of this plot cross each other. Draw it again so no two sides cross.'

function ringOf(f: GeoJSONStoreFeatures | undefined): LngLat[] | null {
  if (!f || f.geometry.type !== 'Polygon') return null
  return normaliseRing(f.geometry.coordinates[0] as LngLat[])
}

/** Design step 2 (4 Dec): the drawing itself, on the map's own layers, so every distance is ours: a click
 *  closes only within CLOSE_PX of the first point (which grows and fills when in range), a press that moves
 *  CLICK_PX or more is a drag (the map's clickTolerance), the line follows the cursor with no snapping. */
function createDrawer(map: MlMap, o: { onClose(ring: LngLat[]): void; onState(s: { hint: string; caption: string | null; message: string | null; points?: number } | null): void }) {
  let active = false
  let pts: LngLat[] = []
  let redo: LngLat[] = []
  let cursor: LngLat | null = null
  let inRange = false
  let message: string | null = null
  const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }
  const ensure = () => {
    if (map.getSource('drawing')) return
    map.addSource('drawing', { type: 'geojson', data: EMPTY })
    map.addLayer({ id: 'drawing-fill', type: 'fill', source: 'drawing', filter: ['==', ['get', 'k'], 'fill'], paint: { 'fill-color': '#95D7A2', 'fill-opacity': 0 } })
    map.addLayer({ id: 'drawing-line', type: 'line', source: 'drawing', filter: ['==', ['get', 'k'], 'line'], paint: { 'line-color': '#004E23', 'line-width': 3 } })
    map.addLayer({ id: 'drawing-rubber', type: 'line', source: 'drawing', filter: ['==', ['get', 'k'], 'rubber'], paint: { 'line-color': '#004E23', 'line-width': 3 } })
    map.addLayer({ id: 'drawing-pts', type: 'circle', source: 'drawing', filter: ['==', ['get', 'k'], 'pt'], paint: {
      // bangkok3.html: white points ringed in green; the first grows when a click would close the plot.
      'circle-radius': ['case', ['all', ['get', 'first'], ['get', 'hot']], 12, ['get', 'first'], 7, 5],
      'circle-color': '#FEFEFE',
      'circle-stroke-color': '#004E23',
      'circle-stroke-width': 2.5,
    } })
  }
  const render = () => {
    ensure()
    const fs: GeoJSON.Feature[] = []
    if (active && pts.length) {
      if (pts.length >= 2) fs.push({ type: 'Feature', properties: { k: 'line' }, geometry: { type: 'LineString', coordinates: pts } })
      if (cursor) {
        const end = inRange ? pts[0] : cursor
        fs.push({ type: 'Feature', properties: { k: 'rubber' }, geometry: { type: 'LineString', coordinates: [pts[pts.length - 1], end] } })
        if (pts.length >= 2) fs.push({ type: 'Feature', properties: { k: 'fill' }, geometry: { type: 'Polygon', coordinates: [[...pts, end, pts[0]]] } })
      }
      pts.forEach((p, i) => fs.push({ type: 'Feature', properties: { k: 'pt', first: i === 0, hot: i === 0 && inRange }, geometry: { type: 'Point', coordinates: p } }))
    }
    ;(map.getSource('drawing') as import('maplibre-gl').GeoJSONSource).setData({ type: 'FeatureCollection', features: fs })
    map.getCanvas().style.cursor = active ? (inRange ? 'pointer' : 'crosshair') : ''
    o.onState(active ? { hint: drawingHint(pts.length), caption: inRange ? 'Click to close the plot' : drawingCaption(pts, cursor), message, points: pts.length } : null)
  }
  const px = (p: LngLat) => map.project(p)
  const close = (): boolean => {
    if (!active || pts.length < 3) return false
    if (closeCrosses(pts)) { message = CLOSE_CROSS_MESSAGE; render(); return false }
    // The whole outline, not only the closing side: a crossing plot keeps the drawing open, with the reason.
    { const v = validatePlotRing(pts); if (!v.ok && v.code === 'plot-self-intersecting') { message = SELF_X; render(); return false } }
    const ring = pts.slice()
    active = false; pts = []; redo = []; cursor = null; inRange = false; message = null
    map.doubleClickZoom.enable()
    render()
    o.onClose(ring)
    return true
  }
  const add = (p: LngLat): boolean => {
    if (addCrosses(pts, p)) { message = CROSS_MESSAGE; render(); return false }
    pts.push(p); redo = []; message = null; render(); return true
  }
  map.on('click', (e) => {
    if (!active) return
    const at = e.point
    if (closesAt(pts.length, pts.length ? px(pts[0]) : null, at)) { close(); return }
    // The second click of a double-click lands on the point the first one made: not a new point.
    if (pts.length && pxDist(px(pts[pts.length - 1]), at) < CLICK_PX) return
    // Terra Draw accepts at most 9 decimals; 8 is about 1 mm.
    add([Math.round(e.lngLat.lng * 1e8) / 1e8, Math.round(e.lngLat.lat * 1e8) / 1e8])
  })
  map.on('dblclick', (e) => {
    if (!active) return
    e.preventDefault()
    if (pts.length >= 3) close()
  })
  map.on('mousemove', (e) => {
    if (!active) return
    cursor = [e.lngLat.lng, e.lngLat.lat]
    inRange = closesAt(pts.length, pts.length ? px(pts[0]) : null, e.point)
    render()
  })
  map.on('move', () => { if (active) render() })
  const onKey = (e: KeyboardEvent) => {
    if (!active || inTextField(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Enter') { if (close()) e.preventDefault() }
    else if (e.key === 'Backspace') { e.preventDefault(); removeLast() }
  }
  window.addEventListener('keydown', onKey)
  const removeLast = (): boolean => {
    if (!active || !pts.length) return false
    redo.push(pts.pop()!); message = null; render(); return true
  }
  return {
    get active() { return active },
    get count() { return pts.length },
    start(from: LngLat[] = [], why: string | null = null) {
      active = true; pts = from.slice(); redo = []; cursor = null; inRange = false; message = why
      map.doubleClickZoom.disable()
      render()
    },
    cancel() {
      active = false; pts = []; redo = []; cursor = null; inRange = false; message = null
      map.doubleClickZoom.enable()
      render()
    },
    removeLast,
    putBack(): boolean {
      if (!active || !redo.length) return false
      pts.push(redo.pop()!); message = null; render(); return true
    },
    close,
    dispose() { window.removeEventListener('keydown', onKey) },
  }
}

export function createDraw(map: MlMap, cb: DrawCallbacks): DrawControl {
  let plotId: string | number | null = null
  let finishedAt = -Infinity
  let hadPlot = false
  let lastGood: LngLat[] | null = null

  // Kept registered so plots added with properties.mode 'polygon' validate; the drawing itself is createDrawer.
  const polygon = new TerraDrawPolygonMode({
    pointerDistance: CLOSE_PX,
    styles: { fillColor: '#f2c94c', fillOpacity: 0.15, outlineColor: '#333333', outlineWidth: 2 },
    // Only judge the finished shape; the in-progress ring is not a plot yet.
    validation: (feature, ctx) => {
      if (String(ctx.updateType) !== 'finish') return { valid: true }
      const r = ValidateNotSelfIntersecting(feature)
      if (!r.valid) cb.onReject(SELF_X)
      return r
    },
  })

  // Design step 2: a corner is grabbed only within 10 px on a mouse, 22 px on touch; the nearest wins.
  const coarse = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
  const select = new TerraDrawSelectMode({
    pointerDistance: coarse ? GRAB_PX.touch : GRAB_PX.mouse,
    cursors: { pointerOver: 'crosshair', pointerOverFeature: 'crosshair', pointerOverCoordinate: 'grab', dragStart: 'grabbing', dragEnd: 'grab', insertMidpoint: 'copy' },
    // Faint fill so the design floors underneath stay readable.
    // bangkok3.html: the plot's own fill and dashed outline are drawn underneath; Terra Draw adds only the corners.
    styles: { selectedPolygonColor: '#95D7A2', selectedPolygonFillOpacity: 0, selectedPolygonOutlineColor: '#004E23', selectedPolygonOutlineWidth: 0, selectionPointColor: '#FEFEFE', selectionPointOutlineColor: '#004E23', selectionPointOutlineWidth: 2.5, selectionPointWidth: 5, midPointColor: '#FEFEFE', midPointOutlineColor: '#004E23', midPointOutlineWidth: 1.5, midPointWidth: 3 },
    flags: {
      polygon: {
        feature: {
          draggable: true,
          selfIntersectable: false,
          validation: (feature) => {
            const r = ValidateNotSelfIntersecting(feature)
            if (!r.valid) cb.onReject(SELF_X)
            return r
          },
          coordinates: { draggable: true, midpoints: true, deletable: true },
        },
      },
    },
  })

  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [polygon, select],
  })
  draw.start()
  let lastClosed: LngLat[] | null = null
  let reopenable = false
  let reopened = false
  const closedFns = new Set<() => void>()
  const putPlot = (ring: LngLat[]): string | number | null => {
    draw.clear()
    draw.setMode('select')
    const [r] = draw.addFeatures([{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] }, properties: { mode: 'polygon' } }] as GeoJSONStoreFeatures[])
    if (!r?.valid || r.id === undefined) return null
    return r.id
  }
  const drawer = createDrawer(map, {
    onState: (s) => cb.onDrawingState?.(s),
    onClose: (ring) => {
      finishedAt = performance.now()
      lastClosed = ring
      const id = putPlot(ring)
      if (id === null) { cb.onReject('The plot could not be closed here. Try again.'); return }
      plotId = id
      draw.selectFeature(id)
      publish(id, 'new')
      reopenable = true
      reopened = false
      cb.onFinished?.()
      closedFns.forEach((f) => f())
    },
  })
  // A press on the plot (not while drawing) is one gesture: one undo step however long the drag.
  const canvas = map.getCanvasContainer()
  const down = () => { if (!drawer.active && plotId !== null) cb.onGesture?.(true) }
  const up = () => cb.onGesture?.(false)
  canvas.addEventListener('pointerdown', down, true)
  window.addEventListener('pointerup', up, true)
  // ?debug: the browser tests read the drawing in progress (e2e/drawing.mjs).
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug')) {
    (window as unknown as { __drawing: unknown }).__drawing = { active: () => drawer.active, points: () => drawer.count, canReopen: () => reopenable && !drawer.active,
      // e2e/routes.mjs: a closed shape the store does not know about (the BLOCKER state, forced).
      orphan: (ring: LngLat[]) => { putPlot(ring) } }
  }

  const publish = (id: string | number, kind: 'new' | 'edit') => {
    const ring = ringOf(draw.getSnapshotFeature(id))
    if (!ring) return
    const v = validatePlotRing(ring)
    // A drag that makes the sides cross puts the last good outline back and says why (never "No plot yet").
    if (!v.ok && kind === 'edit' && lastGood) {
      const back = putPlot(lastGood)
      if (back !== null) { plotId = back; draw.selectFeature(back); cb.onReject(v.message); cb.onPlot(lastGood, 'edit'); return }
    }
    if (!v.ok) {
      cb.onReject(v.message)
      cb.onPlot(null, kind)
      return
    }
    lastGood = ring
    cb.onReject(null)
    cb.onPlot(ring, kind)
  }

  draw.on('finish', (id, ctx) => {
    if (ctx.mode === 'polygon') {
      finishedAt = performance.now()
      // One plot only: drop any earlier one.
      const others = draw.getSnapshot().map((f) => f.id!).filter((x) => x !== id)
      if (others.length) draw.removeFeatures(others)
      plotId = id
      draw.setMode('select')
      draw.selectFeature(id)
      cb.onFinished?.()
    }
    if (id === plotId) publish(id, ctx.mode === 'polygon' ? 'new' : 'edit')
  })

  draw.on('change', (ids, type) => {
    if (plotId === null || !ids.includes(plotId)) return
    if (type === 'delete') {
      plotId = null
      cb.onPlot(null, 'new')
      return
    }
    // Live updates while dragging a vertex; the store throttles compute to one per frame.
    if (draw.getMode() === 'select' && type === 'update') publish(plotId, 'edit')
  })

  const polygonOnMap = () => draw.getSnapshot().find((f) => f.geometry.type === 'Polygon' && (f.properties as { mode?: string })?.mode === 'polygon')
  return {
    shape() {
      return drawer.active ? null : ringOf(polygonOnMap())
    },
    adopt() {
      if (drawer.active) return 'none'
      const f = polygonOnMap()
      if (!f || f.id === undefined) return 'none'
      const ring = ringOf(f)
      if (!ring || !validatePlotRing(ring).ok) { draw.clear(); draw.setMode('select'); plotId = null; return ring && validatePlotRing(ring).ok === false && (validatePlotRing(ring) as { code: string }).code === 'plot-self-intersecting' ? 'crossed' : 'cleared' }
      plotId = f.id
      draw.setMode('select')
      draw.selectFeature(f.id)
      cb.onReject(null)
      cb.onPlot(ring, 'new')
      return 'adopted'
    },
    startDrawing(why?: string) {
      hadPlot = plotId !== null
      plotId = null
      draw.clear()
      draw.setMode('select')
      reopenable = false
      cb.onPlot(null, 'new')
      cb.onReject(null)
      drawer.start([], why ?? null)
    },
    clear() {
      draw.clear()
      plotId = null
      cb.onPlot(null, 'new')
      cb.onReject(null)
      draw.setMode('select')
    },
    load(ring) {
      draw.clear()
      plotId = null
      draw.setMode('select')
      const [r] = draw.addFeatures([{
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
        properties: { mode: 'polygon' },
      }] as GeoJSONStoreFeatures[])
      if (!r || !r.valid || r.id === undefined) { cb.onReject('The example plot could not be loaded.'); return }
      plotId = r.id
      draw.selectFeature(r.id)
      cb.onReject(null)
      publish(r.id, 'new')
    },
    show(ring) {
      plotId = null // first, so the clear below is not reported as the user deleting the plot
      draw.clear()
      draw.setMode('select')
      if (!ring) return
      const [r] = draw.addFeatures([{
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
        properties: { mode: 'polygon' },
      }] as GeoJSONStoreFeatures[])
      if (!r?.valid || r.id === undefined) return
      draw.selectFeature(r.id) // before plotId is set, so the selection is not published as an edit
      plotId = r.id
    },
    isDrawing: () => drawer.active,
    cancelDrawing() {
      drawer.cancel()
      reopened = false
      plotId = null
      draw.clear()
      draw.setMode('select')
      cb.onReject(null)
      const had = hadPlot
      hadPlot = false
      return had
    },
    lastFinishAt: () => finishedAt,
    undoPoint: () => drawer.removeLast(),
    redoPoint() {
      if (drawer.putBack()) return true
      if (reopened && drawer.active) return drawer.close()
      return false
    },
    reopen() {
      if (!reopenable || !lastClosed) return false
      reopenable = false
      plotId = null // first, so clearing the plot is not reported as the user deleting it
      draw.clear()
      draw.setMode('select')
      drawer.start(lastClosed)
      reopened = true
      return true
    },
    canReopen: () => reopenable && !drawer.active,
    forgetReopen() { reopenable = false },
    onClosed(fn) { closedFns.add(fn); return () => { closedFns.delete(fn) } },
    stop() {
      drawer.dispose()
      canvas.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointerup', up, true)
      draw.stop()
    },
  }
}
