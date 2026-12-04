// The tool: map, drawing, road edge + width, engine worker, and the result
// panel (src/ui/Checks.tsx: one row per check, designs with their class).
import { useEffect, useRef, useState } from 'react'
import MapView, { camera } from './map/MapView'
import { SELF_X, type DrawControl } from './map/draw'
import { connectEngine, useStore } from './state/store'
import { siteSentence } from './engine/display'
import { pretty } from './ui/text'
import { webglNote } from './ui/deadEnds'
import { errorSentence } from './ui/Result'
import { PRESETS, edgeNearest, type Preset } from './state/presets'
import { UndoRedo } from './ui/UndoRedo'
import { LinkSync } from './ui/LinkSync'
import { IntroGlobe } from './map/IntroGlobe'
import { introMode } from './ui/intro'
import { warningToShow, startsFresh, navType } from './ui/ux3'
import { LeaveGuard } from './ui/LeaveGuard'
// A refresh starts clean at the draw guide: no saved plot, no opening (Amogh, 4 Dec 21:40).
const FRESH = startsFresh(navType())
import { DrawTutorial } from './ui/DrawingUi'
import { RoadCard, ZoneBody } from './ui/RoadCard'
import { BuildPlayer } from './ui/BuildPlayer'
import { roadCardNeeded } from './ui/roadCardLogic'
import { Caption, DrawingCaption, DrawTools, Levels, MapKey, NeighbourLegend, Panel, TopBar, Warn, resultCap, useUi } from './ui/Proto'
import { noDesignCap, bannerText, type BannerState, plainSite } from './ui/panelLogic'
import { Details, type DetailsSection } from './ui/Details'
import './ui/proto.css'

/** Shown on every result until Amogh says the independent review is done (turned back on 3 Dec). */
const UNDER_REVIEW = true
// The banner (Amogh, 4 Dec): 'review' (the current text), 'hidden', or 'issues' (the count, linked to Method and
// limits). Set after the reviewer's final pass.
const BANNER: BannerState = 'hidden'

