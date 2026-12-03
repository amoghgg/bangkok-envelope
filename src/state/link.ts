// Pillar 3, item 4: the inputs held in the link, as #v1=<base64url of compact JSON>.
//
// In the link: the plot ring (to 1e-7 degrees, first corner whole, the rest as steps), the front side,
// the road width as entered, use, average flat size, floor-to-floor, lift overrun, the other marked
// roads with their widths, and the example id while the example is unchanged.
//
// NOT in the link, on purpose: the answers given about the map ("not a public road" for a side, "the
// road through the plot is not public"). Each answer is about a mapped road at that plot, and the
// person opening the link has to look at the map and give it again; a link must not carry someone
// else's judgement into a result silently. The map checks for roads again when the link opens.
//
// V2 (3 Dec): a road width that was waiting to be confirmed (the front side moved, or the road there
// changed) is in the link with "c": 1, and opens waiting to be confirmed; the link never confirms it.
import { useStore, type AppState } from './store'
import type { LngLat } from './localFrame'
import type { Use } from './engineClient'
import { normaliseRing, signedArea, validatePlotRing } from './geom'
import { toLocal } from './localFrame'
import { PRESETS, edgeNearest } from './presets'

export interface LinkState {
  ring: LngLat[]
  front: number | null
  width: number | null
  use: Use
  flat: number | null
  floorHeight: number
  overrun: number
  roads: { edge: number; width: number | null }[]
  /** V2: the road width must be confirmed before anything is computed. */
  toConfirm: boolean
  example: string | null
}

const VERSION = 'v1'
const Q = 1e7 // 1e-7 degrees

const b64url = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64url = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4))
const num = (x: number) => Math.round(x * 1000) / 1000 // widths and heights, to the millimetre

export function encodeLink(s: LinkState): string {
  const pts = s.ring.map(([x, y]) => [Math.round(x * Q), Math.round(y * Q)])
  const r: number[] = []
  pts.forEach((p, i) => { if (i === 0) r.push(p[0], p[1]); else r.push(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) })
  const o: Record<string, unknown> = { r, f: s.front, w: s.width === null ? null : num(s.width), u: s.use === 'office' ? 'o' : 'c', h: num(s.floorHeight), o: num(s.overrun) }
  if (s.flat !== null) o.a = num(s.flat)
  if (s.roads.length) o.s = s.roads.map((x) => [x.edge, x.width === null ? null : num(x.width)])
  if (s.toConfirm) o.c = 1
  if (s.example) o.x = s.example
  return `#${VERSION}=${b64url(JSON.stringify(o))}`
}

export type Decoded = { ok: true; state: LinkState } | { ok: false; reason: string }

const isInt = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x)
const posOrNull = (x: unknown): x is number | null => x === null || (typeof x === 'number' && Number.isFinite(x) && x > 0)

