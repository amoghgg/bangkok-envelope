// Speed (a2), ruling 4 Dec: per-plot cache for the plate measures that the search, the allowed space and each
// relaxed search of the limit sentence repeat on the same plates (the fire-road ground, the roof-deck fit test,
// the exact largest square). The key is the plate's exact geometry (every coordinate, written in full) plus
// every input that changes the answer: the fire-road width (which carries R-33-cl3 and the regime), the
// fire-road mode, the deck side and the frame. The cache is emptied at the start of every computation (result,
// limit) and whenever the plot (its ring and frame) changes, so nothing outlives one computation.
import type { Ring } from './types'
import type { Frame } from './geometry'

let plot = ''
let plots = 0
let hits = 0
const store = new Map<string, unknown>()

const ringKey = (r: Ring) => r.map((p) => `${p[0]},${p[1]}`).join(';')
const frameKey = (f: Frame) => `${f.o[0]},${f.o[1]},${f.t[0]},${f.t[1]},${f.n[0]},${f.n[1]},${f.width}`

/** Start (or keep) the cache for this plot; a different plot empties it. */
export function plateCacheFor(ring: Ring, f: Frame): void {
  const k = `${ringKey(ring)}|${frameKey(f)}`
  if (k !== plot) { plot = k; plots++; store.clear() }
}

/** The cached value for (kind, plate, extra key parts), computing it once. */
export function plateCached<T>(kind: string, plate: Ring, parts: (string | number)[], make: () => T): T {
  const k = `${kind}|${parts.join('|')}|${ringKey(plate)}`
  if (store.has(k)) { hits++; return store.get(k) as T }
  const v = make()
  store.set(k, v)
  return v
}

export function clearPlateCache(): void { plot = ''; store.clear(); hits = 0; plots = 0 }
export function plateCacheStats() { return { size: store.size, hits, plots } }
