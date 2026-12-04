// The tool: map, drawing, road edge + width, engine worker, and the result
// panel (src/ui/Checks.tsx: one row per check, designs with their class).
import { useEffect, useMemo, useRef, useState } from 'react'
import MapView, { camera } from './map/MapView'
import type { DrawControl } from './map/draw'
import { connectEngine, useStore, unmarkedRoadEdges, buildInput, type AppState, confirmationsInForce, sideLabel } from './state/store'
import { ShapeSteps } from './ui/ShapeSteps'
import { useShallow } from 'zustand/react/shallow'
import { farUseSentence, siteSentence } from './engine/display'
import { pretty } from './ui/text'
import { ChecksList, DesignPicker } from './ui/Checks'
import { RoadWarnings, MISSING_ROADS_NOTE } from './ui/RoadWarnings'
import { PendingRoads } from './ui/PendingRoads'
import { ConfirmWidth } from './ui/ConfirmWidth'
import { stepText, webglNote, headlineFor } from './ui/deadEnds'
import { parameterDefaults } from './rules/schema'
import { errorSentence } from './ui/Result'
import { MethodAndLimits, allowedSpaceToggleText } from './ui/Method'
import type { Use } from './state/engineClient'
import { PRESETS, edgeNearest, type Preset } from './state/presets'
import { UndoRedo } from './ui/UndoRedo'
import { FirstRunStrip } from './ui/FirstRunStrip'
import { LinkSync } from './ui/LinkSync'
import { CopySummary } from './ui/CopySummary'
import { HowToUse } from './ui/HowToUse'
import { IntroGlobe } from './map/IntroGlobe'
import { introMode } from './ui/intro'
import { DrawingBar, DrawTutorial, tutorialSeen } from './ui/DrawingUi'
import { RoadCard, ZoneNotice } from './ui/RoadCard'
import { BuildPlayer } from './ui/BuildPlayer'
import { ResultCard, MapToolbar } from './ui/ResultCard'
import { roadCardNeeded } from './ui/roadCardLogic'

