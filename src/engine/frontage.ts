// Frontage: which plot edges face the road, and how long the frontage is.
// One definition shared by the store (what the user clicks and sees) and the
// engine (what the rules are checked on): review F3, M3 and decision 3.
import type { Pt } from './types'

const DEG = Math.PI / 180

function dir(ring: Pt[], i: number): [number, number] {
  const a = ring[i]
  const b = ring[(i + 1) % ring.length]
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const l = Math.hypot(dx, dy) || 1
  return [dx / l, dy / l]
}

function angle(u: [number, number], v: [number, number]): number {
  return Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])))
}

/**
 * Consecutive edge indices, in ring order, that form one frontage with edge i:
 * walk both ways while each neighbour is within tolDeg of the CLICKED edge.
 * Comparing to the clicked edge (not the previous one) stops a slow curve
 * from swallowing the whole plot.
 */
export function frontGroup(ring: Pt[], i: number, tolDeg = 15): number[] {
  const n = ring.length
  const d0 = dir(ring, i)
  const group = [i]
  for (let k = 1; k < n; k++) {
    const j = (i + k) % n
    if (angle(dir(ring, j), d0) > tolDeg * DEG) break
    group.push(j)
  }
  for (let k = 1; k < n - group.length + 1; k++) {
    const j = (i - k + n) % n
    if (group.includes(j) || angle(dir(ring, j), d0) > tolDeg * DEG) break
    group.unshift(j)
  }
  return group
}

/** Ring vertex indices along the group: start of the first edge to end of the last. */
export function groupVertices(group: number[], n: number): number[] {
  return [...group.map((e) => e), (group[group.length - 1] + 1) % n]
}

/** Contiguous runs of edges, each in ring order (a run may wrap past the last edge). */
function runs(edges: number[], n: number): number[][] {
  const set = new Set(edges)
  const out: number[][] = []
  for (const e of set) {
    if (set.has((e - 1 + n) % n) && set.size < n) continue // not the start of a run
    const run = [e]
    for (let j = (e + 1) % n; set.has(j) && run.length < set.size; j = (j + 1) % n) run.push(j)
    out.push(run)
  }
  return out
}

/**
 * Decision 3: frontage = straight-line distance between the two ends of the
 * grouped frontage (first vertex of the first edge to last vertex of the last).
 * Several separate runs add their chords.
 */
export function frontageLength(ring: Pt[], edges: number[]): number {
  const n = ring.length
  return runs(edges, n).reduce((s, run) => {
    const a = ring[run[0]]
    const b = ring[(run[run.length - 1] + 1) % n]
    return s + Math.hypot(b[0] - a[0], b[1] - a[1])
  }, 0)
}
