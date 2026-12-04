// bangkok3.html (4 Dec): Amogh's prototype, made with the real engine. The caption card (bottom left), the
// panel (top right: seven rows, each with an i that moves the camera, replays its rule and explains it),
// the toolbar and the drawing bar (top left), the level buttons, the warning and the review note.
// Every figure shown is the engine's; any new action cancels a running replay; reduced motion shows end states.
import { SELF_X } from '../map/draw'
import { glossText } from './glossary'
import { ChooseSheet, sheetData } from './ChooseSheet'
import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { useStore, buildInput } from '../state/store'
import { camera } from '../map/MapView'
import { toLngLat } from '../state/localFrame'
import { ledger } from '../rules/schema'
import { displayRuleName, siteSentence } from '../engine/display'
import { pretty, verdictText } from './text'
import { buildNarration, type BuildStep } from './buildNarration'
import { PANEL_ROWS, ROW_MEANING, panelValues, optionLabel, f2, whole, parkingCap, loneNote, limitLine, mapKeyLines, RULE_OFF, plainSite } from './panelLogic'
import type { EngineOutput } from '../state/engineClient'
import { MISSING_ROADS_NOTE } from './RoadWarnings'

type Design = EngineOutput['designs'][number]
export type Cap = { t: string; s: string; x?: string; msg?: boolean; clamp?: boolean }

/** What the caption card and the panel show; not part of the inputs or the history. */
export const useUi = create<{
  cap: Cap | null; setCap(c: Cap | null): void
  /** Rows lit in the panel while the build plays (7: all). */
  revealed: number; setRevealed(n: number): void
  building: boolean; setBuilding(b: boolean): void
}>((set) => ({
  cap: null, setCap: (cap) => set({ cap }),
  revealed: 7, setRevealed: (revealed) => set({ revealed }),
  building: false, setBuilding: (building) => set({ building }),
}))

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const nameOf = (id: string, label: string) => displayRuleName(ledger.rules.find((r) => r.id === id)?.name ?? label)

export function plotArea(out: EngineOutput, far: number): number | null {
  const b = out.capacity?.byFar
  return b != null && Number.isFinite(b) && far > 0 ? b / far : null
}

/** The limit line for the current result (the engine's sentence, or the plain fallback in the L2 case). */
function limitNow(): string | null {
  const s = useStore.getState(), o = s.output, A = o?.designs[0]
  if (!o || !A || s.frontWidth === null) return null
  let top = 0
  const pos = o.mesh?.positions
  if (pos) for (let j = 2; j < pos.length; j += 3) top = Math.max(top, pos[j])
  const l = limitLine({ sentence: plainSite(siteSentence(o, s.frontWidth)), together: !!o.limit?.together, heightA: A.height, spaceTop: top })
  return l ? pretty(l.text) : null
}

export function resultCap(d: Design, count: number): Cap {
  return {
    t: `Result · Design ${d.id}`,
    clamp: true, // a long limit sentence must not grow the card over the map; the full one is in the panel
    s: `${whole(d.gfa)} m² · ${d.floors.length} floors · ${f2(d.height)} m`,
    x: d.id === 'A'
      ? limitNow() ?? `The largest building this search found. Press i on any line for how its number is made, click the building for its floors${count > 1 ? ', or compare Design B' : ''}.`
      : `${optionLabel(d)}: ${pretty(d.goal.split(':')[0])}. Press i on any line for how its number is made.`,
  }
}

/** The caption card. While the build plays, its own card stands here instead. */
export function Caption({ children }: { children?: React.ReactNode }) {
  const cap = useUi((s) => s.cap)
  if (!cap && !children) return null
  const capSeen = new Set<string>() // glossary: first occurrence per caption
  return (
    <div id="cap" className="glass" data-cap aria-live="polite">
      {cap && <><div id="capT">{cap.t}</div><div id="capS">{glossText(cap.s, capSeen)}</div><div id="capX" className={cap.msg ? 'msg' : cap.clamp ? 'clamp' : ''} title={cap.clamp ? cap.x : undefined} data-draw-message={cap.msg ? '' : undefined}>{cap.msg || cap.clamp ? cap.x ?? '' : glossText(cap.x ?? '', capSeen)}</div></>}
      {children}
    </div>
  )
}

