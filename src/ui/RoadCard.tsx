// Design step 3 (4 Dec): after the plot closes, and before anything is computed, one card asks which side
// faces the road (a click on the map; the map's road is picked by default) and the road's full width
// (0.5 m stepper and quick picks). Nothing is computed until "Use this road". "Change the road" reopens it.
import { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useStore, sideLabel, type AppState } from '../state/store'
import { camera } from '../map/MapView'
import { quietly } from '../state/history'
import { useUi, Warn } from './Proto'
import { parameterDefaults } from '../rules/schema'
import { QUICK_WIDTHS, stepWidth, roadCardNeeded, defaultFrontEdge, tenMetreLine, roadCardCanConfirm } from './roadCardLogic'

const fmt = (w: number) => w.toFixed(2)

export function RoadCard({ forced, onClose, onConfirm, onRedraw }: { forced: boolean; onClose: () => void; onConfirm: (w: number) => void; onRedraw: () => void }) {
  const s = useStore(useShallow((x: AppState) => ({ plotRing: x.plotRing, zoneOk: x.zone !== null && !x.zoneNote, frontEdge: x.frontEdge, roadCheckPending: x.roadCheckPending, frontWidth: x.frontWidth, widthToConfirm: x.widthToConfirm, mapRoadEdges: x.mapRoadEdges, mapRoadNames: x.mapRoadNames })))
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
  // Subscribed, so a click shows at once (4 Dec: a one-off getState read left the buttons stale until the road side changed).
  const use = useStore((x) => x.use)
  const flat = useStore((x) => x.avgFlatSize)
  const framedFor = useRef(-1)
  useEffect(() => {
    if (!open || !s.plotRing || framedFor.current === plotSeq) return
    framedFor.current = plotSeq
    camera.frameBeside(s.plotRing as [number, number][], 60, 340 + 16 + 60)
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

  // bangkok3.html: "The road it faces", top left; the caption card says what to do.
  return (
    <div id="rw" className="glass" role="dialog" aria-label="The road" data-road-card>
      <RoadCaption width={draft} side={side} fromMap={fromMap} />
      <div className="rw-title">The road it faces</div>
      <div className="rw-line">1. Click the side of the plot on the road. 2. Set the road width.</div>
      {s.frontEdge === null && s.roadCheckPending && <div className="rw-line" data-road-pending>Looking for the road on the map (it is read at street level; zoom in if this stays).</div>}
      {s.frontEdge === null && !s.roadCheckPending && !(s.mapRoadEdges?.length) && <div className="rw-line" data-no-road><b>No road found next to this plot. Click the side that faces the road and set its width.</b></div>}
      {s.widthToConfirm && s.frontWidth !== null && <div className="rw-line">The plot moved since the width was entered. Is the road still {fmt(s.frontWidth)} m wide?</div>}
      <div className="rw-step">
        <button type="button" className="ic" aria-label="Narrower by half a metre" onClick={() => setW(stepWidth(draft, -1))}>−</button>
        <div className="rw-v"><input id="rc-width" aria-label="Full width of the road, property line to property line" type="number" inputMode="decimal" min={0.5} step={0.5} value={text} placeholder="–"
          onChange={(e) => { setText(e.target.value); const v = Number(e.target.value); setDraft(e.target.value.trim() !== '' && Number.isFinite(v) && v > 0 ? v : null) }}
          onBlur={() => { if (draft !== null) setText(draft.toFixed(2)) }}
          onKeyDown={(e) => { if (e.key === 'Enter') confirm() }} /> m</div>
        <button type="button" className="ic" aria-label="Wider by half a metre" onClick={() => setW(stepWidth(draft, 1))}>+</button>
      </div>
      <div className="rw-picks" role="group" aria-label="Quick picks">
        {PICKS.map((w) => <button key={w} type="button" className={`ic${draft === w ? ' on' : ''}`} aria-pressed={draft === w} onClick={() => setW(w)}>{w}</button>)}
      </div>
      <div className="rw-use" role="group" aria-label="Building type">
        <span className="lbl">Building type</span>
        <button type="button" className={`ic${use === 'condo' ? ' on' : ''}`} aria-pressed={use === 'condo'} onClick={() => useStore.getState().setUse('condo')}>Condominium</button>
        <button type="button" className={`ic${use === 'office' ? ' on' : ''}`} aria-pressed={use === 'office'} onClick={() => useStore.getState().setUse('office')}>Office</button>
        {use === 'condo' && <label className="lbl" style={{ width: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>Average flat size
          <input type="number" min={parameterDefaults.minAvgFlatSize as number} step={1} placeholder="not given" value={flat ?? ''} aria-label="Average flat size in square metres"
            onChange={(e) => useStore.getState().setAvgFlatSize(e.target.value === '' ? null : Number(e.target.value))} /> m²</label>}
      </div>
      <div className="rw-actions">
        <button type="button" className="go2" disabled={!can} onClick={confirm}><span>Use this road</span></button>
        {!needed && <button type="button" className="tb" onClick={onClose}>Cancel</button>}
        <button type="button" className="tb" onClick={onRedraw}>Redraw the plot</button>
      </div>
    </div>
  )
}

const PICKS = QUICK_WIDTHS.filter((w) => w <= 20)

function RoadCaption({ width, side, fromMap }: { width: number | null; side: string | null; fromMap: boolean }) {
  useEffect(() => {
    useUi.getState().setCap({
      t: 'Which road does it face?',
      s: width === null ? 'set the width' : `${width.toFixed(2)} m wide`,
      x: `${side === null ? 'Click the side of the plot that faces the road; it is drawn in black.' : `Road side: ${side}${fromMap ? ' (from the map)' : ''}; click another side to change it.`} Then set the road's full width, from property line to property line. ${tenMetreLine()}`,
    })
  }, [width, side, fromMap])
  return null
}

/** Outside ย.10: a fixed amber notice on the map. The outline drawn is approximate (third-party, no licence). */
export function ZoneNotice() {
  const note = useStore((x) => x.zoneNote)
  if (!note) return null
  return (
    <Warn>
      <p>{note}</p>
      <div className="actions"><button type="button" className="tb" onClick={() => camera.demoArea()}>Go to the covered area</button></div>
      <p style={{ fontSize: 12, color: '#5E5B56', marginTop: 6 }}>The dashed line is zone ย.10, approximate: traced from a third-party extraction of the 2013 Bangkok city plan, not an official BMA boundary.</p>
    </Warn>
  )
}
