// Pillar 2 (3 Dec): the 3D labels, from engine output only. Local metres about output.origin.
import type { EngineOutput } from '../state/engineClient'
import { metres } from '../ui/text'

type Design = EngineOutput['designs'][number]
type P = [number, number]
type P3 = [number, number, number]

/** Wording ruling (4 Dec): the allowed space's height where the setback line is, as the step caption says. */
export const setbackLineLabel = (top: number) => `${metres(top)} at the setback line`

// C11: the road label sits above its point and the setback label below it, in screen pixels, so the two
// never overlap whichever way the front edge runs (on a short north-south edge they used to).
export function sceneLabels(a: { output: EngineOutput; ring: P[]; frontEdges: number[]; width: number; design: Design | undefined }): { at: P3; text: string; offset?: [number, number] }[] {
  const { output, ring, frontEdges, width, design } = a
  if (!frontEdges.length || ring.length < 3) return []
  const signed = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
  const ccw = signed > 0
  // The longest front edge carries the road labels.
  const e = [...frontEdges].sort((i, j) => len(ring, j) - len(ring, i))[0]
  const p = ring[e], q = ring[(e + 1) % ring.length]
  const L = Math.hypot(q[0] - p[0], q[1] - p[1])
  const t: P = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]
  const inward: P = ccw ? [-t[1], t[0]] : [t[1], -t[0]]
  const mid: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  const at = (d: number, z = 0, along = 0): P3 => [mid[0] + inward[0] * d + t[0] * along, mid[1] + inward[1] * d + t[1] * along, z]
  const shift = Math.min(12, L / 3) // the setback label sits along the edge from the road label, so they never overlap
  const out: { at: P3; text: string; offset?: [number, number] }[] = [{ at: at(-width / 2), text: `${metres(width)} road (as entered)`, offset: [0, -14] }]

  const cl41 = output.rules.find((r) => r.ruleId === 'R-55-cl41')?.value ?? null
  const cl4 = design?.regime === 'large' ? output.rules.find((r) => r.ruleId === 'R-33-cl4')?.value ?? null : null
  const setback = Math.max(cl41 ?? 0, cl4 ?? 0)
  if (setback > 0) out.push({ at: at(setback / 2, 0, shift), text: `${metres(setback)} road setback`, offset: [0, 14] })

  // Height of the allowed space at the front face: the highest mesh vertex on the setback line.
  const m = output.mesh
  if (m) {
    let top = -1
    for (let i = 0; i < m.positions.length; i += 3) {
      const d = (m.positions[i] - p[0]) * inward[0] + (m.positions[i + 1] - p[1]) * inward[1]
      if (Math.abs(d - setback) < 0.3) top = Math.max(top, m.positions[i + 2])
    }
    if (top > 0) out.push({ at: at(setback, top + 1.5), text: setbackLineLabel(top) })
  }
  if (design && design.floors.length) {
    const r = design.floors[design.floors.length - 1].ring
    const c: P = [r.reduce((s, v) => s + v[0], 0) / r.length, r.reduce((s, v) => s + v[1], 0) / r.length]
    out.push({ at: [c[0], c[1], design.height + 2.5], text: `${metres(design.height)} total` })
  }
  return out
}

const len = (r: P[], i: number) => { const a = r[i], b = r[(i + 1) % r.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]) }
