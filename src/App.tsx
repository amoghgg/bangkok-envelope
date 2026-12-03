// The tool: map, drawing, road edge + width, engine worker, and the result
// panel (src/ui/Checks.tsx: one row per check, designs with their class).
import { useEffect, useMemo, useRef, useState } from 'react'
import MapView, { camera } from './map/MapView'
import type { DrawControl } from './map/draw'
import { connectEngine, useStore, unmarkedRoadEdges, buildInput, type AppState } from './state/store'
import { ShapeSteps } from './ui/ShapeSteps'
import { useShallow } from 'zustand/react/shallow'
import { capacitySentence, siteSentence, designSentence } from './engine/display'
import { ChecksList, DesignPicker } from './ui/Checks'
import { RoadWarnings } from './ui/RoadWarnings'
import { stepText, webglNote } from './ui/deadEnds'
import { parameterDefaults } from './rules/schema'
import { RulesList, errorSentence, AssumptionsNote, DisqualifiedNote } from './ui/Result'
import type { Use } from './state/engineClient'
import { PRESETS, edgeNearest, type Preset } from './state/presets'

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
  const sideRoads = useStore((s) => s.sideRoads)
  const pickMode = useStore((s) => s.pickMode)
  // useShallow: the selector builds a new array; without it zustand re-renders forever (React #185).
  const roadThroughNote = useStore((s) => s.roadThroughNote)
  const roadCheckPending = useStore((s) => s.roadCheckPending)
  const flagged = useStore(useShallow((s: AppState) => unmarkedRoadEdges(s).filter((e) => !s.sideRoads.some((r) => r.edge === e))))
  const [isTop, setIsTop] = useState(true)
  const [noWebgl] = useState(() => webglNote())

  useEffect(() => (drawReady ? camera.onPitch(setIsTop) : undefined), [drawReady])

  useEffect(() => connectEngine(), [])

  const applyWidth = (text: string) => {
    setWidthText(text)
    const w = Number(text)
    const ok = text.trim() !== '' && Number.isFinite(w) && w > 0
    useStore.getState().setFrontWidth(ok ? w : null)
  }

  // Block 7: presets. The camera moves first, so the map-road check reads the new tiles.
  const [presetId, setPresetId] = useState<string | null>(null)
  const loadPreset = (p: Preset) => {
    if (!drawRef.current) return
    camera.frame(p.ring)
    const st = useStore.getState()
    st.setUse(p.use)
    drawRef.current.load(p.ring)
    const ring = useStore.getState().plotRing
    if (!ring) return
    useStore.getState().setFrontEdge(edgeNearest(ring, p.frontNear))
    applyWidth(String(p.width))
    setPresetId(p.id)
    useStore.getState().requestReplay() // moment 1: replay the steps on preset load
  }
  // The first preset loads on page open, unless a plot is already there.
  const openedWithPreset = useRef(false)
  useEffect(() => {
    if (!drawReady || openedWithPreset.current) return
    openedWithPreset.current = true
    if (!useStore.getState().plotRing) loadPreset(PRESETS[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawReady])
  // A plot drawn or reshaped by hand is no longer the preset.
  useEffect(() => {
    if (presetId && plotRing && PRESETS.find((p) => p.id === presetId)!.ring.length !== plotRing.length) setPresetId(null)
  }, [plotRing, presetId])
  const preset = PRESETS.find((p) => p.id === presetId)
  // Moment 1: the input the steps recompute, rebuilt only when the result changes.
  const stepInput = useMemo(() => (output ? buildInput(useStore.getState()) : null), [output])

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
  const step = stepText(plotRing, frontEdge, frontWidth)

  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <aside style={{ width: 440, flexShrink: 0, overflowY: 'auto', padding: '12px 16px', boxSizing: 'border-box', borderRight: '1px solid #d0d0d0', font: '13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif', color: '#1a1a1a' }}>
        <h1 style={{ fontSize: 18, margin: '0 0 8px' }}>Bangkok envelope</h1>
        <div role="group" aria-label="Examples" style={{ margin: '0 0 8px' }}>
          <span style={{ marginRight: 6 }}>Examples:</span>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" disabled={!drawReady} aria-pressed={presetId === p.id} onClick={() => loadPreset(p)}
              style={{ marginRight: 4, fontWeight: presetId === p.id ? 600 : 400 }}>{p.title}</button>
          ))}
          {preset && <p style={{ margin: '4px 0 0', color: '#555' }}>{preset.blurb}</p>}
        </div>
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
        {noWebgl && <p role="alert" style={{ color: '#b00020' }}>{noWebgl}</p>}
        {message && <p role="alert" style={{ color: '#b00020' }}>{message}</p>}
        {roadThroughNote && (
          <p role="alert" style={{ color: '#b00020' }}>
            {roadThroughNote}{' '}
            <button type="button" onClick={() => useStore.getState().confirmRoadThroughNotPublic()}>Not a public road</button>
          </p>
        )}
        {roadCheckPending && plotRing && <p role="status" style={{ color: '#8a5a00' }}>Zoom in to street level so the map can check for small roads next to the plot. Until then the height check needs review.</p>}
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
        {frontEdge !== null && frontWidth !== null && (
          <section aria-label="Other roads at this plot" style={{ margin: '10px 0' }}>
            <p style={{ margin: '0 0 4px' }}>
              Other public roads at this plot (the height line uses the lowest over all of them):
            </p>
            {sideRoads.length === 0 && <p style={{ margin: '0 0 4px', color: '#555' }}>None marked.</p>}
            {sideRoads.map((r) => (
              <p key={r.edge} style={{ margin: '0 0 4px' }}>
                <label>
                  Edge {r.edge + 1}, right-of-way width (m){' '}
                  <input type="number" min={0} step={0.1} placeholder="confirm" defaultValue={r.width ?? ''} style={{ width: 70 }}
                    onChange={(e) => useStore.getState().setRoadWidth(r.edge, e.target.value === '' ? null : Number(e.target.value))} />
                </label>{' '}
                <button type="button" onClick={() => useStore.getState().removeRoadEdge(r.edge)}>Remove</button>
                {r.width === null && <span style={{ color: '#8a5a00' }}> width not confirmed: height check needs review</span>}
              </p>
            ))}
            <button type="button" aria-pressed={pickMode === 'road'} onClick={() => useStore.getState().setPickMode(pickMode === 'road' ? 'front' : 'road')}>
              {pickMode === 'road' ? 'Click a plot edge on the map (or click here to cancel)' : 'Mark another road edge'}
            </button>
            <RoadWarnings edges={flagged} onMark={(e) => useStore.getState().addRoadEdge(e)} onClear={(e) => useStore.getState().clearRoadEdge(e)} />
          </section>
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
              <input type="number" min={parameterDefaults.minAvgFlatSize as number} step={1} placeholder="not given" value={avgFlatSize ?? ''} style={{ width: 80 }}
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
        {output && output.designs.length > 0 && (
          <DesignPicker designs={output.designs} shown={shownDesign} onShow={(id) => useStore.getState().setShownDesign(id)} drops={output.assumptionDrops} />
        )}
        {design && <p style={{ fontSize: 13, margin: '4px 0' }}>Design {design.id}: {design.goal}</p>}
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
        {output?.footprintNote && <p role="status">{output.footprintNote}</p>}
        {output && frontWidth !== null && (siteSentence(output, frontWidth) || output.designs.length > 0) && (
          <div aria-label="In short" style={{ margin: '8px 0' }}>
            {siteSentence(output, frontWidth) && <p style={{ fontSize: 14, fontWeight: 600, margin: '0 0 4px' }}>{siteSentence(output, frontWidth)}</p>}
            {output.designs.map((d) => <p key={d.id} style={{ fontSize: 14, margin: '0 0 2px' }}>{designSentence(d)}</p>)}
          </div>
        )}
        {output && (
          <p style={{ fontSize: 13 }}>
            {capacitySentence(output.capacity)}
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
        {output && output.designs.length > 0 && stepInput && (
          <ShapeSteps input={stepInput} regime={output.designs[0].regime} />
        )}
        {design && output && <AssumptionsNote design={design} drops={output.assumptionDrops} />}
        {output && <DisqualifiedNote list={output.disqualified} />}
        {design && <ChecksList checks={design.checks} />}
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
