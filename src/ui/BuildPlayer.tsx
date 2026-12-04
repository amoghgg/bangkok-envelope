// Design step 4 (4 Dec): the build plays itself. After the road is confirmed, a card offers "Begin" (then
// "Next" for each step) or "Play all". Each step: its number, the sum with the confirmed road width, one plain
// sentence; on the map the allowed space rises, is cut rule by rule, and Design A's floors stack.
// Any new action cancels a running animation cleanly; reduced motion shows each step's final state;
// an edit never replays it (the card closes and the result stays).
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, buildInput } from '../state/store'
import { changedKeys, pickInputs, type Inputs } from '../state/history'
import { camera } from '../map/MapView'
import { buildNarration, type BuildStep } from './buildNarration'

type Mesh = { positions: Float32Array; indices: Uint32Array }
const PLAY_MS = 2600
const RISE_MS = 900
const FLOOR_MS = 110

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** The mesh with every height scaled by t (0..1): the space rising. */
function risen(m: Mesh, t: number): Mesh {
  const p = new Float32Array(m.positions)
  for (let i = 2; i < p.length; i += 3) p[i] *= t
  return { positions: p, indices: m.indices }
}

export function BuildPlayer({ offer, onDone, onOpen }: { offer: number; onDone: () => void; onOpen?: (open: boolean) => void }) {
  const output = useStore((s) => s.output)
  const [step, setStep] = useState<number | null>(null) // null: the offer; 0..5: the step shown
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const raf = useRef(0)
  const timers = useRef<number[]>([])
  const playTimers = useRef<number[]>([])
  const base = useRef<Inputs | null>(null)

  const steps: BuildStep[] | null = useMemo(() => {
    if (!open || !output) return null
    const input = buildInput(useStore.getState())
    return input ? buildNarration(input, output) : null
  }, [open, output])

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
    useStore.getState().setStacking(false)
    useStore.getState().setStepMesh(null)
    useStore.getState().setDesignsHidden(null)
  }
  const close = () => { restore(); setOpen(false); setStep(null); setPlaying(false); onDone() }

  // A new offer (the road was just confirmed) opens the card for that result.
  useEffect(() => { if (offer > 0) { setOpen(true); setStep(null); setPlaying(false); base.current = pickInputs(useStore.getState()) } }, [offer])
  // An edit (any input changes value) closes the card with nothing replayed; the result stays.
  useEffect(() => {
    if (!open) return
    return useStore.subscribe((st) => {
      const b = base.current, now = pickInputs(st)
      if (b && changedKeys(b, now).some((k) => JSON.stringify(b[k as keyof Inputs]) !== JSON.stringify(now[k as keyof Inputs]))) { base.current = null; close() }
    })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => restore(), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onOpen?.(open) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const show = (k: number) => {
    if (!steps) return
    cancelAnim()
    camera.floorsUpTo(null)
    useStore.getState().setStacking(false)
    const s = steps[k]
    setStep(k)
    const st = useStore.getState()
    if (s.mesh) {
      st.setDesignsHidden('replay')
      if (k === 0 && !reduced()) {
        // The allowed space rises from the ground.
        const m = s.mesh, t0 = performance.now()
        const frame = (now: number) => {
          const t = Math.min(1, (now - t0) / RISE_MS)
          useStore.getState().setStepMesh(risen(m, 1 - Math.pow(1 - t, 3)))
          if (t < 1) raf.current = requestAnimationFrame(frame)
        }
        raf.current = requestAnimationFrame(frame)
      } else st.setStepMesh(s.mesh)
    } else {
      // Design A, floor by floor.
      st.setStepMesh(null)
      st.setDesignsHidden(null)
      const A = output?.designs[0]
      if (A && !reduced()) {
        // Each floor appears once the cutoff passes its base.
        const bases = [...new Set(A.floors.map((f) => f.z0))].sort((x, y) => x - y)
        camera.floorsUpTo(-1)
        st.setStacking(true)
        bases.forEach((z, i) => timers.current.push(window.setTimeout(() => {
          const last = i === bases.length - 1
          camera.floorsUpTo(last ? null : z + 0.01)
          if (last) useStore.getState().setStacking(false)
        }, (i + 1) * FLOOR_MS)))
      }
    }
  }

  const begin = () => { if (!steps) return; stopPlay(); if (camera.isTop()) camera.tilt(); show(0) }
  const next = () => { if (!steps) return; stopPlay(); if (step === null) begin(); else if (step < steps.length - 1) show(step + 1); else close() }
  const playAll = () => {
    if (!steps) return
    stopPlay()
    if (camera.isTop()) camera.tilt()
    setPlaying(true)
    const from = step === null ? 0 : Math.min(step + 1, steps.length - 1)
    show(from)
    for (let k = from + 1; k < steps.length; k++) playTimers.current.push(window.setTimeout(() => show(k), (k - from) * PLAY_MS))
    playTimers.current.push(window.setTimeout(() => setPlaying(false), (steps.length - from - 1) * PLAY_MS + 200))
  }

  if (!open || !output || !steps) return null
  const s = step === null ? null : steps[step]
  return (
    <section className="build-card" role="dialog" aria-label="The build" data-build-card data-step={step === null ? 'offer' : String(step + 1)}>
      {s === null ? (
        <>
          <h2 className="bc-title">See how the rules shape this plot</h2>
          <p className="bc-sentence">Six steps: the plot, four rules, then Design A floor by floor.</p>
        </>
      ) : (
        <>
          <p className="bc-step">Step {s.n} of {steps.length} · {s.title}</p>
          <p className="bc-sum" data-build-sum>{s.sum}</p>
          <p className="bc-sentence">{s.sentence}</p>
        </>
      )}
      <div className="bc-actions">
        <button type="button" className="rc-primary" onClick={next}>{step === null ? 'Begin' : step === steps.length - 1 ? 'Done' : 'Next'}</button>
        {!playing && (step === null || step < steps.length - 1) && <button type="button" className="rc-link" onClick={playAll}>Play all</button>}
        {step !== steps.length - 1 && <button type="button" className="rc-link" onClick={close}>Skip to the result</button>}
      </div>
    </section>
  )
}
