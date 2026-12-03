// Pillar 3, item 3 (docs/DESIGN.md "First-run strip": shown, dismissed). Three steps across the top of
// the map, so it never covers the answer in the panel. Dismissed once (button or Esc), never shown again.
import { useEffect, useState } from 'react'
import { FIRST_RUN_STEPS, browserStore, dismissFirstRun, firstRunShown } from './firstRun'
import { ESC, onEscape } from './keys'
import './pillar3.css'

export function FirstRunStrip() {
  const [shown, setShown] = useState(() => firstRunShown(browserStore()))
  const dismiss = () => { dismissFirstRun(browserStore()); setShown(false) }
  useEffect(() => (shown ? onEscape(ESC.strip, () => { dismiss(); return true }) : undefined), [shown])
  if (!shown) return null
  return (
    <div className="first-run" role="region" aria-label="How to start">
      <ol>
        {FIRST_RUN_STEPS.map((t, i) => <li key={i}><span className="n" aria-hidden>{i + 1}</span>{t}</li>)}
      </ol>
      <button type="button" className="btn quiet" onClick={dismiss} aria-label="Dismiss these steps (they will not be shown again)">Dismiss</button>
    </div>
  )
}
