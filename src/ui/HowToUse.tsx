// Pillar 3, item 6: "How to use", a quiet header link that opens a short panel. A native modal dialog:
// focus moves into it and back to the link on close; Esc or the Close button closes it.
import { useEffect, useRef, useState } from 'react'
import { ESC, onEscape } from './keys'
import './pillar3.css'

export const HOW_TO_USE = [
  'Pick an example at the top, or click "Draw your own plot" and click each corner of your plot on the map.',
  'Close the plot by clicking the first point when it grows, or with Enter or double-click; Backspace removes the last point and Esc cancels.',
  'Click the side that faces the road, set the road\'s full width between the property lines, and press "Use this road".',
  '"Begin" walks through how the rules shape the plot; the large sentence says what limits it, and Options A and B show the two designs.',
  'Press the "i" on any check to see it on the map with its measured value, limit and Thai clause; "needs review" means a person must confirm it.',
  'If the map shows another road along a side, mark it as a road with its width, or say it is not a public road.',
  'Drag a corner to reshape the plot and Ctrl+Z (⌘Z on a Mac) to undo; the page address holds your inputs, so you can share it.',
]

export function HowToUse() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal?.()
    if (!open && d.open) d.close()
  }, [open])
  useEffect(() => (open ? onEscape(ESC.panel, () => { setOpen(false); return true }) : undefined), [open])

  return (
    <>
      <button type="button" className="btn quiet" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>How to use</button>
      <dialog ref={ref} className="howto" aria-labelledby="howto-title" onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === ref.current) setOpen(false) /* a click on the backdrop */ }}>
        <div className="sheet">
          <div className="top">
            <h2 id="howto-title">How to use</h2>
            <button type="button" className="btn small" onClick={() => setOpen(false)} autoFocus>Close</button>
          </div>
          <ol>{HOW_TO_USE.map((t, i) => <li key={i}>{t}</li>)}</ol>
        </div>
      </dialog>
    </>
  )
}
