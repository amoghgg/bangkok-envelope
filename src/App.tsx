// Walking skeleton (docs/PROMPTS.md P6): map, drawing, road edge + width,
// engine worker, floors, and a plain JSON dump of the checks.
// Agent 9 replaces the side panel with src/ui/.
import { useEffect, useRef, useState } from 'react'
import MapView, { camera } from './map/MapView'
import type { DrawControl } from './map/draw'
import { connectEngine, useStore } from './state/store'
import { areaText } from './ui/format'
import { ChecksTable, RulesList, errorSentence, AssumptionsNote, DisqualifiedNote } from './ui/Result'
import type { Use } from './state/engineClient'

const SUGGESTED_WIDTH = 8
/** Shown on every result until Amogh says the independent review is done (turned back on 3 Dec). */
const UNDER_REVIEW = true

export default function App() {
  const drawRef = useRef<DrawControl | null>(null)
  const [drawReady, setDrawReady] = useState(false)
  const [widthText, setWidthText] = useState('')

  const plotRing = useStore((s) => s.plotRing)
  const frontEdge = useStore((s) => s.frontEdge)
  const frontEdges = useStore((s) => s.frontEdges)
  const frontWidth = useStore((s) => s.frontWidth)
  const use = useStore((s) => s.use)
  const output = useStore((s) => s.output)
  const status = useStore((s) => s.status)
  const message = useStore((s) => s.message)
  const shownDesign = useStore((s) => s.shownDesign)
  const zoneNote = useStore((s) => s.zoneNote)
  const floorHeight = useStore((s) => s.floorHeight)
  const showEnvelope = useStore((s) => s.showEnvelope)
  const avgFlatSize = useStore((s) => s.avgFlatSize)
  const overrun = useStore((s) => s.overrun)
  const zone = useStore((s) => s.zone)
  const [isTop, setIsTop] = useState(true)

  useEffect(() => (drawReady ? camera.onPitch(setIsTop) : undefined), [drawReady])

  useEffect(() => connectEngine(), [])

  const applyWidth = (text: string) => {
    setWidthText(text)
    const w = Number(text)
    const ok = text.trim() !== '' && Number.isFinite(w) && w > 0
    useStore.getState().setFrontWidth(ok ? w : null)
  }

  // Tilt to 3D once, when the first real result with a design arrives.
  const hasResult = !!output && output.designs.length > 0
  const tilted = useRef(false)
  useEffect(() => {
    if (!hasResult) tilted.current = false
    else if (!tilted.current) {
      tilted.current = true
      if (camera.isTop()) camera.tilt()
    }
  }, [hasResult])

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
        <h1 style={{ fontSize: 18, margin: '0 0 8px' }}>Bangkok envelope</h1>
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
          <button type="button" disabled={!drawReady || (isTop && !hasResult)} title={hasResult ? '' : 'Available once there is a result to show'} onClick={() => (isTop ? camera.tilt() : camera.top())}>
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

        <p>Road frontage: {frontEdge === null ? 'not chosen' : frontEdges.length > 1 ? `edges ${frontEdges.map((e) => e + 1).join(', ')} (near-straight, grouped)` : `edge ${frontEdge + 1}`}</p>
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
            </select>
          </label>
        </p>
        {use === 'condo' && (
          <p>
            <label>
              Average flat size (m2){' '}
              <input type="number" min={1} step={1} placeholder="not given" value={avgFlatSize ?? ''} style={{ width: 80 }}
                onChange={(e) => useStore.getState().setAvgFlatSize(e.target.value === '' ? null : Number(e.target.value))} />
            </label>
            <br />
            <small>
              Each design counts its own flats: its flat floor area divided by this size, rounded up. Parking is 1 space
              per flat of 60 m2 or more; every flat is counted, so parking is never understated. Leave it empty and
              parking and the EIA flag stay "needs review".
            </small>
          </p>
        )}
        <p>
          <label>
            Floor-to-floor (m){' '}
            <input type="number" min={2.5} max={6} step={0.1} value={floorHeight} style={{ width: 60 }}
              onChange={(e) => { const v = Number(e.target.value); if (v >= 2.5 && v <= 6) useStore.getState().setFloorHeight(v) }} />
          </label>{' '}
          <label>
            Lift overrun (m){' '}
            <input type="number" min={0} max={8} step={0.5} value={overrun} style={{ width: 60 }}
              onChange={(e) => { const v = Number(e.target.value); if (v >= 0 && v <= 8) useStore.getState().setOverrun(v) }} />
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
        {plotRing && !output && (
          <p role="status" style={{ border: '2px solid #b00020', padding: 8, color: '#b00020' }}>
            <b>Engine not connected yet.</b> Nothing is computed from your plot: no allowed space, no designs, and no rule has been checked.
            {frontEdge === null || frontWidth === null ? ' Choose the road edge and its width to run it.' : status === 'error' ? ' The engine failed; see the message above.' : ' Computing...'}
          </p>
        )}
        {output && UNDER_REVIEW && (
          <p role="status" style={{ border: '2px solid #8a5a00', padding: 8, color: '#8a5a00', fontWeight: 600 }}>
            Engine under review: results unverified.
          </p>
        )}
        {output && errorSentence(output) && <p role="alert" style={{ color: '#b00020', fontWeight: 600 }}>{errorSentence(output)}</p>}
        {output && (
          <p style={{ fontSize: 13 }}>
            Capacity: FAR allows {areaText(output.capacity.byFar)} m2
            {output.capacity.byClass !== null && <>, but this road allows under 10,000 m2</>}; the allowed space could hold about {areaText(output.capacity.byEnvelope)} m2. Binding: {output.capacity.binding}.
          </p>
        )}
        {output?.mesh && (
          <p>
            <label>
              <input type="checkbox" checked={showEnvelope} onChange={(e) => useStore.getState().setShowEnvelope(e.target.checked)} />{' '}
              Show the allowed space (translucent blue): the most the rules allow for design A's size class
            </label>
          </p>
        )}
        {design && output && <AssumptionsNote design={design} drops={output.assumptionDrops} />}
        {output && <DisqualifiedNote list={output.disqualified} />}
        {design && <ChecksTable checks={design.checks} />}
        {output && (
          <details open={output.designs.length === 0}>
            <summary style={{ cursor: 'pointer', marginTop: 8 }}>Rules that apply here ({output.rules.length})</summary>
            <RulesList rules={output.rules} />
          </details>
        )}
        <footer style={{ marginTop: 16, fontSize: 12, color: '#555' }}>
          Production build: commit <code>{__BUILD_COMMIT__.slice(0, 12)}</code> from <code>{__BUILD_BRANCH__}</code>
        </footer>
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
