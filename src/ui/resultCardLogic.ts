// Design step 5 (4 Dec): the result card's decisions. Which shape step an i replays, where the camera
// goes, the floor markers, and the short answer to "why are the neighbours taller?". Numbers are the engine's.
import { compute, type EngineResult } from '../engine/engine'
import { paramsOf } from '../engine/formulas'
import { SHAPE_STEPS } from '../engine/steps'
import type { RuleId } from '../engine/types'
import type { EngineInput, EngineOutput } from '../state/engineClient'

type Design = EngineOutput['designs'][number]
const m = (x: number) => x.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** The shape step (1-4) a rule belongs to, or null when the rule does not shape the space. */
export function replayStepFor(id: RuleId): number | null {
  const i = SHAPE_STEPS.findIndex((s) => s.rules.includes(id))
  return i < 0 ? null : i + 1
}

/** Road rules are seen from the road; boundary rules from above; everything else in the 3D view. */
export function cameraFor(id: RuleId): 'road' | 'top' | 'tilt' {
  const k = replayStepFor(id)
  if (k === 1 || k === 3 || k === 4) return 'road'
  if (k === 2) return 'top'
  return 'tilt'
}

/** One marker at the top of each floor, then the top of the overrun. */
export function floorMarkers(d: Pick<Design, 'floors' | 'height'>): { z: number; text: string }[] {
  const out = d.floors.map((f, i) => ({ z: f.z1, text: `Floor ${i + 1} · ${m(f.z1)} m` }))
  const top = d.floors[d.floors.length - 1]?.z1 ?? 0
  if (d.height > top + 0.01) out.push({ z: d.height, text: `Top of the overrun · ${m(d.height)} m` })
  return out
}

/** Why the neighbours can be taller: this plot's own road, height line and class cap, then the usual reasons. */
export function neighboursAnswer(input: EngineInput, out: Pick<EngineResult, 'designs'>): string {
  const A = out.designs[0]
  const w = input.roads.find((r) => r.fronting)?.width ?? input.roads[0].width
  const sh = A ? (compute({ ...input, meshOnly: true, meshRegime: A.regime } as never) as EngineResult).shape : null
  const minRoad = paramsOf('R-33-road').minRoad as number
  const line = sh?.heightAtFrontFace != null ? `the height line at ${m(sh.heightAtFrontFace)} m at the setback line` : 'the height line'
  const cap = sh?.classCap != null ? `, and a road under ${minRoad} m keeps a building under ${m(sh.classCap)} m` : ''
  return `Here the ${m(w)} m road sets ${line}${cap}. Taller neighbours may face a wider road, stand in another zone or date from earlier rules; their heights on this map come from map data, some estimated.`
}
