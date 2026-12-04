// Design step 4 (4 Dec): the build, told in six steps. Every number is the engine's: the space at each step is
// a real compute() with the later shape rules off (as the rule steps), and each sum is rebuilt from the same
// rule parameters and shown only when it gives the engine's figure; otherwise the step shows the figure alone.
import { compute, type EngineResult } from '../engine/engine'
import { cl41Setback, paramsOf } from '../engine/formulas'
import { activeForStep } from '../engine/steps'
import { parameterDefaults } from '../rules/schema'
import type { EngineInput } from '../state/engineClient'

export type BuildKey = 'plot' | 'road' | 'boundary' | 'height' | 'class' | 'floors'
export interface BuildStep {
  n: number
  key: BuildKey
  title: string
  /** The sum, with the confirmed road width. */
  sum: string
  /** One plain sentence. */
  sentence: string
  /** The allowed space after this step (null for the floors step). */
  mesh: { positions: Float32Array; indices: Uint32Array } | null
}

const m = (x: number) => x.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const a = (x: number) => Math.floor(x + 1e-9).toLocaleString('en-GB')
const near = (x: number, y: number | null | undefined, tol = 0.05) => y != null && Math.abs(x - y) <= tol

const list = (xs: string[]) => (xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

export function buildNarration(input: EngineInput, out: Pick<EngineResult, 'designs' | 'capacity'>): BuildStep[] | null {
  const A = out.designs?.[0]
  if (!A) return null
  const regime = A.regime
  const at = (k: number) => compute({ ...input, active: activeForStep(k, input.active), meshOnly: true, meshRegime: regime } as never) as EngineResult
  const s0 = at(0), s1 = at(1), s2 = at(2), s3 = at(3), s4 = at(4)
  const w = input.roads.find((r) => r.fronting)?.width ?? input.roads[0].width
  const on = (id: string) => (input.active as Record<string, boolean | undefined>)[id] !== false

  // 1. The plot and the floor area ratio.
  // The plot's area is the engine's own: FAR's figure is plot area x FAR.
  const far = input.zone.far
  const byFar = out.capacity?.byFar
  // Reviewer N1 (verdict-5, final-5; Amogh's choice 16:45): the sum from the exact area. The plot area to 3 decimals
  // and the engine's own product to 2, so the sum multiplies out as printed and the product is the exact figure.
  const dp = (x: number, n: number) => x.toLocaleString('en-GB', { minimumFractionDigits: n, maximumFractionDigits: n })
  const plotSum = byFar != null && Number.isFinite(byFar) ? `${dp(byFar / far, 3)} m² × FAR ${far} = ${dp(byFar, 2)} m²` : 'not available'

  // 2. The road setback (R-55-cl41 alone; the search takes every design as tall, so the tall bands apply).
  const f1 = s1.shape?.frontSetback ?? 0
  const p41 = paramsOf('R-55-cl41') as { tallBands: { roadUnder?: number; roadTo?: number; fromCentreline?: number; fromBoundaryShareOfWidth?: number; fromBoundary?: number }[] }
  const [b1, b2, b3] = p41.tallBands
  const calc41 = cl41Setback(w, 3, 10).fromBoundary
  let roadSum = `${m(f1)} m`
  if (near(calc41, f1)) {
    if (w < b1.roadUnder!) roadSum = `${m(b1.fromCentreline!)} m from the road centre line − half the ${m(w)} m road = ${m(f1)} m`
    else if (w <= b2.roadTo!) roadSum = `${Math.round(b2.fromBoundaryShareOfWidth! * 100)}% of the ${m(w)} m road = ${m(f1)} m`
    else roadSum = `${m(b3.fromBoundary!)} m from the boundary on a road over ${m(b2.roadTo!)} m = ${m(f1)} m`
  }

  // 3. The boundary clearance (R-SMALL-SIDE, BMA-55, R-33-cl4), as the engine combines them.
  const o2 = s2.shape?.otherClearance ?? 0, f2 = s2.shape?.frontSetback ?? 0
  const b55 = on('BMA-55') ? (paramsOf('BMA-55').distance as number) : 0
  const b55s = parameterDefaults.smallClassSetbacksAssumeOver15m ? b55 : 0
  let boundarySum = `${m(o2)} m`
  if (regime === 'small') {
    const side = on('R-SMALL-SIDE') ? (paramsOf('R-SMALL-SIDE').distance as number) : 0
    if (near(Math.max(side, b55s), o2)) boundarySum = `the larger of ${m(side)} m (sides not on the road) and ${m(b55s)} m (for the part above 15 m) = ${m(o2)} m`
  } else {
    const cl4 = on('R-33-cl4') ? (paramsOf('R-33-cl4').distance as number) : 0
    if (near(Math.max(b55, cl4), o2) && near(Math.max(f1, b55, cl4), f2) && near(f2, o2))
      boundarySum = `the largest of ${list([`${m(f1)} m (road setback)`, `${m(b55)} m (for the part above 15 m)`, `${m(cl4)} m (large building)`])} = ${m(o2)} m from every boundary`
  }

  // 4. The height line: ratio x (road + setback), the engine's formula.
  const ratio = paramsOf('R-55-cl44').ratio as number
  const f3 = s3.shape?.frontSetback ?? 0, h3 = s3.shape?.heightAtFrontFace
  const heightSum = h3 != null && near(ratio * (w + f3), h3) ? `${ratio} × (${m(w)} m road + ${m(f3)} m setback) = ${m(h3)} m at the setback line` : h3 != null ? `${m(h3)} m at the setback line` : 'not applied'

  // 5. The class cap (R-33-road).
  const minRoad = paramsOf('R-33-road').minRoad as number
  const cap = s4.shape?.classCap ?? null
  const classSum = cap !== null ? `${m(w)} m road, under ${minRoad} m: under ${m(cap)} m` : `${m(w)} m road, ${w >= minRoad ? `${minRoad} m or more` : `under ${minRoad} m`}: no class cap`

  // 6. Design A, floor by floor.
  const floors = A.floors.length
  const fh = input.floorHeight, ov = input.overrun
  const floorsSum = near(floors * fh + ov, A.height) ? `${floors} floors × ${m(fh)} m + ${m(ov)} m overrun = ${m(A.height)} m; ${a(A.gfa)} m²` : `${floors} floors, ${m(A.height)} m; ${a(A.gfa)} m²`

  return [
    { n: 1, key: 'plot', title: 'The plot', sum: plotSum, sentence: `The zone allows floor area up to ${far} times the plot's area.`, mesh: s0.mesh },
    { n: 2, key: 'road', title: 'Road setback', sum: roadSum, sentence: 'The building keeps back from the road.', mesh: s1.mesh },
    { n: 3, key: 'boundary', title: 'Boundary clearance', sum: boundarySum, sentence: regime === 'large' ? 'A large building keeps clear of every boundary, the road side included.' : 'It keeps clear of the boundaries not on the road.', mesh: s2.mesh },
    { n: 4, key: 'height', title: 'Height line', sum: heightSum, sentence: `No part may stand higher than ${ratio} times its distance to the far side of the road.`, mesh: s3.mesh },
    { n: 5, key: 'class', title: 'Class cap', sum: classSum, sentence: cap !== null ? `This road is ${m(w)} m, under ${minRoad} m, so the building must stay under ${m(cap)} m.` : `This road is ${m(w)} m, ${minRoad} m or more, so the building may be a high-rise.`, mesh: s4.mesh },
    { n: 6, key: 'floors', title: 'Design A', sum: floorsSum, sentence: 'Design A fills the allowed space floor by floor.', mesh: null },
  ]
}
