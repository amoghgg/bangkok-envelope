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

export interface DrawCallbacks {
  /** A valid, normalised plot ring (open, counter-clockwise), or null when cleared. */
  /** kind: 'new' for a finished drawing, an example or a clear; 'edit' for a drag (S2). */
  onPlot(ring: LngLat[] | null, kind: 'new' | 'edit'): void
  /** Called once when a new polygon is closed. */
  onFinished?(): void
  /** A sentence explaining why the drawn or edited plot was refused; null clears it. */
  onReject(message: string | null): void
}

export interface DrawControl {
  startDrawing(): void
  /** Block 7: put a ready-made plot on the map, editable like a drawn one. */
  load(ring: LngLat[]): void
  clear(): void
  /** Pillar 3 (undo, the link): put a plot on the map, or none, without telling the store (it already has it). */
  show(ring: LngLat[] | null): void
  /** Pillar 3: true while a new polygon is being drawn. */
  isDrawing(): boolean
  /** Pillar 3 (Esc): stop drawing. Returns whether there was a plot when the drawing started. */
  cancelDrawing(): boolean
  /** performance.now() of the last finished polygon; the closing click must not pick an edge. */
  lastFinishAt(): number
  stop(): void
}

const SELF_X = 'This plot crosses itself. Redraw it so no two sides cross.'

function ringOf(f: GeoJSONStoreFeatures | undefined): LngLat[] | null {
  if (!f || f.geometry.type !== 'Polygon') return null
  return normaliseRing(f.geometry.coordinates[0] as LngLat[])
}

export function createDraw(map: MlMap, cb: DrawCallbacks): DrawControl {
  let plotId: string | number | null = null
  let finishedAt = -Infinity
  let hadPlot = false

  const polygon = new TerraDrawPolygonMode({
    styles: { fillColor: '#f2c94c', fillOpacity: 0.15, outlineColor: '#333333', outlineWidth: 2 },
    // Only judge the finished shape; the in-progress ring is not a plot yet.
    validation: (feature, ctx) => {
      if (String(ctx.updateType) !== 'finish') return { valid: true }
      const r = ValidateNotSelfIntersecting(feature)
      if (!r.valid) cb.onReject(SELF_X)
      return r
    },
  })

  const select = new TerraDrawSelectMode({
    // Faint fill so the design floors underneath stay readable.
    styles: { selectedPolygonColor: '#f2c94c', selectedPolygonFillOpacity: 0.05, selectedPolygonOutlineColor: '#333333', selectedPolygonOutlineWidth: 2 },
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

  const publish = (id: string | number, kind: 'new' | 'edit') => {
    const ring = ringOf(draw.getSnapshotFeature(id))
    if (!ring) return
    const v = validatePlotRing(ring)
    if (!v.ok) {
      cb.onReject(v.message)
      cb.onPlot(null, kind)
      return
    }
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

  return {
    startDrawing() {
      hadPlot = plotId !== null
      draw.clear()
      plotId = null
      cb.onPlot(null, 'new')
      cb.onReject(null)
      draw.setMode('polygon')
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
    isDrawing: () => draw.getMode() === 'polygon',
    cancelDrawing() {
      plotId = null
      draw.clear()
      draw.setMode('select')
      cb.onReject(null)
      const had = hadPlot
      hadPlot = false
      return had
    },
    lastFinishAt: () => finishedAt,
    stop() {
      draw.stop()
    },
  }
}
