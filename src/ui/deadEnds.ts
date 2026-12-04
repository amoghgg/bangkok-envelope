// Pillar 1d (3 Dec): the sentences for "nothing to show" that live outside the engine.
// Each says why and what to change.

/** The prompt while an input is missing. */
export function stepText(plotRing: unknown[] | null, frontEdge: number | null, frontWidth: number | null): string {
  if (!plotRing) return 'Pick an example above, or click "Draw plot" and click each corner on the map; click the first corner again to close it.'
  if (frontEdge === null) return 'Click the side of the plot that faces the road. It is drawn as a heavy line.'
  if (frontWidth === null) return 'Enter the road right-of-way width (the full width between property lines). There is no default: the result depends on it.'
  return 'The yellow shape is your plot. Drag its corners to reshape it, or click another side to change which one faces the road.'
}

export const MAP_TILES_FAILED = 'The map tiles could not be loaded from either map server. Check the connection and reload the page.'

/** A sentence when the browser has no WebGL 2 (the 3D map needs it); null when it has. */
export function webglNote(getContext: () => unknown = () => document.createElement('canvas').getContext('webgl2')): string | null {
  try {
    if (getContext()) return null
  } catch { /* treated as missing */ }
  return 'This browser cannot draw the 3D map (WebGL 2 is off or missing). Use a recent Chrome, Edge, Firefox or Safari, or switch on hardware acceleration, then reload.'
}

/** C9 (3 Dec): shown until the map and the drawing tools are ready. */
export const FIRST_LOAD = 'Loading the map and the first example…'

/** The panel headline: loading, then the result, else the error, else computing, else the next step. */
export function headlineFor(h: { ready: boolean; site: string | null; err: string | null; computing: boolean; step: string; confirmWidth?: number | null }): string {
  if (!h.ready) return FIRST_LOAD
  // V2: a width to confirm comes before any result.
  if (h.confirmWidth != null) return 'Confirm the road width to see the result: the plot moved since it was entered.'
  // B.4: while a new result computes, the previous sentence or error is stale: say it is computing.
  return h.computing ? 'Computing the allowed space and the designs…' : (h.site ?? h.err ?? h.step)
}
