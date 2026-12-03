// Pillar 3, item 4: the inputs held in the link (#v1=...). Answers are not in the link by design.
import { describe, expect, it } from 'vitest'
import { encodeLink, decodeLink, linkStateOf, exampleOf, type LinkState } from '../link'
import { PRESETS, edgeNearest } from '../presets'
import { normaliseRing } from '../geom'
import { useStore } from '../store'
import type { LngLat } from '../localFrame'

const P = PRESETS.find((p) => p.id === 'soi39-alongside')!
const ring = normaliseRing(P.ring)
const r7 = (x: number) => Math.round(x * 1e7) / 1e7

const front = edgeNearest(ring, P.frontNear)
const others = ring.map((_, i) => i).filter((i) => i !== front)
const full: LinkState = {
  ring, front, width: 8.5, use: 'office', flat: 45, floorHeight: 3.2, overrun: 4.5,
  roads: [{ edge: others[0], width: 6 }, { edge: others[2], width: null }], toConfirm: false, example: null,
}

describe('link encode / decode', () => {
  it('starts with a version tag and is compact', () => {
    const h = encodeLink(full)
    expect(h.startsWith('#v1=')).toBe(true)
    expect(h.length).toBeLessThan(200)
  })
  it('round-trips every field, the ring to 1e-7 degrees', () => {
    const d = decodeLink(encodeLink(full))
    expect(d.ok).toBe(true)
    if (!d.ok) return
    expect(d.state.ring).toEqual(ring.map(([x, y]) => [r7(x), r7(y)]))
    for (let i = 0; i < ring.length; i++) {
      expect(Math.abs(d.state.ring[i][0] - ring[i][0])).toBeLessThanOrEqual(5e-8)
      expect(Math.abs(d.state.ring[i][1] - ring[i][1])).toBeLessThanOrEqual(5e-8)
    }
    expect({ ...d.state, ring: null }).toEqual({ ...full, ring: null })
  })
  it('a decoded link encodes to the same link (stable)', () => {
    const h = encodeLink(full)
    const d = decodeLink(h)
    expect(d.ok && encodeLink(d.state)).toBe(h)
  })
  it('keeps the example id, an unset front side, an unset width and an unset flat size', () => {
    const s: LinkState = { ...full, front: null, width: null, flat: null, roads: [], use: 'condo', example: 'soi35-8' }
    const d = decodeLink(encodeLink(s))
    expect(d.ok && { ...d.state, ring: null }).toEqual({ ...s, ring: null })
  })
  it('ignores malformed input with a reason, never throws', () => {
    const bad = ['', '#', '#v1=', '#v1=%%%', '#v1=bm90IGpzb24', '#v2=e30', '#x=1', `#v1=${btoa('{"r":[1,2]}')}`,
      `#v1=${btoa('{"r":[1005698806,137354888,-411,3593,5514,603],"f":9,"h":3,"o":3,"u":"c"}')}`,
      `#v1=${btoa('{"r":[1005698806,137354888,-411,3593,5514,603],"f":0,"h":99,"o":3,"u":"c"}')}`,
      `#v1=${btoa('{"r":[1005698806,137354888,-411,3593,5514,603],"f":0,"h":3,"o":3,"u":"hotel"}')}`,
      `#v1=${btoa('{"r":[1005698806,137354888,0,0,0,0],"f":0,"h":3,"o":3,"u":"c"}')}`]
    for (const h of bad) {
      const d = decodeLink(h)
      expect(d.ok, h).toBe(false)
      if (!d.ok) expect(d.reason.length).toBeGreaterThan(0)
    }
  })
  it('no hash is not an error', () => {
    expect(decodeLink('')).toEqual({ ok: false, reason: 'empty' })
  })
})

describe('link state from the store', () => {
  it('reads the inputs, not the answers; names the example only while it is unchanged', () => {
    const st = () => useStore.getState()
    st().setPlot(ring, 'new')
    st().setFrontEdge(edgeNearest(st().plotRing!, P.frontNear))
    st().setFrontWidth(P.width)
    const s = linkStateOf(st())!
    expect(s.width).toBe(8)
    expect(exampleOf(s)).toBe('soi39-alongside')
    st().setFrontWidth(9)
    expect(exampleOf(linkStateOf(st())!)).toBeNull()
    st().setFrontWidth(8)
    st().setPlot(ring.map(([x, y]) => [x + 1e-5, y] as LngLat), 'edit')
    expect(exampleOf(linkStateOf(st())!)).toBeNull()
    const keys = Object.keys(linkStateOf(st())!)
    expect(keys).not.toContain('clearedEdges')
    expect(keys).not.toContain('roadThroughConfirmed')
    st().setPlot(null, 'new')
    expect(linkStateOf(st())).toBeNull()
  })
})