/** Drawing: the caption says what a click does, the side's length and the area so far. */
export function DrawingCaption({ onPoints }: { onPoints(n: number): void }) {
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ hint: string; caption: string | null; message: string | null; points?: number } | null>).detail
      onPoints(d?.points ?? 0)
      if (!d) return
      const closing = d.caption === 'Click to close the plot'
      useUi.getState().setCap(d.message
        ? (d.message === SELF_X ? { t: 'Draw the plot again', s: 'its sides crossed', x: d.message, msg: true } : { t: 'That corner is not added', s: 'the sides would cross', x: d.message, msg: true })
        : !d.points ? { t: 'Draw the plot', s: 'click each corner of the land', x: 'Pick an empty piece of land. You can pan and zoom the map while you draw.' }
        : { t: closing ? 'Click to close the plot' : 'Click to add a corner · Backspace removes the last · Esc cancels', s: closing ? 'or press Enter' : pretty(d.caption ?? 'click the next corner'), x: d.hint })
    }
    window.addEventListener('drawing-state', on)
    return () => window.removeEventListener('drawing-state', on)
  }, [onPoints])
  return null
}

export function Panel({ hidden, onDetails }: { hidden: boolean; onDetails(s: 'checks' | 'rules' | 'switches' | 'method'): void }) {
  const output = useStore((s) => s.output)
  const shown = useStore((s) => s.shownDesign)
  const plotRing = useStore((s) => s.plotRing)
  const frontWidth = useStore((x) => x.frontWidth)
  // Amogh (4 Dec, 19:15): with a rule switched off the figures are not a design; the card says only that.
  const ruleOff = useStore((s) => s.designsHidden !== null && s.designsHidden !== 'replay')
  // Item 3 (19:45): a check chip with an i animation replays it on the main map (a second map view is too heavy).
  const explainRef = useRef<((k: number) => void) | null>(null)
  const [sheet, setSheet] = useState(false)
  useEffect(() => { const on = (e: Event) => { const k = (e as CustomEvent<number>).detail; if (typeof k === 'number') explainRef.current?.(k) }; window.addEventListener('preview-row', on); return () => window.removeEventListener('preview-row', on) }, [])
  const revealed = useUi((s) => s.revealed)
  const building = useUi((s) => s.building)
  const [active, setActive] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  const raf = useRef(0)
  const narration = useRef<BuildStep[] | null>(null)

  const design = output?.designs.find((d) => d.id === shown) ?? output?.designs[0]
  const cancel = () => {
    for (const t of timers.current) { clearTimeout(t); clearInterval(t) }
    timers.current = []
    cancelAnimationFrame(raf.current)
    const st = useStore.getState()
    // While the build plays, the space and the hidden design are the build's (item 7: a result arriving after
    // "Use this road" must not show the finished design at Step 1).
    if (!useUi.getState().building) {
      if (st.stepMesh) st.setStepMesh(null)
      if (st.flatSpace) st.setFlatSpace(false)
      if (st.designsHidden === 'replay') st.setDesignsHidden(null)
      if (st.stacking) { st.setStacking(false); camera.floorsUpTo(null) }
    }
    camera.plotTint(false)
    setActive(null)
  }
  // A new result (an edit) drops the narration and any replay; nothing replays on its own.
  // Keyed to the request: the limit arriving later fills in the same result and must not stop a replay.
  useEffect(() => { narration.current = null; cancel() }, [output?.requestId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancel(), []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!output || !plotRing || !design || !output.designs.length) return null
  if (ruleOff) return <div id="panel" className={`glass${hidden ? ' hidden' : ''}`} data-panel data-rule-off aria-hidden={hidden || undefined}><div id="verdict" role="status">{RULE_OFF}</div></div>
  // What limits this plot (Amogh, 4 Dec 16:10): the engine's sentence under the verdict; see limitLine.
  const A0 = output.designs[0]
  let spaceTop = 0
  const pos = output.mesh?.positions
  if (pos) for (let j = 2; j < pos.length; j += 3) spaceTop = Math.max(spaceTop, pos[j])
  const lim = A0 && frontWidth !== null ? limitLine({ sentence: plainSite(siteSentence(output, frontWidth)), together: !!output.limit?.together, heightA: A0.height, spaceTop }) : null
  const values = panelValues(design)
  const seen = new Set<string>() // glossary: first occurrence of each term on this card
  const v = verdictText(design.checks, (k) => nameOf(k.ruleId, k.label))
  const done = !building

  const explain = (k: number) => {
    // Every i panel opens with what the row means, in plain words (4 Dec, 16:10).
    const setCap = (c: Cap) => useUi.getState().setCap({ ...c, x: `${ROW_MEANING[k]}${c.x ? ` ${c.x}` : ''}` })
    cancel()
    if (!done) return
    camera.orbit(false)
    useStore.getState().setFloorMarks(false)
    setActive(k)
    const st = useStore.getState()
    const input = buildInput(st)
    if (!narration.current && input) narration.current = buildNarration(input, output)
    const n = narration.current
    const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, reduced() ? 0 : ms))
    const replay = (from: number, to: number) => {
      if (!n) return
      st.setDesignsHidden('replay')
      st.setStepMesh(n[from].mesh)
      later(() => useStore.getState().setStepMesh(n[to].mesh), 1500)
    }
    const check = (id: string) => design.checks.find((c) => c.ruleId === id)
    let hold = 7200
    // Views from above show the allowed space as flat outlines on the ground (4 Dec, 18:45).
    if (k === 0 || k === 1 || k === 5) st.setFlatSpace(true)
    if (k === 0) { camera.look('top'); replay(0, 1); setCap({ t: 'How far back from the road?', s: n?.[1].sum ?? values[0], x: `Seen from above, with the road side in yellow. ${n?.[1].sentence ?? ''}` }) }
    if (k === 1) { camera.look('top'); replay(1, 2); setCap({ t: 'How far from the neighbours?', s: n?.[2].sum ?? values[1], x: `Seen from above. ${n?.[2].sentence ?? ''}` }) }
    if (k === 2) { camera.look('side'); replay(2, 3); setCap({ t: 'How tall may the front be?', s: n?.[3].sum ?? values[2], x: `Seen from the side. ${n?.[3].sentence ?? ''} The height line uses the lowest over all the roads. ${MISSING_ROADS_NOTE}` }) }
    if (k === 3) { camera.look('side'); replay(3, 4); setCap({ t: 'What changes at 23 m?', s: n?.[4].sum ?? values[3], x: n?.[4].sentence ?? '' }) }
    if (k === 4) {
      camera.look('tilt')
      const bases = [...new Set(design.floors.map((f) => f.z0))].sort((x, y) => x - y)
      const N = design.floors.length
      const say = (i: number) => setCap({ t: 'How much floor in total?', s: i < N ? `${i} of ${N} floors` : n?.[5].sum ?? `${whole(design.gfa)} m²`, x: `Floors are stacked inside the space that is left, each ${f2(st.floorHeight)} m high, until a limit stops them.` })
      if (reduced()) say(N)
      else {
        st.setStacking(true); camera.floorsUpTo(-1); say(0)
        bases.forEach((z, i) => timers.current.push(window.setTimeout(() => {
          const last = i === bases.length - 1
          camera.floorsUpTo(last ? null : z + 0.01); say(Math.min(N, i + 1))
          if (last) { useStore.getState().setStacking(false); say(N) }
        }, 400 + (i + 1) * (N > 8 ? 200 : 420))))
        hold = 400 + bases.length * (N > 8 ? 200 : 420) + 4000
      }
    }
    if (k === 5) {
      camera.look('top'); camera.plotTint(true)
      const c = check('R-55-cl33') ?? check('BMA-52-1'), need = check('BMA-52-1')
      const plot = plotArea(output, st.zone?.far ?? 0)
      const open = typeof c?.measured === 'number' ? c.measured : null
      setCap({
        t: 'Is enough ground left open?',
        s: open === null ? values[5] : plot ? `${whole(open)} m² of ${whole(plot)} m² left open` : `${whole(open)} m²`,
        // Wording pass (19:45): "The rule asks for 30% of the plot, 583 m². This design leaves 583 m²."
        x: `Seen from above. Green is the plot; the building stands on the rest.${typeof need?.limit === 'number' ? ` The rule asks for ${plot ? `${Math.round((100 * need.limit) / plot)}% of the plot, ` : ''}${whole(need.limit)} m².${open !== null ? ` This design leaves ${whole(open)} m².` : ''}` : ''}`,
      })
    }
    if (k === 6) {
      camera.look('close')
      const c = check('PARK-BMA')
      setCap(parkingCap(c, design))
    }
    timers.current.push(window.setTimeout(() => { cancel(); camera.home(1600); useUi.getState().setCap(resultCap(design, output.designs.length)) }, reduced() ? hold : hold))
  }

  const setOpt = (id: string) => { cancel(); useStore.getState().setHiFloor(-1); useStore.getState().setShownDesign(id as never); const d = output.designs.find((x) => x.id === id); if (d) useUi.getState().setCap(resultCap(d, output.designs.length)) }

  explainRef.current = explain
  return (
    <div id="panel" className={`glass${hidden ? ' hidden' : ''}`} data-panel aria-hidden={hidden || undefined}>
      <div id="head">{done ? `Design ${design.id}` : 'Working it out.'}</div>
      {PANEL_ROWS.map((name, i) => (
        <div key={name} className={`row${done || i < revealed ? ' on' : ''}`} data-row={i}>
          <span>{glossText(name, seen)}</span><span className="v">{values[i]}</span>
          <button type="button" className="ib" aria-pressed={active === i} aria-label={`Show how ${name.toLowerCase()} is worked out`} disabled={!done} onClick={() => (active === i ? (cancel(), camera.home(), useUi.getState().setCap(resultCap(design, output.designs.length))) : explain(i))}>i</button>
        </div>
      ))}
      {done && output.designs.length > 1 && (
        <div className="opts" role="group" aria-label="Designs">
          {output.designs.map((d) => <button key={d.id} type="button" className={`opt${d.id === design.id ? ' on' : ''}`} aria-pressed={d.id === design.id} onClick={() => setOpt(d.id)}><b>{d.id}</b> {optionLabel(d)}</button>)}
        </div>
      )}
      {done && output.designs.length === 1 && <div className="opts" data-lone style={{ fontSize: 14, color: '#525150', lineHeight: 1.45 }}>{pretty(loneNote(output) ?? '')}</div>}
      {done && <div id="verdict" data-verdict>{glossText(pretty(v.head), seen)}
        {v.items.length > 0 && <ul className="vd-items" aria-label="Needs a person to confirm">{v.items.map((x) => <li key={x}>{pretty(x)}</li>)}</ul>}
      </div>}
      {/* 20:00: "Choose this design" replaces the Next steps box: a one-screen summary sheet for the selected design. */}
      {done && <div className="choose-row"><button type="button" className="go2" data-choose onClick={() => setSheet(true)}><span>Choose this design</span></button></div>}
      {sheet && done && <ChooseSheet design={design} data={sheetData(useStore.getState(), design, plotArea(output, useStore.getState().zone?.far ?? 0))} onBack={() => setSheet(false)} />}
      {done && lim && <div className="vd-limit" data-limit={lim.kind}>{lim.kind === 'limit' && <b>What limits this plot</b>}{glossText(pretty(lim.text), seen)}</div>}
      {done && (
        <div className="rcd-links">
          <button type="button" className="tb" onClick={() => onDetails('checks')}>All checks</button>
          <button type="button" className="tb" onClick={() => onDetails('rules')}>Rules that apply</button>
          <button type="button" className="tb" onClick={() => onDetails('switches')}>Rule switches</button>
          <button type="button" className="tb" onClick={() => onDetails('method')}>Method and limits</button>
        </div>
      )}
    </div>
  )
}

