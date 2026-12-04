// Design step 2 (4 Dec): what the reader sees while drawing. One hint line (keys named only when they can
// act), the side being drawn and the running area beside the cursor's line, a plain message when a point is
// refused; and, the first time, a short tutorial card that must be dismissed before drawing starts.
import { useEffect, useState } from 'react'
import { browserStore } from './firstRun'

type DrawingState = { hint: string; caption: string | null; message: string | null } | null

export function DrawingBar() {
  const [s, setS] = useState<DrawingState>(null)
  useEffect(() => {
    const on = (e: Event) => setS((e as CustomEvent<DrawingState>).detail)
    window.addEventListener('drawing-state', on)
    return () => window.removeEventListener('drawing-state', on)
  }, [])
  if (!s) return null
  return (
    <div className="drawing-bar" role="status" aria-live="polite">
      {s.caption && <p className="drawing-caption" data-draw-caption>{s.caption}</p>}
      {s.message && <p className="drawing-message" data-draw-message>{s.message}</p>}
      <p className="drawing-hint">{s.hint}</p>
    </div>
  )
}

const KEY = 'envelope.drawTutorialSeen'
export const TUTORIAL_STEPS = [
  'Click each corner of your plot on the map.',
  'Close it: click the first point when it grows, press Enter, or double-click.',
  'Backspace removes the last point, Esc cancels. Drag a corner later to adjust it.',
] as const

export function tutorialSeen(): boolean {
  try { return browserStore()?.getItem(KEY) === '1' } catch { return false }
}
export function markTutorialSeen(): void {
  try { browserStore()?.setItem(KEY, '1') } catch { /* shown again next visit */ }
}

/** A looping drawing of a plot being drawn and closed (static under reduced motion). */
function Loop() {
  return (
    <svg className="tut-loop" viewBox="0 0 200 120" aria-hidden>
      <rect x="0" y="0" width="200" height="120" rx="6" fill="#E4E3DB" />
      <path className="tut-road" d="M0 104 H200" stroke="#FEFEFE" strokeWidth="10" />
      <polygon className="tut-fill" points="40,30 150,24 162,88 46,92" fill="#95D7A2" />
      <polyline className="tut-line" points="40,30 150,24 162,88 46,92 40,30" fill="none" stroke="#141210" strokeWidth="2" />
      {[[40, 30], [150, 24], [162, 88], [46, 92]].map(([x, y], i) => (
        <circle key={i} className={`tut-pt tut-pt${i}`} cx={x} cy={y} r={i === 0 ? 5 : 3.5} fill="#FEFEFE" stroke={i === 0 ? '#004E23' : '#141210'} strokeWidth={i === 0 ? 2.5 : 1.5} />
      ))}
      <circle className="tut-close" cx="40" cy="30" r="8" fill="#004E23" />
    </svg>
  )
}

export function DrawTutorial({ onDone }: { onDone: () => void }) {
  const done = () => { markTutorialSeen(); onDone() }
  return (
    <div className="tut-backdrop">
      <div className="tut-card" role="dialog" aria-modal="true" aria-label="How to draw your plot">
        <Loop />
        <ol className="tut-steps">{TUTORIAL_STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
        <button type="button" className="btn primary" onClick={done} autoFocus>Got it</button>
      </div>
    </div>
  )
}
