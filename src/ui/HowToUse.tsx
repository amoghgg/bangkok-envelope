// Pillar 3, item 6: "How to use", a quiet header link that opens a short panel. A native modal dialog:
// focus moves into it and back to the link on close; Esc or the Close button closes it.
import { useEffect, useRef, useState } from 'react'
import { ESC, onEscape } from './keys'
import './pillar3.css'

export const HOW_TO_USE = [
  'Pick an example at the top, or click "Draw your own plot" and click each corner of your plot on the map, then the first corner again to close it.',
  'Click the side of the plot that faces the road, and enter the road\'s full width between the property lines.',
  'The large sentence says what limits the plot; Design A has the most floor area, Design B is an alternative, and clicking a card shows it in 3D.',
  'Open any check for its measured value, limit, working and the Thai clause; "needs review" means a person must confirm it.',
  'If the map shows another road along a side, mark it as a road with its width, or say it is not a public road.',
  'Drag the corners to reshape the plot; Ctrl+Z (⌘Z on a Mac) undoes a change, and Esc stops a drawing.',
  'The page address holds your inputs: share it, or use "Copy summary" for the result in words.',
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
