// Frontage grouping (docs/LLD.md classifyEdges: "front = the chosen edge,
// plus neighbours within 15 degrees of it"). Works on a ring in local metres.
import type { Pt } from '../engine/types'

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