export function decodeLink(hash: string): Decoded {
  const h = hash.replace(/^#/, '')
  if (!h) return { ok: false, reason: 'empty' }
  const m = /^v(\d+)=(.*)$/.exec(h)
  if (!m) return { ok: false, reason: 'not a plot link' }
  if (`v${m[1]}` !== VERSION) return { ok: false, reason: `link version v${m[1]} is not known to this version of the tool` }
  let o: Record<string, unknown>
  try {
    const v = JSON.parse(unb64url(m[2]))
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { ok: false, reason: 'the link is not readable' }
    o = v
  } catch { return { ok: false, reason: 'the link is not readable' } }

  const r = o.r
  if (!Array.isArray(r) || r.length < 6 || r.length % 2 || r.length > 400 || !r.every(isInt)) return { ok: false, reason: 'the plot in the link is not readable' }
  const ring: LngLat[] = []
  let x = 0, y = 0
  for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; ring.push([x / Q, y / Q]) }
  if (ring.some(([x, y]) => Math.abs(x) > 180 || Math.abs(y) > 90)) return { ok: false, reason: 'the plot in the link is not on the map' }
  // The front side and marked roads are numbered along the ring, so it must already be in the tool's form.
  if (normaliseRing(ring).length !== ring.length || signedArea(toLocal(ring).ring) <= 0) return { ok: false, reason: 'the plot in the link is not readable' }
  const v = validatePlotRing(ring)
  if (!v.ok) return { ok: false, reason: v.message }

  const n = ring.length
  const f = o.f ?? null
  if (f !== null && !(isInt(f) && f >= 0 && f < n)) return { ok: false, reason: 'the front side in the link is not on the plot' }
  const w = o.w ?? null
  if (!posOrNull(w)) return { ok: false, reason: 'the road width in the link is not a width' }
  if (o.u !== 'c' && o.u !== 'o') return { ok: false, reason: 'the use in the link is not condominium or office' }
  const a = o.a ?? null
  if (!posOrNull(a)) return { ok: false, reason: 'the flat size in the link is not a size' }
  const fh = o.h, ov = o.o
  if (typeof fh !== 'number' || !(fh >= 2.5 && fh <= 6)) return { ok: false, reason: 'the floor-to-floor height in the link is out of range' }
  if (typeof ov !== 'number' || !(ov >= 0 && ov <= 8)) return { ok: false, reason: 'the lift overrun in the link is out of range' }
  const s = o.s ?? []
  if (!Array.isArray(s)) return { ok: false, reason: 'the marked roads in the link are not readable' }
  const roads: LinkState['roads'] = []
  for (const x of s) {
    if (!Array.isArray(x) || x.length !== 2 || !isInt(x[0]) || x[0] < 0 || x[0] >= n || !posOrNull(x[1]) || x[0] === f || roads.some((q) => q.edge === x[0]))
      return { ok: false, reason: 'the marked roads in the link are not readable' }
    roads.push({ edge: x[0], width: x[1] })
  }
  const c = o.c ?? 0
  if (c !== 0 && c !== 1) return { ok: false, reason: 'the link is not readable' }
  const ex = o.x ?? null
  if (ex !== null && typeof ex !== 'string') return { ok: false, reason: 'the example in the link is not readable' }
  return { ok: true, state: { ring, front: f as number | null, width: w, use: o.u === 'o' ? 'office' : 'condo', flat: a, floorHeight: fh, overrun: ov, roads, toConfirm: c === 1 && w !== null, example: ex as string | null } }
}

const sameRing = (a: LngLat[], b: LngLat[]) =>
  a.length === b.length && a.every((p, i) => Math.round(p[0] * Q) === Math.round(b[i][0] * Q) && Math.round(p[1] * Q) === Math.round(b[i][1] * Q))

/** The example this state is, unchanged (plot, front side, road width and use), or null. */
export function exampleOf(s: Omit<LinkState, 'example'>): string | null {
  for (const p of PRESETS) {
    const r = normaliseRing(p.ring)
    if (!s.toConfirm && sameRing(r, s.ring) && s.front === edgeNearest(r, p.frontNear) && s.width === p.width && s.use === p.use) return p.id
  }
  return null
}

/** The store's inputs as held in the link, or null with no plot. */
export function linkStateOf(st: AppState): LinkState | null {
  if (!st.plotRing) return null
  const s = {
    ring: st.plotRing, front: st.frontEdge, width: st.frontWidth, use: st.use, flat: st.avgFlatSize,
    floorHeight: st.floorHeight, overrun: st.overrun,
    roads: st.sideRoads.map((r) => ({ edge: r.edge, width: r.width })),
    toConfirm: st.widthToConfirm && st.frontWidth !== null,
  }
  return { ...s, example: exampleOf(s) }
}

/**
 * Puts a link's inputs in the store. `plotDone`: the plot, front side, width and use were already put
 * there (an unchanged example opened as the example). Each answer is given through the store's own
 * actions, so it is tied to the corners it opens with (V1, V2); a width to confirm stays to confirm.
 */
export function openLinkInputs(s: LinkState, plotDone = false): void {
  const st = () => useStore.getState()
  if (!plotDone) {
    st().setPlot(s.ring, 'new')
    if (s.front !== null) st().setFrontEdge(s.front)
    st().setFrontWidth(s.width)
    st().setUse(s.use)
    if (s.toConfirm && s.width !== null) useStore.setState({ widthToConfirm: true, output: null })
  }
  st().setAvgFlatSize(s.flat)
  st().setFloorHeight(s.floorHeight)
  st().setOverrun(s.overrun)
  for (const r of s.roads) { st().addRoadEdge(r.edge); st().setRoadWidth(r.edge, r.width) }
}