const SUGGESTED_WIDTH = 8
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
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
  const designsHidden = useStore((s) => s.designsHidden)
  const confirmations = useStore(useShallow((s: AppState) => confirmationsInForce(s)))
  const roadCheckPending = useStore((s) => s.roadCheckPending)
  const flagged = useStore(useShallow((s: AppState) => unmarkedRoadEdges(s).filter((e) => !s.sideRoads.some((r) => r.edge === e))))
  // C7: sides marked as a road with no width yet ask for it where the warning was.
  const pendingRoads = useStore(useShallow((s: AppState) => s.sideRoads.filter((r) => r.width === null).map((r) => r.edge)))
    .map((edge) => ({ edge, label: sideLabel(useStore.getState(), edge) }))
  const [isTop, setIsTop] = useState(true)
  const [noWebgl] = useState(() => webglNote())
  // Design step 1: the globe opening, unless a link opens a plot or the reader prefers reduced motion.
  const [intro, setIntro] = useState(() => !noWebgl && introMode({ hash: location.hash, reducedMotion: !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches }) === 'play')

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
  // S2 / B4: a new plot that is not an example starts clean: no tab, no example text, no width.
  const plotSeq = useStore((s) => s.plotSeq)
  const presetSeq = useRef(-1)
  useEffect(() => {
    if (plotSeq !== presetSeq.current) { setWidthText(''); setPresetId(null) }
  }, [plotSeq])
  // Pillar 3: after undo, redo or a link, the width box shows the restored width.
  const restoreSeq = useStore((s) => s.restoreSeq)
  useEffect(() => {
    const w = useStore.getState().frontWidth
    setWidthText((t) => (t.trim() !== '' && Number(t) === w) || (t.trim() === '' && w === null) ? t : w === null ? '' : String(w))
  }, [restoreSeq, plotSeq])
  const loadPreset = (p: Preset) => {
    if (!drawRef.current) return
    camera.frame(p.ring)
    drawRef.current.load(p.ring) // S2: a new plot; everything from the previous one is reset
    const ring = useStore.getState().plotRing
    if (!ring) return
    presetSeq.current = useStore.getState().plotSeq
    useStore.getState().setUse(p.use)
    useStore.getState().setFrontEdge(edgeNearest(ring, p.frontNear))
    applyWidth(String(p.width))
    setPresetId(p.id)
    useStore.getState().requestReplay() // moment 1: replay the steps on preset load
  }
  // C6: one click starts a new plot (drag the corners to change the current one instead).
  // Design step 2: the first time, a tutorial card; drawing starts only once it is dismissed.
  const [tutorial, setTutorial] = useState(false)
  // Design step 3: "Change the road" reopens the road card at any later point.
  const [roadForced, setRoadForced] = useState(false)
  // Design step 4: confirming the road on a fresh plot offers the build (a counter, so each confirmation is one offer).
  const [buildOffer, setBuildOffer] = useState(0)
  // Design step 5: the result card shows once neither the road card nor the build card is open.
  const [buildOpen, setBuildOpen] = useState(false)
  const resultShown = useStore((s) => !!s.output?.designs.length && !!s.plotRing)
  const roadOpen = useStore((s) => roadCardNeeded({ plotRing: s.plotRing, zoneOk: s.zone !== null && !s.zoneNote, frontEdge: s.frontEdge, frontWidth: s.frontWidth, widthToConfirm: s.widthToConfirm, drawing: false })) || roadForced
  const beginDrawing = () => { camera.drawView(); drawRef.current?.startDrawing() }
  const startNewPlot = () => { if (tutorialSeen()) beginDrawing(); else setTutorial(true) }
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
      const st = useStore.getState()
      if (st.plotRing) camera.threeQuarter(st.plotRing, st.frontEdges)
    }
  }, [hasResult])

  const design = output?.designs.find((d) => d.id === shownDesign)
  const step = stepText(plotRing, frontEdge, frontWidth)

  const unitsEntered = useStore((s) => s.units)
  const site = output && frontWidth !== null ? siteSentence(output, frontWidth, undefined, unitsEntered) : null
  const err = output ? errorSentence(output, frontWidth ?? 0, unitsEntered) : null
  const loneNote = output?.designs.length === 1 ? /Only one design is shown: [^.]*\([^)]*\)\./.exec(output.designs[0].goal)?.[0] ?? null : null
  const computing = !!plotRing && frontEdge !== null && frontWidth !== null && (!output || status === 'computing')
  const widthToConfirm = useStore((s) => s.widthToConfirm)
  const headline = headlineFor({ ready: drawReady, site, err, computing, step, confirmWidth: widthToConfirm ? frontWidth : null })
  const warnings = [
    noWebgl && { kind: 'alert', text: noWebgl },
    message && { kind: 'alert', text: message },
    zoneNote && { kind: 'alert', text: zoneNote },
    site && err && err !== site && !output?.footprintNote && { kind: 'alert', text: err },
    output?.footprintNote && output.designs.length > 0 && { kind: 'info', text: output.footprintNote },
    roadCheckPending && plotRing && { kind: 'note', text: 'Zoom in to street level so the map can check for small roads next to the plot. Until then the height check needs review.' },
  ].filter(Boolean) as { kind: string; text: string }[]

  return (
    <div className="app">
      <header className="bar">
        <span className="brand"><img src="/favicon.svg" width={22} height={22} alt="" />Bangkok envelope <small>Sukhumvit, zone ย.10</small></span>
        <div className="seg" role="group" aria-label="Examples">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" disabled={!drawReady} aria-pressed={presetId === p.id} onClick={() => loadPreset(p)}>{p.title.replace(/(\d) m\b/g, '$1\u00a0m')}</button>
          ))}
        </div>
        <button type="button" className="btn small" disabled={!drawReady} aria-pressed={!presetId && !!plotRing} onClick={startNewPlot}>Draw your own plot</button>
        <span className="spacer" />
        {UNDER_REVIEW && <span className="review-strip" role="status"><span aria-hidden>!</span>Engine under review: results unverified</span>}
        <HowToUse />
        <a className="btn quiet" href="#method">Method and limits</a>
      </header>
      <div className="body">
        <aside className="panel">
          <p className="sentence" aria-live="polite">{pretty(headline)}</p>
          {preset && <p className="example-note">{pretty(preset.blurb)}</p>}
          <LinkSync draw={drawReady ? drawRef.current : null} onExample={(id) => { const p = PRESETS.find((x) => x.id === id); if (p) loadPreset(p); return !!p }} />
          {(warnings.length > 0 || roadThroughNote || flagged.length > 0 || pendingRoads.length > 0 || (widthToConfirm && frontWidth !== null)) && (
            <div aria-label="Warnings" style={{ margin: '0 0 12px' }}>
              {warnings.map((w, i) => (
                <div key={i} className={`warn ${w.kind}`} role={w.kind === 'info' ? 'status' : 'alert'}>
                  <span className="ic" aria-hidden>{w.kind === 'info' ? 'i' : '!'}</span><div>{pretty(w.text)}</div>
                </div>
              ))}
              {roadThroughNote && (
                <div className="warn alert" role="alert">
                  <span className="ic" aria-hidden>!</span>
                  <div>{roadThroughNote}<div className="actions"><button type="button" className="btn small" onClick={() => useStore.getState().confirmRoadThroughNotPublic()}>Not a public road</button></div></div>
                </div>
              )}
              {widthToConfirm && frontWidth !== null && frontEdge !== null && (
                <ConfirmWidth width={frontWidth} side={sideLabel(useStore.getState(), frontEdge)} onYes={() => useStore.getState().confirmFrontWidth()}
                  onChange={() => { const el = document.getElementById('road-width') as HTMLInputElement | null; el?.focus(); el?.select() }} />
              )}
              <PendingRoads pending={pendingRoads} onWidth={(e, w) => useStore.getState().setRoadWidth(e, w)} />
              <RoadWarnings edges={flagged} name={(e) => sideLabel(useStore.getState(), e)} onMark={(e) => useStore.getState().addRoadEdge(e)} onClear={(e) => useStore.getState().clearRoadEdge(e)} />
            </div>
          )}
          {output && output.designs.length > 0 && (
            <DesignPicker designs={output.designs} shown={shownDesign} onShow={(id) => useStore.getState().setShownDesign(id)} drops={output.assumptionDrops} loneNote={loneNote ?? undefined} hidden={designsHidden} />
          )}
          {output && output.designs.length > 0 && Number.isFinite(output.capacity.byFar) && <p className="small muted" style={{ marginTop: 8 }}>{pretty(farUseSentence(output.capacity.byFar, output.designs[0].gfa))}</p>}
          <CopySummary underReview={UNDER_REVIEW} />
          {output && confirmations.length > 0 && (
            <div className="small" aria-label="Your answers this result relies on" style={{ marginTop: 8 }}>
              <strong>Your answers this result relies on:</strong>
              <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{confirmations.map((c) => <li key={c}>{pretty(c)}</li>)}</ul>
            </div>
          )}

          {output && output.designs.length > 0 && stepInput && (
            <ShapeSteps key={plotSeq} input={stepInput} regime={output.designs[0].regime} />
          )}

          {design && (
            <section className="section">
              <h2>Checks <span className="hint">design {design.id}</span></h2>
              <ChecksList checks={design.checks} />
            </section>
          )}

          <section className="section" aria-label="Inputs">
            <h2>Plot and inputs</h2>
            <div className="btn-row" style={{ marginBottom: 12 }}>
              <button type="button" className="btn" disabled={!drawReady} onClick={startNewPlot}>{plotRing ? 'New plot' : 'Draw plot'}</button>
              <button type="button" className="btn" disabled={!drawReady || !plotRing} onClick={() => drawRef.current?.clear()}>Clear</button>
              <button type="button" className="btn" disabled={!drawReady || (isTop && !hasResult)} title={hasResult ? '' : 'Available once there is a result to show'} onClick={() => (isTop ? camera.tilt() : camera.top())}>
                {isTop ? '3D view' : 'Top view'}
              </button>
              <button type="button" className="btn quiet" disabled={!drawReady} onClick={() => camera.demoArea()}>Go to demo area</button>
              <UndoRedo draw={drawReady ? drawRef.current : null} />
              {plotRing && <button type="button" className="btn quiet" onClick={() => setRoadForced(true)}>Change the road</button>}
            </div>
            {plotRing && <p className="small muted">{step}</p>}
            {plotRing && zone && <p className="small">Zone {zone.id}: FAR {zone.far}, open space {zone.osr * 100}% of floor area.</p>}
            <p className="small">Road frontage: {frontEdge === null ? 'not chosen' : `${sideLabel(useStore.getState(), frontEdge)}${frontEdges.length > 1 ? ` (${frontEdges.length} near-straight sides taken as one)` : ''}`}</p>
            <div className="field">
              <label className="label" htmlFor="road-width">Road right-of-way width</label>
              <span className="input"><input id="road-width" type="number" min={0} step={0.1} value={widthText} placeholder={`e.g. ${SUGGESTED_WIDTH}`} onChange={(e) => applyWidth(e.target.value)} /><span className="unit">m</span></span>
              <span className="help">The full width between the property lines on both sides, not the paved width. Nothing is computed until it is entered: the setback, the height line and the building class all depend on it.</span>
              {frontWidth === null && <span><button type="button" className="btn small" onClick={() => applyWidth(String(SUGGESTED_WIDTH))}>Use {SUGGESTED_WIDTH} m (a typical soi)</button></span>}
            </div>
            {frontEdge !== null && frontWidth !== null && (
              <div className="field" aria-label="Other roads at this plot">
                <span className="label">Other public roads at this plot</span>
                <span className="help">The height line uses the lowest over all the roads. {MISSING_ROADS_NOTE}</span>
                {sideRoads.length === 0 && <span className="small faint">None marked.</span>}
                {sideRoads.map((r) => (
                  <span key={`${r.edge}-${r.width === null ? 'pending' : 'set'}-${restoreSeq}`} className="btn-row">
                    <label className="small" htmlFor={`rw-${r.edge}`}>{cap(sideLabel(useStore.getState(), r.edge))}</label>
                    <span className="input"><input id={`rw-${r.edge}`} type="number" min={0} step={0.1} placeholder="confirm" defaultValue={r.width ?? ''}
                      onChange={(e) => useStore.getState().setRoadWidth(r.edge, e.target.value === '' ? null : Number(e.target.value))} /><span className="unit">m</span></span>
                    <button type="button" className="btn small" onClick={() => useStore.getState().removeRoadEdge(r.edge)}>Remove</button>
                    {r.width === null && <span className="xs st-manual">! width not confirmed: height check needs review</span>}
                  </span>
                ))}
                <span><button type="button" className="btn small" aria-pressed={pickMode === 'road'} onClick={() => useStore.getState().setPickMode(pickMode === 'road' ? 'front' : 'road')}>
                  {pickMode === 'road' ? 'Click a plot edge on the map (or here to cancel)' : 'Mark another road edge'}
                </button></span>
              </div>
            )}
            <div className="field">
              <span className="label" id="use-label">Use</span>
              <div className="seg" role="group" aria-labelledby="use-label">
                {(['condo', 'office'] as Use[]).map((u) => <button key={u} type="button" aria-pressed={use === u} onClick={() => useStore.getState().setUse(u)}>{u === 'condo' ? 'Condominium' : 'Office'}</button>)}
              </div>
            </div>
            {use === 'condo' && (
              <div className="field">
                <label className="label" htmlFor="flat-size">Average flat size</label>
                <span className="input"><input id="flat-size" type="number" min={parameterDefaults.minAvgFlatSize as number} step={1} placeholder="not given" value={avgFlatSize ?? ''}
                  onChange={(e) => useStore.getState().setAvgFlatSize(e.target.value === '' ? null : Number(e.target.value))} /><span className="unit">m²</span></span>
                <span className="help">Each design counts its own flats: its flat floor area divided by this size, rounded up. Parking is the larger of 1 space per flat of 60 m² or more (smaller flats add none; an assumed reading) and, over 2,000 m² in all, 1 space per 120 m² of floor area that is not parking. Leave it empty and parking and the EIA flag stay "needs review".</span>
              </div>
            )}
            <div className="fields-row">
              <div className="field">
                <label className="label" htmlFor="ftf">Floor-to-floor</label>
                <span className="input"><input id="ftf" type="number" min={2.5} max={6} step={0.1} value={floorHeight}
                  onChange={(e) => { const v = Number(e.target.value); if (v >= 2.5 && v <= 6) useStore.getState().setFloorHeight(v) }} /><span className="unit">m</span></span>
              </div>
              <div className="field">
                <label className="label" htmlFor="ovr">Lift overrun</label>
                <span className="input"><input id="ovr" type="number" min={0} max={8} step={0.5} value={overrun}
                  onChange={(e) => { const v = Number(e.target.value); if (v >= 0 && v <= 8) useStore.getState().setOverrun(v) }} /><span className="unit">m</span></span>
              </div>
            </div>
            {output?.mesh && (
              <label className="check">
                <input type="checkbox" checked={showEnvelope} onChange={(e) => useStore.getState().setShowEnvelope(e.target.checked)} />
                <span>{pretty(allowedSpaceToggleText(output.designs[0]?.regime ?? 'small'))}</span>
              </label>
            )}
            <p className="xs faint" style={{ marginTop: 8 }}>Draw in the top view; right-drag (or Ctrl-drag) rotates and tilts the camera.</p>
          </section>

          <MethodAndLimits output={output} design={design} />
          <footer className="footer">
            Production build: commit <code>{__BUILD_COMMIT__.slice(0, 12)}</code> from <code>{__BUILD_BRANCH__}</code>
          </footer>
        </aside>
        <main className="map" aria-busy={!drawReady}>
          {!drawReady && <div className="map-loading" role="status"><span className="spinner" aria-hidden />Loading the map…</div>}
          <FirstRunStrip />
          <DrawingBar />
          <ZoneNotice />
          <BuildPlayer offer={buildOffer} onDone={() => {}} onOpen={setBuildOpen} />
          <ResultCard hidden={roadOpen || buildOpen} />
          <ReserveRight px={!roadOpen && drawReady && (buildOpen || resultShown) ? 360 + 48 : 0} />
          {drawReady && <MapToolbar onRoad={() => setRoadForced(true)} onNewPlot={startNewPlot} />}
          <RoadCard forced={roadForced} onClose={() => setRoadForced(false)} onConfirm={(w) => { const fresh = !roadForced; applyWidth(String(w)); if (fresh) setBuildOffer((n) => n + 1) }} onRedraw={() => { setRoadForced(false); startNewPlot() }} />
          {tutorial && <DrawTutorial onDone={() => { setTutorial(false); beginDrawing() }} />}
          <MapView
            onReady={(d) => {
              drawRef.current = d
              setDrawReady(true)
            }}
          />
        </main>
      </div>
      {intro && <IntroGlobe onDone={() => setIntro(false)} />}
    </div>
  )
}

/** Design step 5: while a card stands on the map's right, the camera centres the plot in the space left of it. */
function ReserveRight({ px }: { px: number }) {
  useEffect(() => { camera.reserveRight(px) }, [px])
  return null
}