const svg = (d: React.ReactNode) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>

/** The toolbar, after a result: satellite or plan, 2D or 3D, rotate, orbit, the road, a new plot. */
export function TopBar({ onRoad, onNewPlot, onDetails }: { onRoad(): void; onNewPlot(): void; onDetails(): void }) {
  const sat = useStore((s) => s.satellite)
  const [orbiting, setOrbiting] = useState(false)
  useEffect(() => camera.onOrbit(setOrbiting), [])
  // Amogh (4 Dec, 19:15): each button's short label shows at once on hover and on keyboard focus (CSS, data-hint),
  // not the slow browser tooltip, so the buttons carry no title.
  return (
    <div id="bar" className="glass" data-bar>
      <span className="brand">Buildable Bangkok</span>
      <button type="button" className={`ic${sat ? ' on' : ''}`} data-title={sat ? 'Switch to the plan map' : 'Switch to the satellite photograph'} data-hint="Satellite photo" aria-label="Satellite or plan map" aria-pressed={sat} onClick={() => useStore.getState().setSatellite(!sat)}>{svg(<><path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="m3 13 9 5 9-5" /><path d="m3 17 9 5 9-5" opacity=".5" /></>)}</button>
      <button type="button" className="ic" data-title="Switch between 2D and 3D" data-hint="2D / 3D" aria-label="2D or 3D view" onClick={() => { camera.orbit(false); if (camera.isTop()) camera.home(900); else camera.top() }}>{svg(<><path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" /><path d="M3 7l9 5 9-5M12 12v10" /></>)}</button>
      <button type="button" className="ic" data-title="Rotate left" data-hint="Turn left" aria-label="Rotate left" onClick={() => camera.rotate(-45)}>{svg(<><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>)}</button>
      <button type="button" className="ic" data-title="Rotate right" data-hint="Turn right" aria-label="Rotate right" onClick={() => camera.rotate(45)}>{svg(<><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></>)}</button>
      {!reduced() && <button type="button" className={`ic${orbiting ? ' on' : ''}`} data-title="Orbit around the building" data-hint="Orbit" aria-label="Orbit" aria-pressed={orbiting} onClick={() => camera.orbit(!orbiting)}>{svg(<><ellipse cx="12" cy="12" rx="10" ry="4" /><circle cx="12" cy="12" r="2.5" fill="currentColor" /></>)}</button>}
      <span className="sep" />
      <button type="button" className="ic wide" data-title="Change the road side or width" data-hint="Road" aria-label="Change the road" data-change-road onClick={() => { camera.orbit(false); onRoad() }}>{svg(<path d="M7 3 4 21M17 3l3 18M12 4v3M12 11v3M12 18v3" />)}<span>Road</span></button>
      <button type="button" className="ic wide" data-title="Draw another plot" data-hint="New plot" aria-label="Draw another plot" onClick={() => { camera.orbit(false); useStore.getState().setSatellite(false); onNewPlot() }}>{svg(<><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Z" /><path d="m14 7 3 3" /></>)}<span>New plot</span></button>
      <button type="button" className="ic wide" data-title="Checks, rule switches, method, examples and help" data-hint="Details" aria-label="Details" onClick={onDetails}>{svg(<><path d="M4 6h16M4 12h16M4 18h10" /></>)}<span>Details</span></button>
    </div>
  )
}

/** While drawing: the name and "Undo last point". */
export function DrawTools({ points, onUndo }: { points: number; onUndo(): void }) {
  return (
    <div id="tools" className="glass" data-tools>
      <span className="brand">Buildable Bangkok</span>
      {points > 0 && <button type="button" className="tb" onClick={onUndo}>Undo last point</button>}
    </div>
  )
}

/** A click on the building: one button per floor beside it; a button picks that floor (green). */
export function Levels() {
  const on = useStore((s) => s.floorMarks)
  const output = useStore((s) => s.output)
  const shown = useStore((s) => s.shownDesign)
  const hi = useStore((s) => s.hiFloor)
  const [, tick] = useState(0)
  useEffect(() => (on ? camera.onMove(() => tick((n) => n + 1)) : undefined), [on])
  const d = output?.designs.find((x) => x.id === shown)
  if (!on || !d || !output || !d.floors.length) return null
  const ring = toLngLat(d.floors[0].ring as [number, number][], output.origin)
  let best: { x: number; y: number; k: number } | null = null
  for (const q of ring) { const a = camera.levelAnchor(q as [number, number]); if (a && (!best || a.x > best.x)) best = a }
  if (!best) return null
  const area = (r: [number, number][]) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1] } return Math.abs(a) / 2 }
  return (
    <div id="lv">
      {d.floors.map((f, i) => (
        <button key={i} type="button" className={`lvb${hi === i ? ' on' : ''}`} style={{ left: best!.x + 14, top: best!.y - (i + 0.5) * Math.max(3 * best!.k, 26) - 13 }}
          onClick={(e) => {
            e.stopPropagation()
            const next = hi === i ? -1 : i
            useStore.getState().setHiFloor(next)
            if (next >= 0) useUi.getState().setCap({ t: `Floor ${i + 1}`, s: `level +${f2(f.z0)} m · ${whole(area(f.ring as [number, number][]))} m²`, x: `Floor ${i + 1} of ${d.floors.length}, ${f2(f.z1 - f.z0)} m floor to floor.` })
            else useUi.getState().setCap(resultCap(d, output.designs.length))
          }}>{`L${i + 1}  +${f2(f.z0)} m`}</button>
      ))}
    </div>
  )
}

/** The amber warning, top centre. */
export function Warn({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return (
    <div id="warn" role="alert" data-zone-notice>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A5A00" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', marginTop: 1 }} aria-hidden="true"><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v5M12 18h.01" /></svg>
      <div>{children}</div>
      {onClose && <button type="button" className="warn-x" aria-label="Close this warning" onClick={onClose}>×</button>}
    </div>
  )
}

/** The neighbours stand up only on the satellite view; their heights are OpenStreetMap's or a guess. */
export function NeighbourLegend() {
  const sat = useStore((s) => s.satellite)
  if (!sat) return null
  return <div className="map-legend" aria-label="Map legend">Neighbouring buildings: height from OpenStreetMap where mapped, otherwise an estimated 9 m</div>
}

/** The key on the 3D view (Amogh, 4 Dec 16:10): always shown with a result. */
export function MapKey() {
  const shown = useStore((s) => s.shownDesign)
  const [g, b, help] = mapKeyLines(shown)
  return (
    <div className="map-key glass" aria-label="Key" data-map-key>
      <div><i className="sw sw-g" />{g}</div>
      <div><i className="sw sw-b" />{b}</div>
      <div className="key-help">{help}</div>
    </div>
  )
}
