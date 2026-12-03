// Pillar 3, items 1 and 2: undo and redo of the user's inputs (Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z, Ctrl+Y and
// two quiet buttons), and Esc to cancel a drawing in progress, returning to the plot before it.
// The history holds inputs only; a restored plot is put back on the map without counting as a new plot.
import { useEffect, useRef, useState } from 'react'
import type { DrawControl } from '../map/draw'
import { connectHistory, type HistoryControl, type Restored } from '../state/history'
import { ESC, inTextField, onEscape } from './keys'

export function UndoRedo({ draw }: { draw: DrawControl | null }) {
  const ctl = useRef<HistoryControl | null>(null)
  const [, bump] = useState(0)
  const drawRef = useRef(draw)
  drawRef.current = draw

  // Recording starts once the map is ready and the page has opened its plot (an example or a link), so
  // the first undo never empties the map the page opened with.
  const ready = !!draw
  useEffect(() => {
    if (!ready) return
    let off = () => {}
    const t = setTimeout(() => {
      const c = connectHistory()
      ctl.current = c
      off = c.onChange(() => bump((n) => n + 1))
      bump((n) => n + 1)
    }, 0)
    return () => { clearTimeout(t); off(); ctl.current?.dispose(); ctl.current = null }
  }, [ready])

  const showOnMap = (r: Restored | null) => {
    if (r?.plotChanged) drawRef.current?.show(r.ring)
  }
  const undo = () => showOnMap(ctl.current?.undo() ?? null)
  const redo = () => showOnMap(ctl.current?.redo() ?? null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || inTextField(e.target)) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      else if ((k === 'z' && e.shiftKey) || (k === 'y' && !e.shiftKey)) { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    // Esc while drawing: drop the half-drawn shape and go back to the plot before it, answers and all.
    const offEsc = onEscape(ESC.drawing, () => {
      const d = drawRef.current
      if (!d || !d.isDrawing()) return false
      if (d.cancelDrawing()) showOnMap(ctl.current?.back() ?? null)
      return true
    })
    return () => { window.removeEventListener('keydown', onKey); offEsc() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  const mod = mac ? '⌘' : 'Ctrl+'
  return (
    <span className="btn-row" role="group" aria-label="Undo and redo">
      <button type="button" className="btn quiet" disabled={!draw || !ctl.current?.canUndo()} onClick={undo} title={`Undo the last change to the inputs (${mod}Z)`} aria-keyshortcuts={mac ? 'Meta+Z' : 'Control+Z'}>Undo</button>
      <button type="button" className="btn quiet" disabled={!draw || !ctl.current?.canRedo()} onClick={redo} title={`Redo (${mac ? '⇧⌘Z' : 'Ctrl+Y'})`} aria-keyshortcuts={mac ? 'Shift+Meta+Z' : 'Control+Y'}>Redo</button>
    </span>
  )
}
