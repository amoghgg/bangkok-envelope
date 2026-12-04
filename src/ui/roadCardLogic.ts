// Design step 3 (4 Dec): the road card's decisions. After the plot closes and before anything is computed,
// the reader confirms which side faces the road and the road's full width.
import { paramsOf } from '../engine/formulas'

export const QUICK_WIDTHS = [4, 6, 8, 10, 12, 16, 20, 30] as const
export const WIDTH_STEP = 0.5
const START = 8

/** The stepper: 0.5 m steps from the typed value (or 8 m when empty), never below 0.5 m. */
export function stepWidth(w: number | null, dir: 1 | -1): number {
  const base = w ?? START
  const next = Math.round((base + dir * WIDTH_STEP) / WIDTH_STEP) * WIDTH_STEP
  return Math.max(WIDTH_STEP, next)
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
  return edge !== null && width !== null && Number.isFinite(width) && width > 0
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
