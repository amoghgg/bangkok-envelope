// bangkok3.html (4 Dec): the build plays itself, in the caption card. After the road is confirmed:
// "Step 1 of 6 · Plot and road", then Begin / Next (or Play all) through the space before any rule, the road
// setback, the boundary clearance, the height (with the class line) and the floors stacking; each step lights
// its rows in the panel. Every sum is the engine's (src/ui/buildNarration.ts). Any new action cancels a running
// animation; reduced motion shows each step's end state; an edit never replays it (the card closes).
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, buildInput } from '../state/store'
import { changedKeys, pickInputs, type Inputs } from '../state/history'
import { camera } from '../map/MapView'
import { buildNarration, type BuildStep } from './buildNarration'
import { useUi, resultCap, plotArea, type Cap } from './Proto'
import { f2, whole, aOrAn } from './panelLogic'

type Mesh = { positions: Float32Array; indices: Uint32Array }
const PLAY_MS = 2600
const RISE_MS = 1400
const NOTHING: Mesh = { positions: new Float32Array(0), indices: new Uint32Array(0) }

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** The mesh with every height scaled by t (0..1): the space rising. */
function risen(m: Mesh, t: number): Mesh {
  const p = new Float32Array(m.positions)
  for (let i = 2; i < p.length; i += 3) p[i] *= t
  return { positions: p, indices: m.indices }
}

/** The five steps after the first, as the prototype tells them (k = 0..4). */
const STEPS = 5
/** Store keys the map fills in on its own (road names read from the tiles): not an edit, so the card stays open. */
const NOT_EDITS = new Set(['mapRoadEdges', 'mapRoadNames', 'frontWidthFor'])

