// Design step 3 (4 Dec): after the plot closes, and before anything is computed, one card asks which side
// faces the road (a click on the map; the map's road is picked by default) and the road's full width
// (0.5 m stepper and quick picks). Nothing is computed until "Use this road". "Change the road" reopens it.
import { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useStore, sideLabel, type AppState } from '../state/store'
import { camera } from '../map/MapView'
import { quietly } from '../state/history'
import { QUICK_WIDTHS, stepWidth, roadCardNeeded, defaultFrontEdge, tenMetreLine, roadCardCanConfirm } from './roadCardLogic'

const fmt = (w: number) => (Number.isInteger(w) ? String(w) : w.toFixed(1))

export function RoadCard({ forced, onClose, onConfirm, onRedraw }: { forced: boolean; onClose: () => void; onConfirm: (w: number) => void; onRedraw: () => void }) {
  const s = useStore(useShallow((x: AppState) => ({ plotRing: x.plotRing, zoneOk: x.zone !== null && !x.zoneNote, frontEdge: x.frontEdge, frontWidth: x.frontWidth, widthToConfirm: x.widthToConfirm, mapRoadEdges: x.mapRoadEdges, mapRoadNames: x.mapRoadNames })))
  const needed = roadCardNeeded({ ...s, drawing: false })
  const open = !!s.plotRing && s.zoneOk && (needed || forced)
  const [draft, setDraft] = useState<number | null>(s.frontWidth)
  const [text, setText] = useState(s.frontWidth === null ? '' : fmt(s.frontWidth))
  const setW = (w: number | null) => { setDraft(w); setText(w === null ? '' : fmt(w)) }

  // A new plot (or a reopened card) starts from what is in force.
  useEffect(() => { if (open) setW(useStore.getState().frontWidth) }, [open, s.plotRing])
  // The plot moves into the map space beside the card, so every side can be clicked.
  // Once per new plot (never while a corner is dragged), so the camera does not move under the cursor.
  const plotSeq = useStore((x) => x.plotSeq)
  const framedFor = useRef(-1)
  useEffect(() => {
    if (!open || !s.plotRing || framedFor.current === plotSeq) return
    framedFor.current = plotSeq
    camera.frameBeside(s.plotRing as [number, number][], 400 + 24 + 48 + 40)
  }, [open, s.plotRing, plotSeq])
  // The side along the map's road is picked by default, once per plot (so undo is not fought).
  const pickedFor = useRef<unknown>(null)
  useEffect(() => {
    if (!open || pickedFor.current === s.plotRing) return
    const d = defaultFrontEdge(s.frontEdge, s.mapRoadEdges)
    if (d === null) return
    pickedFor.current = s.plotRing
    if (d !== s.frontEdge) quietly(() => useStore.getState().setFrontEdge(d))
  }, [open, s.plotRing, s.frontEdge, s.mapRoadEdges])

  if (!open) return null
  const fromMap = s.frontEdge !== null && s.mapRoadEdges.includes(s.frontEdge) && !!s.mapRoadNames[s.frontEdge]
  const side = s.frontEdge === null ? null : sideLabel(useStore.getState(), s.frontEdge)
  const can = roadCardCanConfirm(s.frontEdge, draft)
  const confirm = () => { if (can) { onConfirm(draft!); onClose() } }

  return (
    <section className="road-card" role="dialog" aria-label="The road" data-road-card>
      <h2 className="rc-title">Which side faces the road?</h2>
      <p className="rc-line">
        {side === null ? 'Click the side of the plot that faces the road. It is drawn as a heavy line.'
          : <>Road side: <b>{side}</b>{fromMap ? ' (from the map; click another side to change it)' : ' (click another side to change it)'}.</>}
      </p>
      {s.widthToConfirm && s.frontWidth !== null && <p className="rc-line rc-ask">The plot moved since the width was entered. Is the road still {fmt(s.frontWidth)} m wide?</p>}
      <label className="rc-label" htmlFor="rc-width">Full width of the road, property line to property line</label>
      <div className="rc-stepper">
        <button type="button" className="rc-step" aria-label="0.5 m narrower" onClick={() => setW(stepWidth(draft, -1))}>−</button>
        <span className="rc-input"><input id="rc-width" type="number" inputMode="decimal" min={0.5} step={0.5} value={text} placeholder="e.g. 8"
          onChange={(e) => { setText(e.target.value); const v = Number(e.target.value); setDraft(e.target.value.trim() !== '' && Number.isFinite(v) && v > 0 ? v : null) }}
          onKeyDown={(e) => { if (e.key === 'Enter') confirm() }} /><span className="unit">m</span></span>
        <button type="button" className="rc-step" aria-label="0.5 m wider" onClick={() => setW(stepWidth(draft, 1))}>+</button>
      </div>
      <div className="rc-picks" role="group" aria-label="Quick picks">
        {QUICK_WIDTHS.map((w) => <button key={w} type="button" aria-pressed={draft === w} onClick={() => setW(w)}>{w} m</button>)}
      </div>
      <p className="rc-note">{tenMetreLine()}</p>
      <div className="rc-actions">
        <button type="button" className="rc-primary" disabled={!can} onClick={confirm}>Use this road</button>
        {!needed && <button type="button" className="rc-link" onClick={onClose}>Cancel</button>}
        <button type="button" className="rc-link" onClick={onRedraw}>Redraw the plot</button>
      </div>
    </section>
  )
}

/** Outside ย.10: a fixed amber notice on the map. The outline drawn is approximate (third-party, no licence). */
export function ZoneNotice() {
  const note = useStore((x) => x.zoneNote)
  if (!note) return null
  return (
    <div className="zone-notice" role="alert" data-zone-notice>
      <p>{note}</p>
      <p className="zn-small">The dashed line is zone ย.10, approximate: traced from a third-party extraction of the 2013 Bangkok city plan, not an official BMA boundary.</p>
    </div>
  )
}
