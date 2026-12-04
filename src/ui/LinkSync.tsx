// Pillar 3, item 4: opens a link's inputs (#v1=...) on load. Clean address bar (Amogh, 4 Dec): while the reader works
// the inputs are kept in sessionStorage (a reload reopens them), not in the address; Copy link gives the full link.
// What is and is not in the link: src/state/link.ts (answers about mapped roads are given again).
import { useEffect, useRef, useState } from 'react'
import type { DrawControl } from '../map/draw'
import { camera } from '../map/MapView'
import { useStore } from '../state/store'
import { decodeLink, encodeLink, linkStateOf, openLinkInputs, type LinkState } from '../state/link'
import { PRESETS } from '../state/presets'
import './pillar3.css'

const SESSION_KEY = 'envelope.link'
const session = () => { try { return window.sessionStorage } catch { return null } }

/** The link to the current inputs, or the page address when there is no plot. */
export function currentLink(): string {
  const s = linkStateOf(useStore.getState())
  return `${location.origin}${location.pathname}${s ? encodeLink(s) : ''}`
}

function applyState(s: LinkState, draw: DrawControl, onExample: (id: string) => boolean) {
  const preset = s.example ? PRESETS.find((p) => p.id === s.example) : undefined
  // An unchanged example opens as the example (its tab and note); anything else opens as a drawn plot.
  const asExample = !!preset && onExample(preset.id)
  if (!asExample) {
    camera.frame(s.ring)
    draw.show(s.ring)
  }
  openLinkInputs(s, asExample)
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
    const sessionStorage = session() ?? { getItem: () => null, setItem: () => {} }
    const clean = () => { if (location.hash) history.replaceState(history.state, '', `${location.pathname}${location.search}`) }
    open(location.hash || sessionStorage.getItem(SESSION_KEY) || '', true)
    clean()
    const onHash = () => {
      if (!location.hash) return
      open(location.hash, false)
      clean()
    }
    window.addEventListener('hashchange', onHash)

    // Keep the session up to date with the inputs, for a reload (the address stays clean).
    let t = 0
    const write = () => {
      t = 0
      const s = linkStateOf(useStore.getState())
      const h = s ? encodeLink(s) : ''
      sessionStorage.setItem(SESSION_KEY, h)
    }
    write()
    const unsub = useStore.subscribe((s, p) => {
      if (s.plotRing === p.plotRing && s.frontEdge === p.frontEdge && s.frontWidth === p.frontWidth && s.use === p.use &&
          s.avgFlatSize === p.avgFlatSize && s.floorHeight === p.floorHeight && s.overrun === p.overrun && s.sideRoads === p.sideRoads && s.widthToConfirm === p.widthToConfirm) return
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

/** Copy link (Amogh, 4 Dec): the full link to the current inputs on the clipboard, in the same format as before. */
export function CopyLink() {
  const [said, setSaid] = useState<string | null>(null)
  const copy = async () => {
    try { await navigator.clipboard.writeText(currentLink()); setSaid('Link copied') } catch { setSaid('The link could not be copied') }
    window.setTimeout(() => setSaid(null), 2500)
  }
  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', marginRight: 8 }}>
      <button type="button" className="tb" onClick={copy}>Copy link</button>
      {said && <span role="status" className="small">{said}</span>}
    </span>
  )
}
