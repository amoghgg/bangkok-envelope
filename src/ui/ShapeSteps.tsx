// Moment 1 (3 Dec): the rules cut the space. Each step is a real compute() result
// (meshOnly, the later shape rules switched off); each rule is also a manual switch.
import { useEffect, useMemo, useRef, useState } from 'react'
import { compute, type EngineResult } from '../engine/engine'
import { ruleOf, paramsOf } from '../engine/formulas'
import { SHAPE_STEPS, activeFor, type ShapeStepKey } from '../engine/steps'
import type { EngineInput } from '../state/engineClient'
import { useStore } from '../state/store'
import { pretty, gloss } from './text'

type On = Record<ShapeStepKey, boolean>
const ALL: On = { road: true, boundary: true, height: true, class: true }
const upTo = (k: number): On => Object.fromEntries(SHAPE_STEPS.map((s, i) => [s.key, i < k])) as On
// Pillar 2: metres with one decimal; areas floored to whole m2 (display only).
const m = (x: number | null | undefined) => (x == null ? '-' : x.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
const a = (x: number | null | undefined) => (x == null ? '-' : Math.floor(x + 1e-9).toLocaleString('en-GB'))
const STEP_MS = 1600
// The last replay request served; module-level so a request made before this panel mounts
// (a preset loads before its result arrives) is still served once.
let servedSeq = 0

/** Wording ruling (4 Dec): what the plot would hold with none of the shape rules, as one plain sentence. */
export function withoutThemText(area: number | null | undefined, height: number | null | undefined): string {
  return `Without the setbacks and the class cap, the whole plot, ${a(area)} m2, could be built on, up to ${m(height)} m, where the height line stands at the back of the plot.`
}

/** The caption of step `key`: the rule's name, its number for this plot and its clause. */
export function stepCaption(key: ShapeStepKey, r: EngineResult, roadWidth: number): string {
  const sh = r.shape!
  const src = (id: Parameters<typeof ruleOf>[0]) => ruleOf(id).source
  switch (key) {
    case 'road':
      return `Road setback: ${m(sh.frontSetback)} m from the front boundary on this ${m(roadWidth)} m road (${src('R-55-cl41')}).`
    case 'boundary':
      return sh.regime === 'large'
        ? `Boundary clearance: ${m(sh.otherClearance)} m from every boundary, the road side included, for a large building (${src('R-33-cl4')}).`
        : `Boundary clearance: ${m(sh.otherClearance)} m from the boundaries not on the road (${src('R-SMALL-SIDE')}; ${src('BMA-55')}).`
    case 'height':
    {
      // Wording ruling (4 Dec): one story with the map label and the check row. The line's height at the
      // setback line, and how fast it rises further back (ratio x (road + distance back)).
      const rise = sh.heightAtFrontFace != null && sh.frontSetback != null ? sh.heightAtFrontFace / (roadWidth + sh.frontSetback) : null
      return `Height line: at most 2 x the distance to the far side of the road: ${m(sh.heightAtFrontFace)} m at the setback line, ${m(sh.frontSetback)} m from the front boundary${rise ? `, rising ${rise.toLocaleString('en-GB', { maximumFractionDigits: 1 })} m for every 1 m further back` : ''} (${src('R-55-cl44')}).`
    }
    case 'class':
      return sh.classCap !== null
        ? `Class cap: under ${m(sh.classCap)} m, because a road under ${m(paramsOf('R-33-road').minRoad as number)} m allows only small buildings (${src('R-33-road')}).`
        : `Class cap: none here. This road allows large buildings (${src('R-33-road')}).`
  }
}

export function ShapeSteps({ input, regime }: { input: EngineInput; regime: 'small' | 'large' }) {
  const [on, setOn] = useState<On>(ALL)
  const [step, setStep] = useState<number | null>(null) // replay position, null when not replaying
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const replaySeq = useStore((s) => s.replaySeq)
  const run = (o: On) => compute({ ...input, active: activeFor(o, input.active), meshOnly: true, meshRegime: regime })

  // One real compute() per cumulative step, for the captions (step k = the first k rules applied).
  const steps = useMemo(() => SHAPE_STEPS.map((_, i) => run(upTo(i + 1))), [input, regime]) // eslint-disable-line react-hooks/exhaustive-deps
  const unconstrained = useMemo(() => run(upTo(0)), [input, regime]) // eslint-disable-line react-hooks/exhaustive-deps
  const allOn = SHAPE_STEPS.every((s) => on[s.key])
  const shown = useMemo(() => (allOn ? null : run(on)), [input, regime, on]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { useStore.getState().setStepMesh(shown?.mesh ?? null) }, [shown])
  // Group A3: the cards say why the designs are hidden.
  const NAMES: Record<ShapeStepKey, string> = { road: 'the road setback', boundary: 'the boundary clearance', height: 'the height line', class: 'the class cap' }
  const offNames = SHAPE_STEPS.filter((s) => !on[s.key]).map((s) => NAMES[s.key])
  const hiddenWhy = allOn ? null : step !== null ? 'replay' : offNames.join(' and ')
  useEffect(() => { useStore.getState().setDesignsHidden(hiddenWhy) }, [hiddenWhy])
  useEffect(() => () => { useStore.getState().setStepMesh(null); useStore.getState().setDesignsHidden(null); if (timer.current) clearTimeout(timer.current) }, [])

  const replay = () => {
    if (timer.current) clearTimeout(timer.current)
    const go = (k: number) => {
      setStep(k)
      setOn(upTo(k))
      if (k < SHAPE_STEPS.length) timer.current = setTimeout(() => go(k + 1), STEP_MS)
      else timer.current = setTimeout(() => setStep(null), STEP_MS)
    }
    go(0)
  }
  // Replay when a preset loads.
  useEffect(() => {
    if (replaySeq > servedSeq) { servedSeq = replaySeq; replay() }
  }, [replaySeq]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (k: ShapeStepKey) => { if (timer.current) clearTimeout(timer.current); setStep(null); setOn({ ...on, [k]: !on[k] }) }
  const w = input.roads.find((r) => r.fronting)?.width ?? input.roads[0].width
  const current = step === null ? null : step === 0 ? 'No rules yet: the whole plot.' : stepCaption(SHAPE_STEPS[step - 1].key, steps[step - 1], w)

  return (
    <section aria-label="How the rules shape this plot" className="section">
      <h2>How the rules shape this plot <button type="button" className="btn small" onClick={replay}>Replay</button></h2>
      <p role="status" aria-live="polite" className="small" style={{ minHeight: 36 }}>{gloss(pretty(current ?? (allOn ? 'All four applied: the green space is what the rules allow.' : 'Some rules are switched off: the green space ignores them, and no design is shown.')))}</p>
      <p className="xs muted">
        {pretty(withoutThemText(unconstrained.shape?.footprintArea, unconstrained.shape?.refHeight))} Untick a rule to see the space without it.
      </p>
      <ol className="steps">
        {SHAPE_STEPS.map((s, i) => (
          <li key={s.key} className={step === i + 1 ? 'now' : undefined}>
            <label className="check">
              <input type="checkbox" checked={on[s.key]} onChange={() => toggle(s.key)} />
              <span>{gloss(pretty(stepCaption(s.key, steps[i], w)))}</span>
            </label>
          </li>
        ))}
      </ol>
    </section>
  )
}
