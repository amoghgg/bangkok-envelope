// Walking skeleton (docs/PROMPTS.md P6): map, drawing, road edge + width,
// engine worker, floors, and a plain JSON dump of the checks.
// Agent 9 replaces the side panel with src/ui/.
import { useEffect, useRef, useState } from 'react'
import MapView, { camera } from './map/MapView'
import type { DrawControl } from './map/draw'
import { connectEngine, useStore } from './state/store'
import type { Use } from './state/engineClient'

const SUGGESTED_WIDTH = 8

export default function App() {
  const drawRef = useRef<DrawControl | null>(null)
  const [drawReady, setDrawReady] = useState(false)
  const [widthText, setWidthText] = useState('')

  const plotRing = useStore((s) => s.plotRing)
  const frontEdge = useStore((s) => s.frontEdge)
  const frontWidth = useStore((s) => s.frontWidth)
  const use = useStore((s) => s.use)
  const output = useStore((s) => s.output)
  const status = useStore((s) => s.status)
  const message = useStore((s) => s.message)
  const shownDesign = useStore((s) => s.shownDesign)
  const zoneNote = useStore((s) => s.zoneNote)
  const zone = useStore((s) => s.zone)
  const [isTop, setIsTop] = useState(true)

  useEffect(() => (drawReady ? camera.onPitch(setIsTop) : undefined), [drawReady])

  useEffect(() => connectEngine(), [])

  const applyWidth = (text: string) => {
    setWidthText(text)
    const w = Number(text)
    const ok = text.trim() !== '' && Number.isFinite(w) && w > 0
    useStore.getState().setFrontWidth(ok ? w : null)
    // Plot and road are set: show the result in 3D.
    if (ok && camera.isTop()) camera.tilt()
  }

  const design = output?.designs.find((d) => d.id === shownDesign)
  const step = !plotRing
    ? '1. Click "Draw plot", then click each corner on the map. Click the first corner again to close it.'
    : frontEdge === null
      ? '2. Click the edge of the plot that fronts the road. It turns red.'
      : frontWidth === null
        ? '3. Enter the road right-of-way width (full width between property lines).'
        : 'The yellow shape is your plot of land. Drag its corners (or the small mid-edge handles, to add a corner) to reshape it. Click another edge to change which side faces the road.'

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <aside style={{ width: 380, flexShrink: 0, overflowY: 'auto', padding: 12, boxSizing: 'border-box', borderRight: '1px solid #ccc' }}>
        <h1 style={{ fontSize: 18, margin: '0 0 8px' }}>Bangkok envelope (skeleton)</h1>
        <p>{step}</p>
        <p>
          <button type="button" disabled={!drawReady} onClick={() => {
              if (plotRing && !window.confirm('Start a new plot? This replaces the current one. To change it instead, drag its corners.')) return
              camera.top()
              drawRef.current?.startDrawing()
            }}>{plotRing ? 'New plot' : 'Draw plot'}</button>{' '}
          <button type="button" disabled={!drawReady || !plotRing} onClick={() => drawRef.current?.clear()}>Clear</button>
        </p>
        <p>
          <button type="button" disabled={!drawReady} onClick={() => (isTop ? camera.tilt() : camera.top())}>
            {isTop ? '3D view' : 'Top view'}
          </button>{' '}
          <button type="button" disabled={!drawReady} onClick={() => camera.demoArea()}>Go to demo area</button>
        </p>
        <p style={{ fontSize: 13, color: '#555' }}>
          Draw in the top view; the map tilts to 3D once the road width is set. Right-drag (or Ctrl-drag) rotates and tilts the camera; the plot itself stays flat on the ground.
        </p>
        {message && <p role="alert" style={{ color: '#b00020' }}>{message}</p>}
        {zoneNote && <p role="alert" style={{ color: '#b00020' }}>{zoneNote}</p>}
        {plotRing && zone && <p>Zone: {zone.id} (FAR {zone.far}, open space {zone.osr * 100}% of floor area)</p>}

        <p>Fronting edge: {frontEdge === null ? 'not chosen' : `edge ${frontEdge + 1}`}</p>
        <label>
          Road right-of-way width (m){' '}
          <input
            type="number"
            min={0}
            step={0.1}
            value={widthText}
            placeholder={`e.g. ${SUGGESTED_WIDTH}`}
            onChange={(e) => applyWidth(e.target.value)}
            style={{ width: 80 }}
          />
        </label>{' '}
        {frontWidth === null && (
          <button type="button" onClick={() => applyWidth(String(SUGGESTED_WIDTH))}>Use suggested {SUGGESTED_WIDTH} m</button>
        )}
        <p>
          <label>
            Use{' '}
            <select value={use} onChange={(e) => useStore.getState().setUse(e.target.value as Use)}>
              <option value="condo">condo</option>
              <option value="office">office</option>
              <option value="hotel">hotel</option>
            </select>
          </label>
        </p>
        <p>
          Engine: {status}
          {output ? `, request ${output.requestId}` : ''}
        </p>
        {output && output.designs.length > 1 && (
          <p>
            {output.designs.map((d) => (
              <button key={d.id} type="button" onClick={() => useStore.getState().setShownDesign(d.id)} disabled={d.id === shownDesign}>
                Design {d.id}
              </button>
            ))}
          </p>
        )}
        {design && <p>Design {design.id}: {design.goal}</p>}
        <pre style={{ fontSize: 11, whiteSpace: 'pre-wrap' }}>
          {output ? JSON.stringify(design?.checks ?? [], null, 2) : 'No result yet.'}
        </pre>
      </aside>
      <main style={{ position: 'relative', flex: 1 }}>
        <MapView
          onReady={(d) => {
            drawRef.current = d
            setDrawReady(true)
          }}
        />
      </main>
    </div>
  )
}