// bangkok3.html (4 Dec): Amogh's prototype layout. The map fills the page; glass cards stand over it.
export default function App() {
  const drawRef = useRef<DrawControl | null>(null)
  const [drawReady, setDrawReady] = useState(false)

  const plotRing = useStore((s) => s.plotRing)
  const frontWidth = useStore((s) => s.frontWidth)
  const output = useStore((s) => s.output)
  const message = useStore((s) => s.message)
  const roadThroughNote = useStore((s) => s.roadThroughNote)
  const unitsEntered = useStore((s) => s.units)
  const [noWebgl] = useState(() => webglNote())
  // Design step 1: the globe opening, unless a link opens a plot or the reader prefers reduced motion.
  const [intro, setIntro] = useState(() => !noWebgl && !FRESH && introMode({ hash: location.hash, reducedMotion: !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches }) === 'play')

  useEffect(() => connectEngine(), [])

  // Examples stay loadable (links that name one, and the scripted checks); the page has no tabs for them.
  const loadPreset = (p: Preset) => {
    if (!drawRef.current) return
    camera.frame(p.ring)
    drawRef.current.load(p.ring) // S2: a new plot; everything from the previous one is reset
    const ring = useStore.getState().plotRing
    if (!ring) return
    useStore.getState().setUse(p.use)
    useStore.getState().setFrontEdge(edgeNearest(ring, p.frontNear))
    useStore.getState().setFrontWidth(p.width)
  }
  useEffect(() => {
    if (drawReady && new URLSearchParams(location.search).has('debug')) Object.assign(window, { __preset: (id: string) => { const p = PRESETS.find((x) => x.id === id); if (p) loadPreset(p) } })
  }, [drawReady]) // eslint-disable-line react-hooks/exhaustive-deps

  const [tutorial, setTutorial] = useState(false)
  // How to draw (4 Dec): reopened from the drawing caption; then Got it only closes it (the drawing goes on).
  const [tutorialHelp, setTutorialHelp] = useState(false)
  const [details, setDetails] = useState<DetailsSection | null>(null)
  const [roadForced, setRoadForced] = useState(false)
  const [buildOffer, setBuildOffer] = useState(0)
  const [buildOpen, setBuildOpen] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [points, setPoints] = useState(0)
  useEffect(() => {
    const on = (e: Event) => setDrawing(!!(e as CustomEvent).detail)
    window.addEventListener('drawing-state', on)
    return () => window.removeEventListener('drawing-state', on)
  }, [])
  const resultShown = useStore((s) => !!s.output?.designs.length && !!s.plotRing)
  const roadOpen = useStore((s) => roadCardNeeded({ plotRing: s.plotRing, zoneOk: s.zone !== null && !s.zoneNote, frontEdge: s.frontEdge, frontWidth: s.frontWidth, widthToConfirm: s.widthToConfirm, drawing: false })) || roadForced
  // From the 3D result, the view flattens first with the 3D still shown, then the drawing starts (4 Dec: it was abrupt).
  const FLATTEN_MS = 900
  const beginDrawing = (why?: string) => {
    useStore.getState().setFloorMarks(false); useStore.getState().setHiFloor(-1)
    const flat = camera.isTop() || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    camera.drawView(flat ? 600 : FLATTEN_MS)
    const start = () => { drawRef.current?.startDrawing(why); camera.unvanish() }
    if (flat) start()
    else window.setTimeout(start, FLATTEN_MS)
  }
  // The drawing guide shows every time drawing starts (Amogh, 4 Dec 16:10); Got it starts the drawing.
  // New plot (4 Dec, 20:40): the old plot fades out and its building sinks at once, then the space is empty. It is
  // cleared when drawing starts (Got it), so Esc while drawing still brings it back (outside review 14).
  const startNewPlot = () => {
    if (useStore.getState().plotRing) { camera.orbit(false); camera.vanish(700).then(() => camera.drawView(900)) }
    setTutorial(true); useUi.getState().setCap({ t: 'Before you draw', s: 'read the three steps', x: 'Press Got it on the card to start drawing.' })
  }

  // With no plot from a link, drawing starts once the opening is over (or at once, with no opening).
  // BLOCKER guard (4 Dec): until that first drawing has started, the page never says "No plot yet".
  const started = useRef(false)
  const [autoPending, setAutoPending] = useState(true)
  useEffect(() => { camera.setInteractive(!intro) }, [intro])
  useEffect(() => {
    if (!drawReady || intro || started.current) return
    started.current = true
    const t = window.setTimeout(() => { if (!useStore.getState().plotRing && !drawRef.current?.shape()) startNewPlot(); setAutoPending(false) }, 300)
    return () => clearTimeout(t)
  }, [drawReady, intro]) // eslint-disable-line react-hooks/exhaustive-deps

  const site = output && frontWidth !== null ? plainSite(siteSentence(output, frontWidth, undefined, unitsEntered)) : null
  const err = output ? errorSentence(output, frontWidth ?? 0, unitsEntered) : null
  // Only system problems (no WebGL, the map or the engine failing) stand as an amber warning; a plot with no
  // design is a result, said in the caption card with what to do next.
  const alert = noWebgl || message || null
  const zoneNote = useStore((s) => s.zoneNote)
  const [closedWarns, setClosedWarns] = useState<Set<string>>(() => new Set())
  const warn = warningToShow({ zone: zoneNote, road: roadThroughNote, alert: alert ? String(alert) : null }, closedWarns)
  const noDesign = !!output && !!plotRing && output.designs.length === 0 && !roadOpen && !drawing && drawReady
  // The result's caption, whenever a result stands on its own (no road card, build or drawing in front of it).
  const shownDesign = useStore((s) => s.shownDesign)
  // Keyed to what the caption shows, not to the request: a recompute with the same result (the map reading road
  // names a moment later, or the limit arriving) must not reset a caption the reader has moved on to (a floor).
  const resultKey = output ? `${output.designs.length}:${output.designs.map((d) => `${d.id}/${Math.round(d.gfa)}/${d.floors.length}/${d.height.toFixed(2)}`).join(',')}:${err ?? ''}` : ''
  useEffect(() => {
    if (noDesign && output) { useUi.getState().setCap(noDesignCap(pretty(err ?? site ?? 'No design was found for this plot.'))); window.setTimeout(() => camera.home(1400), 80); return }
    if (!resultShown || roadOpen || buildOpen || drawing || !output) return
    const d = output.designs.find((x) => x.id === shownDesign) ?? output.designs[0]
    if (d) useUi.getState().setCap(resultCap(d, output.designs.length))
    // Keyed to the request: the limit arriving later (V3/V4) fills in the same result and must not reset the caption.
  }, [resultKey, resultShown, roadOpen, buildOpen, drawing, noDesign]) // eslint-disable-line react-hooks/exhaustive-deps
  // The limit sentence arrives after the result (V3/V4): it fills in the result caption only while that caption is
  // still showing, so a caption the reader has moved on to (a floor, an i panel) is left alone.
  const limitKey = output?.limit ? (output.limit.keys ?? output.limit.ruleIds).join('+') : output?.limitPending ? 'pending' : ''
  useEffect(() => {
    if (!output || !resultShown || roadOpen || buildOpen || drawing || noDesign) return
    const cap = useUi.getState().cap
    if (!cap || !cap.t.startsWith('Result · Design')) return
    const d = output.designs.find((x) => x.id === shownDesign) ?? output.designs[0]
    if (d) useUi.getState().setCap(resultCap(d, output.designs.length))
  }, [limitKey]) // eslint-disable-line react-hooks/exhaustive-deps
  // A plot drawn with no result yet: nothing to show until the road is set.
  // BLOCKER guard (4 Dec): whenever the page has no plot but a closed shape is on the map, adopt it (the road card
  // opens) or, if it is not a valid plot, clear it and ask for it again. Checked on every change and twice a second.
  const [redraw, setRedraw] = useState(false)
  useEffect(() => {
    if (plotRing || drawing || intro || !drawReady) return
    const check = () => {
      if (useStore.getState().plotRing) return // a link may have set the plot in this same render
      const r = drawRef.current?.adopt()
      // A crossing shape: drawing starts again with the reason beside it (4 Dec, 19:15), never "No plot yet".
      if (r === 'crossed') { setRedraw(true); beginDrawing(SELF_X); return }
      if (r === 'cleared') { setRedraw(true); useUi.getState().setCap({ t: 'Draw the plot again', s: 'that shape could not be used', x: 'Press New plot and click each corner of the land, then the first corner again to close it.' }) }
    }
    check()
    const iv = window.setInterval(check, 500)
    return () => clearInterval(iv)
  }, [plotRing, drawing, intro, drawReady])
  useEffect(() => { if (plotRing || drawing) setRedraw(false) }, [plotRing, drawing])
  useEffect(() => { if (!plotRing && !drawing && !tutorial && !intro && drawReady && !autoPending && !redraw && !drawRef.current?.shape()) useUi.getState().setCap({ t: 'No plot yet', s: 'draw a plot', x: 'Press New plot and click each corner of the land.' }) }, [plotRing, drawing, tutorial, intro, drawReady, autoPending, redraw])

  // Tilt to the result view once, when the first real result with a design arrives.
  const hasResult = !!output && output.designs.length > 0
  const tilted = useRef(false)
  useEffect(() => {
    if (!hasResult) tilted.current = false
    else if (!tilted.current) { tilted.current = true; if (!buildOpen) window.setTimeout(() => camera.home(1400), 80) }
  }, [hasResult]) // eslint-disable-line react-hooks/exhaustive-deps

  const panelOn = !roadOpen && drawReady && !drawing && (buildOpen || resultShown)

  return (
    <div className="proto">
      <main className="map pmap" aria-busy={!drawReady}>
        <MapView onReady={(d) => { drawRef.current = d; setDrawReady(true) }} />
        <LinkSync draw={drawReady ? drawRef.current : null} onExample={(id) => { const p = PRESETS.find((x) => x.id === id); if (p) loadPreset(p); return !!p }} />
        <div hidden><UndoRedo draw={drawReady ? drawRef.current : null} /></div>
        <DrawingCaption onPoints={setPoints} />
        {drawing && <DrawTools points={points} onUndo={() => drawRef.current?.undoPoint()} />}
        {!drawing && !roadOpen && !buildOpen && (resultShown || noDesign) && drawReady && <TopBar onRoad={() => setRoadForced(true)} onNewPlot={startNewPlot} onDetails={() => setDetails(details ? null : 'checks')} />}
        {!drawing && !roadOpen && !plotRing && drawReady && !tutorial && !intro && (
          <div id="tools" className="glass" data-tools><span className="brand">Buildable Bangkok</span><button type="button" className="tb" onClick={startNewPlot}>New plot</button></div>
        )}
        <Panel hidden={!panelOn} onDetails={(s) => setDetails(s)} />
        {details && !drawing && !roadOpen && !buildOpen && <Details section={details} onClose={() => setDetails(null)} onExample={(p) => { setDetails(null); loadPreset(p) }} underReview={UNDER_REVIEW} />}
        <ReserveRight px={panelOn ? 380 : 0} />
        <Levels />
        {resultShown && !details && !buildOpen && !drawing && !roadOpen && <MapKey />}
        <div id="strip">
          {drawReady && bannerText(BANNER, __BUILD_COMMIT__.slice(0, 7)) && (BANNER === 'issues'
            ? <button type="button" id="note" onClick={() => setDetails('method')}>{bannerText(BANNER, '')}</button>
            : <div id="note" role="status">{bannerText(BANNER, __BUILD_COMMIT__.slice(0, 7))}</div>)}
          <NeighbourLegend />
        </div>
        {/* One warning at a time (4 Dec 21:40: they stacked), each closable. */}
        {warn && <Warn onClose={() => setClosedWarns(new Set(closedWarns).add(warn.key))}>
          {warn.kind === 'zone' ? <ZoneBody note={zoneNote!} />
            : warn.kind === 'road' ? <><p>{roadThroughNote}</p><div className="actions"><button type="button" className="tb" onClick={() => useStore.getState().confirmRoadThroughNotPublic()}>Not a public road</button></div></>
            : <p>{pretty(alert!)}</p>}
        </Warn>}
        <LeaveGuard />
        <BuildPlayer offer={buildOffer} onDone={() => {}} onOpen={setBuildOpen} onRoad={() => setRoadForced(true)} />
        {!tutorial && !buildOpen && !details && (noDesign ? (
          <Caption>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className="go2" onClick={startNewPlot}><span>Redraw the plot</span></button>
              <button type="button" className="tb" onClick={() => setRoadForced(true)}>Change the road</button>
            </div>
          </Caption>
        ) : <Caption>{drawing && !tutorial && <div style={{ marginTop: 10 }}><button type="button" className="tb" onClick={() => { setTutorialHelp(true); setTutorial(true) }}>How to draw</button></div>}</Caption>)}
        <RoadCard forced={roadForced} onClose={() => setRoadForced(false)} onConfirm={(w) => { const fresh = !roadForced; useStore.getState().setFrontWidth(w); if (fresh) setBuildOffer((n) => n + 1) }} onRedraw={() => { setRoadForced(false); startNewPlot() }} />
        {tutorial && <DrawTutorial onDone={() => { setTutorial(false); if (tutorialHelp) setTutorialHelp(false); else beginDrawing() }} />}
        {!drawReady && <div id="note" role="status">Loading the map…</div>}
      </main>
      {intro && <IntroGlobe onDone={() => setIntro(false)} />}
    </div>
  )
}

/** While the panel stands on the map's right, the camera centres the plot in the space left of it. */
function ReserveRight({ px }: { px: number }) {
  useEffect(() => { camera.reserveRight(px) }, [px])
  return null
}
