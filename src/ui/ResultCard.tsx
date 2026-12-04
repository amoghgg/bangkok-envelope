// Design step 5 (4 Dec): after the result. A floating card with Options A and B, the verdict, the height with
// a short "why are the neighbours taller" answer, and the checklist with an i on each line: the i moves the
// camera, replays that one rule on the map and explains it. An icon toolbar beside the map with tooltips.
// Any new action cancels a running replay cleanly; reduced motion shows final states.
import type React from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, buildInput } from '../state/store'
import type { Check } from '../state/engineClient'
import { camera } from '../map/MapView'
import { ledger } from '../rules/schema'
import { displayRuleName, rowText } from '../engine/display'
import { STATUS, classText } from './Checks'
import { rowValues } from './format'
import { pretty, gloss, verdictText } from './text'
import { buildNarration } from './buildNarration'
import { cameraFor, neighboursAnswer, replayStepFor } from './resultCardLogic'

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const a = (x: number) => Math.floor(x + 1e-9).toLocaleString('en-GB')
const m1 = (x: number) => x.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const nameOf = (k: Check) => displayRuleName(ledger.rules.find((r) => r.id === k.ruleId)?.name ?? k.label)
const BEFORE_MS = 700
const HOLD_MS = 2400

export function ResultCard({ hidden }: { hidden: boolean }) {
  const output = useStore((s) => s.output)
  const shown = useStore((s) => s.shownDesign)
  const plotRing = useStore((s) => s.plotRing)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const timers = useRef<number[]>([])
  const narration = useRef<ReturnType<typeof buildNarration> | null>(null)

  const cancel = () => {
    for (const t of timers.current) clearTimeout(t)
    timers.current = []
    const st = useStore.getState()
    if (st.stepMesh) st.setStepMesh(null)
    if (st.designsHidden === 'replay') st.setDesignsHidden(null)
  }
  // A new result (an edit) drops the narration and any replay; nothing replays on its own.
  useEffect(() => { narration.current = null; cancel(); setOpenKey(null) }, [output]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancel(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const design = output?.designs.find((d) => d.id === shown) ?? output?.designs[0]
  const why = useMemo(() => {
    const input = output ? buildInput(useStore.getState()) : null
    return input && output?.designs.length ? neighboursAnswer(input, output) : null
  }, [output])

  if (hidden || !output || !plotRing || !design) return null
  const v = verdictText(design.checks, nameOf)
  const failing = design.checks.some((k) => k.status === 'fail')

  const explain = (k: Check, key: string) => {
    cancel()
    camera.orbit(false)
    if (openKey === key) { setOpenKey(null); return }
    setOpenKey(key)
    const st = useStore.getState()
    const cam = cameraFor(k.ruleId)
    if (cam === 'road' && st.plotRing) camera.threeQuarter(st.plotRing, st.frontEdges)
    else if (cam === 'top') camera.top()
    else if (camera.isTop()) camera.tilt()
    const step = replayStepFor(k.ruleId)
    if (step === null) return
    if (!narration.current) { const input = buildInput(st); narration.current = input ? buildNarration(input, output) : null }
    const n = narration.current
    if (!n) return
    // Steps 1-4 of the rules are narration entries 1-4; entry 0 is the plot before any rule.
    const before = n[step - 1].mesh, after = n[step].mesh
    st.setDesignsHidden('replay')
    if (reduced() || !before) st.setStepMesh(after)
    else {
      st.setStepMesh(before)
      timers.current.push(window.setTimeout(() => useStore.getState().setStepMesh(after), BEFORE_MS))
    }
    timers.current.push(window.setTimeout(() => cancel(), (reduced() ? 0 : BEFORE_MS) + HOLD_MS))
  }

  return (
    <section className="result-card" aria-label="The result" data-result-card>
      {output.designs.length > 1 && (
        <div className="rcd-options" role="group" aria-label="Options">
          {output.designs.map((d) => (
            <button key={d.id} type="button" aria-pressed={design.id === d.id} onClick={() => { cancel(); setOpenKey(null); useStore.getState().setShownDesign(d.id) }}>
              Option {d.id}<span>{a(d.gfa)} m²</span>
            </button>
          ))}
        </div>
      )}
      <p className="rcd-sum" data-live-sum>{a(design.gfa)} m²</p>
      <p className="rcd-meta">
        {design.floors.length} floors · <span data-height>{m1(design.height)} m</span> · {pretty(classText(design.cls))}
      </p>
      {why && (
        <details className="rcd-why">
          <summary>Why are neighbours taller?</summary>
          <p>{why}</p>
        </details>
      )}
      <p className={`rcd-verdict ${failing ? 'st-fail' : v.items.length ? 'st-manual' : 'st-pass'}`} data-verdict>{v.head}</p>
      <ul className="rcd-checks" aria-label="Checklist">
        {design.checks.map((k, i) => {
          const key = `${k.ruleId}-${i}`
          const t = STATUS[k.status]
          const val = rowValues(k, 'row')
          const unit = pretty(`1 ${k.unit}`).slice(1)
          const lt = rowText(k.label)
          return (
            <li key={key} data-rule={k.ruleId} data-status={k.status}>
              <div className="rcd-row">
                <span className={`rcd-ic st-${k.status}`} aria-label={t.word} title={t.word}>{t.icon}</span>
                <span className="rcd-name">{nameOf(k)}</span>
                <span className="rcd-val">{val.measured === '-' ? '' : `${val.measured}${unit}`}</span>
                <button type="button" className="rcd-i" aria-expanded={openKey === key} aria-label={`About ${nameOf(k)}`} data-tip="Explain and show on the map" onClick={() => explain(k, key)}>i</button>
              </div>
              {openKey === key && (
                <div className="rcd-explain" data-explain>
                  <p>{gloss(pretty(lt.label))}</p>
                  {k.limit !== null && val.measured !== '-' && <p className="rcd-fig">{val.measured} {k.compare.replace('<=', '≤').replace('>=', '≥')} {val.limit}{unit}: {t.word}</p>}
                  <p className="rcd-src">{gloss(k.source)}</p>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const ICON: Record<string, React.ReactElement> = {
  '3d': <path d="M4 8l8-4 8 4-8 4-8-4zm0 0v8l8 4m0-8v8m8-12v8l-8 4" />,
  '2d': <path d="M4 4h16v16H4zM4 12h16M12 4v16" />,
  left: <path d="M9 7L4 12l5 5M4 12h11a5 5 0 015 5" />,
  right: <path d="M15 7l5 5-5 5M20 12H9a5 5 0 00-5 5" />,
  orbit: <><ellipse cx="12" cy="12" rx="9" ry="4" /><path d="M12 4v16" /></>,
  road: <path d="M8 3l-3 18M16 3l3 18M12 4v3m0 4v3m0 4v3" />,
  plot: <path d="M5 5h10l4 6-5 8H5zM15 5l4 6" />,
}

/** The icon toolbar: 2D or 3D, rotate left and right, orbit, change the road, new plot. */
export function MapToolbar({ onRoad, onNewPlot }: { onRoad: () => void; onNewPlot: () => void }) {
  const plotRing = useStore((s) => s.plotRing)
  const hasResult = useStore((s) => !!s.output?.designs.length)
  const [top, setTop] = useState(() => camera.isTop())
  const [orbiting, setOrbiting] = useState(false)
  useEffect(() => camera.onPitch(setTop), [])
  useEffect(() => camera.onOrbit(setOrbiting), [])
  const Btn = ({ id, tip, on, pressed, icon }: { id: string; tip: string; on: () => void; pressed?: boolean; icon: string }) => (
    <button type="button" className="tb-btn" data-tb={id} data-change-road={id === 'road' ? '' : undefined} aria-label={tip} data-tip={tip} aria-pressed={pressed} onClick={on}>
      <svg viewBox="0 0 24 24" aria-hidden>{ICON[icon]}</svg>
    </button>
  )
  return (
    <nav className="map-toolbar" aria-label="Map tools">
      {hasResult && <Btn id="view" tip={top ? 'Show in 3D' : 'Show from above (2D)'} on={() => { camera.orbit(false); if (top) camera.tilt(); else camera.top() }} icon={top ? '3d' : '2d'} />}
      {hasResult && !top && <Btn id="left" tip="Rotate left" on={() => camera.rotate(-45)} icon="left" />}
      {hasResult && !top && <Btn id="right" tip="Rotate right" on={() => camera.rotate(45)} icon="right" />}
      {hasResult && !top && !reduced() && <Btn id="orbit" tip={orbiting ? 'Stop orbiting' : 'Orbit round the plot'} pressed={orbiting} on={() => camera.orbit(!orbiting)} icon="orbit" />}
      {plotRing && <Btn id="road" tip="Change the road" on={() => { camera.orbit(false); onRoad() }} icon="road" />}
      <Btn id="plot" tip="New plot" on={() => { camera.orbit(false); onNewPlot() }} icon="plot" />
    </nav>
  )
}
