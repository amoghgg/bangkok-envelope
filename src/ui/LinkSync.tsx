// Pillar 3, item 4: keeps the inputs in the address (#v1=...) and opens a link's inputs on load.
// What is and is not in the link: src/state/link.ts (answers about mapped roads are given again).
import { useEffect, useRef, useState } from 'react'
import type { DrawControl } from '../map/draw'
import { camera } from '../map/MapView'
import { useStore } from '../state/store'
import { decodeLink, encodeLink, linkStateOf, type LinkState } from '../state/link'
import { PRESETS } from '../state/presets'
import './pillar3.css'

/** The link to the current inputs, or the page address when there is no plot. */
export function currentLink(): string {
  const s = linkStateOf(useStore.getState())
  return `${location.origin}${location.pathname}${s ? encodeLink(s) : ''}`
}

function applyState(s: LinkState, draw: DrawControl, onExample: (id: string) => boolean) {
  const st = () => useStore.getState()
  const preset = s.example ? PRESETS.find((p) => p.id === s.example) : undefined
  // An unchanged example opens as the example (its tab and note); anything else opens as a drawn plot.
  if (!(preset && onExample(preset.id))) {
    camera.frame(s.ring)
    draw.show(s.ring)
    st().setPlot(s.ring, 'new')
    if (s.front !== null) st().setFrontEdge(s.front)
    st().setFrontWidth(s.width)
    st().setUse(s.use)
  }
  st().setAvgFlatSize(s.flat)
  st().setFloorHeight(s.floorHeight)
  st().setOverrun(s.overrun)
  for (const r of s.roads) { st().addRoadEdge(r.edge); st().setRoadWidth(r.edge, r.width) }
}

export function LinkSync({ draw, onExample }: { draw: DrawControl | null; onExample: (id: string) => boolean }) {
  const [note, setNote] = useState<string | null>(null)
  const opened = useRef(false)
  const ex = useRef(onExample)
  ex.current = onExample

  useEffect(() => {
    if (!draw || opened.current) return
    opened.current = true
    const open = (hash: string, first: boolean) => {
      const d = decodeLink(hash)
      if (d.ok) { setNote(null); applyState(d.state, draw, (id) => ex.current(id)); return }
      if (d.reason !== 'empty') setNote(`The link could not be opened: ${d.reason}. ${first ? 'The first example is shown instead.' : 'Nothing was changed.'}`)
    }
    open(location.hash, true)
    const onHash = () => {
      const s = linkStateOf(useStore.getState())
      if (s && location.hash === encodeLink(s)) return
      open(location.hash, false)
    }
    window.addEventListener('hashchange', onHash)

    // Keep the address up to date with the inputs (replaceState: no history entry per keystroke).
    let t = 0
    const write = () => {
      t = 0
      const s = linkStateOf(useStore.getState())
      const h = s ? encodeLink(s) : ''
      if (h === location.hash || (!h && !location.hash)) return
      history.replaceState(history.state, '', h || `${location.pathname}${location.search}`)
    }
    write()
    const unsub = useStore.subscribe((s, p) => {
      if (s.plotRing === p.plotRing && s.frontEdge === p.frontEdge && s.frontWidth === p.frontWidth && s.use === p.use &&
          s.avgFlatSize === p.avgFlatSize && s.floorHeight === p.floorHeight && s.overrun === p.overrun && s.sideRoads === p.sideRoads) return
      if (!t) t = window.setTimeout(write, 250)
    })
    return () => { window.removeEventListener('hashchange', onHash); unsub(); if (t) clearTimeout(t) }
  }, [draw])

  if (!note) return null
  return (
    <p className="p3-line" role="status">
      <span>{note}</span>
      <button type="button" className="btn quiet small" onClick={() => setNote(null)}>Hide</button>
    </p>
  )
}
