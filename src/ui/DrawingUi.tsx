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
  'Click each corner of the land, one after another.',
  'Click the first point again to close the plot.',
  'Backspace removes the last corner. Esc cancels.',
] as const

export function tutorialSeen(): boolean {
  try { return browserStore()?.getItem(KEY) === '1' } catch { return false }
}
export function markTutorialSeen(): void {
  try { browserStore()?.setItem(KEY, '1') } catch { /* shown again next visit */ }
}

/** bangkok3.html: a plot being drawn by a pointer, in a loop. */
function Loop() {
  const d = 'M60 40 L230 28 L250 110 L50 120 Z'
  const pts: [number, number, number][] = [[60, 40, 0.08], [230, 28, 0.32], [250, 110, 0.48], [50, 120, 0.72]]
  return (
    <svg viewBox="0 0 300 150" style={{ width: '100%', borderRadius: 8, background: '#E4E3DB', display: 'block' }} aria-hidden>
      <path d={d} fill="rgba(149,215,162,.35)" stroke="#A7A6A2" strokeDasharray="4 4" />
      <path d={d} fill="none" stroke="#004E23" strokeWidth="2.5" pathLength={100} strokeDasharray="100" strokeDashoffset="100">
        <animate attributeName="stroke-dashoffset" values="100;100;0;0" keyTimes="0;0.08;0.85;1" dur="5s" repeatCount="indefinite" />
      </path>
      {pts.map(([x, y, k]) => (
        <circle key={x} cx={x} cy={y} r="5" fill="#FEFEFE" stroke="#004E23" strokeWidth="2.5" opacity="0">
          <animate attributeName="opacity" values="0;0;1;1" keyTimes={`0;${k};${k + 0.01};1`} dur="5s" repeatCount="indefinite" />
        </circle>
      ))}
      <g>
        <animateMotion dur="5s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;0.08;0.85;1" calcMode="linear" path={d} />
        <path d="M0 0 L0 17 L5 13 L8 20 L11 19 L8 12 L14 12 Z" fill="#141210" stroke="#FEFEFE" strokeWidth="1.2" />
      </g>
    </svg>
  )
}

export function DrawTutorial({ onDone }: { onDone: () => void }) {
  const done = () => { markTutorialSeen(); onDone() }
  return (
    <div id="tut" className="glass" role="dialog" aria-label="How to draw a plot" data-tut>
      <div className="tut-title">How to draw a plot</div>
      <Loop />
      <ol className="tut-ol">{TUTORIAL_STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
      <button type="button" className="go2" onClick={done} autoFocus><span>Got it</span></button>
    </div>
  )
}
