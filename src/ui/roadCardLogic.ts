// Design step 3 (4 Dec): the road card's decisions. After the plot closes and before anything is computed,
// the reader confirms which side faces the road and the road's full width.
import { paramsOf } from '../engine/formulas'
import { parameterDefaults } from '../rules/schema'

export const QUICK_WIDTHS = [4, 6, 8, 10, 12, 16, 20, 30] as const
export const WIDTH_STEP = 0.5
const START = 8
/** Amogh (4 Dec, 19:15): the road widths the card accepts. 2 m: narrower is a footpath, not a road a building is
 *  reached from. 100 m: wider than any single road in Bangkok, so a larger figure is a typing mistake. */
export const WIDTH_MIN = 2
export const WIDTH_MAX = 100
/** The average flat sizes accepted: from the rule file's smallest (20 m²) to 500 m², larger than any ordinary flat. */
export const FLAT_MIN = paramsOfDefault('minAvgFlatSize', 20)
export const FLAT_MAX = 500
function paramsOfDefault(k: string, d: number): number {
  const v = (parameterDefaults as Record<string, unknown>)[k]
  return typeof v === 'number' ? v : d
}
/** The sentence under the width field, or null when the typed text is a width the card accepts (or empty). */
export function widthProblem(text: string): string | null {
  if (text.trim() === '') return null
  const v = Number(text)
  return Number.isFinite(v) && v >= WIDTH_MIN && v <= WIDTH_MAX ? null : `Enter a width between ${WIDTH_MIN} and ${WIDTH_MAX} m.`
}
/** The sentence under the flat-size field, or null when it is empty or in range. */
export function flatProblem(text: string): string | null {
  if (text.trim() === '') return null
  const v = Number(text)
  return Number.isFinite(v) && v >= FLAT_MIN && v <= FLAT_MAX ? null : `Enter an average flat size between ${FLAT_MIN} and ${FLAT_MAX} m², or leave it empty.`
}

/** The stepper: 0.5 m steps from the typed value (or 8 m when empty), never below 0.5 m. */
export function stepWidth(w: number | null, dir: 1 | -1): number {
  // Outside review 11: on an empty field either button gives the starting width itself, not a step from it.
  if (w === null) return START
  const base = w
  const next = Math.round((base + dir * WIDTH_STEP) / WIDTH_STEP) * WIDTH_STEP
  return Math.min(WIDTH_MAX, Math.max(WIDTH_MIN, next))
}

export function roadCardNeeded(s: { plotRing: unknown[] | null; zoneOk: boolean; frontEdge: number | null; frontWidth: number | null; widthToConfirm: boolean; drawing: boolean }): boolean {
  if (!s.plotRing || !s.zoneOk || s.drawing) return false
  return s.frontEdge === null || s.frontWidth === null || s.widthToConfirm
}

/** The side along the map's road is picked by default; a side the reader chose is kept. */
export function defaultFrontEdge(frontEdge: number | null, mapRoadEdges: number[]): number | null {
  if (frontEdge !== null) return frontEdge
  return mapRoadEdges.length ? mapRoadEdges[0] : null
}

export function roadCardCanConfirm(edge: number | null, width: number | null): boolean {
  return edge !== null && width !== null && Number.isFinite(width) && width >= WIDTH_MIN && width <= WIDTH_MAX
}

const n = (v: number) => v.toLocaleString('en-US')

/** One line on what 10 m unlocks, from R-33-road and the class thresholds in the rule file. */
export function tenMetreLine(): string {
  const r = paramsOf('R-33-road')
  const hi = paramsOf('R-CLASS-HIGH').highRiseMinHeight as number
  const xl = paramsOf('R-CLASS-XL').extraLargeMinArea as number
  const road = r.minRoad as number, front = r.minFrontage as number
  return `A road of ${n(road)} m or more allows a building of ${n(hi)} m or more, or of ${n(xl)} m² or more (with at least ${n(front)} m of frontage); under ${n(road)} m it must stay under ${n(hi)} m and under ${n(xl)} m².`
}