export function BuildPlayer({ offer, onDone, onOpen, onRoad }: { offer: number; onDone: () => void; onOpen?: (open: boolean) => void; onRoad: () => void }) {
  const output = useStore((s) => s.output)
  const [step, setStep] = useState<number | null>(null) // null: step 1 (plot and road); 0..4: steps 2..6
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [cap, setCap] = useState<Cap | null>(null)
  const raf = useRef(0)
  const timers = useRef<number[]>([])
  const playTimers = useRef<number[]>([])
  const base = useRef<Inputs | null>(null)

  const steps: BuildStep[] | null = useMemo(() => {
    if (!open || !output) return null
    const input = buildInput(useStore.getState())
    return input ? buildNarration(input, output) : null
  }, [open, output?.requestId]) // eslint-disable-line react-hooks/exhaustive-deps

  const cancelAnim = () => {
    cancelAnimationFrame(raf.current); raf.current = 0
    for (const t of timers.current) clearTimeout(t)
    timers.current = []
  }
  const stopPlay = () => { for (const t of playTimers.current) clearTimeout(t); playTimers.current = []; setPlaying(false) }
  const restore = () => {
    for (const t of playTimers.current) clearTimeout(t); playTimers.current = []
    cancelAnim()
    camera.floorsUpTo(null)
    const st = useStore.getState()
    st.setStacking(false); st.setStepMesh(null); st.setDesignsHidden(null)
    useUi.getState().setBuilding(false); useUi.getState().setRevealed(7)
  }
  const close = (finished: boolean) => {
    restore(); setOpen(false); setStep(null); setPlaying(false); onDone()
    const o = useStore.getState().output, d = o?.designs[0]
    if (d && o) useUi.getState().setCap(resultCap(d, o.designs.length))
    if (finished) camera.home(6000, 40)
  }

  // A new offer (the road was just confirmed) opens step 1 for that result.
  useEffect(() => {
    if (offer <= 0) return
    setOpen(true); setStep(null); setPlaying(false); base.current = pickInputs(useStore.getState())
    useUi.getState().setBuilding(true); useUi.getState().setRevealed(0)
    useStore.getState().setDesignsHidden('replay'); useStore.getState().setStepMesh(NOTHING)
    // After the panel's padding is set (setting it stops a camera move in progress).
    const h = window.setTimeout(() => camera.stepFrame(1600), 80)
    return () => clearTimeout(h)
  }, [offer])
  // Amogh (4 Dec, 19:34): at steps 5 and 6 the camera frames the whole building (a third of its height above it),
  // so it is in view before the floors finish stacking.
  useEffect(() => {
    if (!open || step === null || step < 3) return
    const h = window.setTimeout(() => camera.stepFrame(1000), 60)
    return () => clearTimeout(h)
  }, [open, step])
  // An edit (any input changes value) closes the card with nothing replayed; the result stays.
  useEffect(() => {
    if (!open) return
    return useStore.subscribe((st) => {
      const b = base.current, now = pickInputs(st)
      if (b && changedKeys(b, now).some((k) => !NOT_EDITS.has(k as string) && JSON.stringify(b[k as keyof Inputs]) !== JSON.stringify(now[k as keyof Inputs]))) { base.current = null; close(false) }
    })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => restore(), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onOpen?.(open) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  // Step 1's caption, from the engine's plot area and the confirmed road.
  useEffect(() => {
    if (!open || step !== null || !output) return
    const st = useStore.getState(), A = plotArea(output, st.zone?.far ?? 0)
    setCap({ t: 'Step 1 of 6 · Plot and road', s: `${A === null ? 'the plot' : `${whole(A)} m²`} on ${aOrAn(st.frontWidth ?? 0)} ${f2(st.frontWidth ?? 0)} m road`, x: 'The land as you drew it, with the road side marked in yellow.' })
  }, [open, step, output])

  /** Shows step k (0..4); returns how long it plays. */
  const show = (k: number): number => {
    if (!steps || !output) return 0
    cancelAnim()
    camera.floorsUpTo(null)
    const st = useStore.getState()
    st.setStacking(false)
    setStep(k)
    const ui = useUi.getState()
    if (k === 0) {
      st.setDesignsHidden('replay')
      const m = steps[0].mesh
      setCap({ t: 'Step 2 of 6 · Before any rule', s: 'the whole plot, before the shape rules', x: 'With none of the shape rules, the whole plot could be built on. Each rule now takes a piece away.' })
      if (m && !reduced()) {
        const t0 = performance.now()
        const frame = (now: number) => {
          const t = Math.min(1, (now - t0) / RISE_MS)
          useStore.getState().setStepMesh(risen(m, 1 - Math.pow(1 - t, 3)))
          if (t < 1) raf.current = requestAnimationFrame(frame)
        }
        raf.current = requestAnimationFrame(frame)
      } else st.setStepMesh(m ?? NOTHING)
      return 2400
    }
    if (k === 1) { st.setStepMesh(steps[1].mesh ?? NOTHING); ui.setRevealed(1); setCap({ t: 'Step 3 of 6 · Road setback', s: steps[1].sum, x: steps[1].sentence }); return PLAY_MS }
    if (k === 2) { st.setStepMesh(steps[2].mesh ?? NOTHING); ui.setRevealed(2); setCap({ t: 'Step 4 of 6 · Boundary clearance', s: steps[2].sum, x: steps[2].sentence }); return PLAY_MS }
    if (k === 3) {
      st.setStepMesh(steps[4].mesh ?? steps[3].mesh ?? NOTHING); ui.setRevealed(4)
      setCap({ t: 'Step 5 of 6 · Height', s: steps[3].sum, x: `${steps[3].sentence} ${steps[4].sum}: ${steps[4].sentence.charAt(0).toLowerCase()}${steps[4].sentence.slice(1)}` })
      return PLAY_MS + 600
    }
    // Step 6: Design A, floor by floor, inside the space that is left.
    st.setStepMesh(null); st.setDesignsHidden(null)
    const A = output.designs[0], N = A.floors.length
    const say = (i: number) => setCap({ t: 'Step 6 of 6 · Floor area', s: i < N ? `${i} of ${N} floors` : steps[5].sum, x: `Floors are stacked inside the space that is left, each ${f2(st.floorHeight)} m high, until a limit stops them.` })
    if (reduced()) { ui.setRevealed(7); say(N); return PLAY_MS }
    const bases = [...new Set(A.floors.map((f) => f.z0))].sort((x, y) => x - y)
    const every = N > 8 ? 200 : 420
    camera.floorsUpTo(-1); st.setStacking(true); say(0)
    bases.forEach((z, i) => timers.current.push(window.setTimeout(() => {
      const last = i === bases.length - 1
      camera.floorsUpTo(last ? null : z + 0.01)
      say(last ? N : i + 1)
      if (last) { useStore.getState().setStacking(false); useUi.getState().setRevealed(7) }
    }, (i + 1) * every)))
    return bases.length * every + 1600
  }

  const next = () => { if (!steps) return; stopPlay(); if (step === null) show(0); else if (step < STEPS - 1) show(step + 1); else close(true) }
  const playAll = () => {
    if (!steps) return
    if (playing) { stopPlay(); return }
    setPlaying(true)
    const run = (k: number) => {
      if (k >= STEPS) { setPlaying(false); close(true); return }
      const ms = show(k)
      playTimers.current.push(window.setTimeout(() => run(k + 1), reduced() ? 600 : ms))
    }
    run(step === null ? 0 : step + 1)
  }

  if (!open || !output || !steps || !cap) return null
  return (
    <div id="cap" className="glass" data-cap data-build-card data-step={step === null ? '1' : String(step + 2)} aria-live="polite">
      <div id="capT">{cap.t}</div>
      <div id="capS" data-build-sum>{cap.s}</div>
      <div id="capX">{cap.x}</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button type="button" className="go2" onClick={next}>
          <span>{step === null ? 'Begin' : 'Next'}</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
        <button type="button" className="tb" onClick={playAll}>{playing ? 'Pause' : 'Play all'}</button>
        <button type="button" className="tb" data-change-road style={{ marginLeft: 'auto' }} onClick={() => { restore(); setOpen(false); setStep(null); onRoad() }}>Change the road</button>
      </div>
    </div>
  )
}
