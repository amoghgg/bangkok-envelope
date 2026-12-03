// Decision 1 (3 Dec): plot edges with a road on the map running along them, so
// the app can warn when an edge may face a public road the user has not marked.
type P = [number, number]

/**
 * Edge i is flagged when the road passes within `tol` metres of the middle
 * 80% of the edge on its outside, roughly parallel to it (within 30 degrees).
 * Lines are polylines in the same local metres as the ring.
 */
export function edgesNearLines(ring: P[], lines: P[][], tol = 12): number[] {
  const out: number[] = []
  const n = ring.length
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n]
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const L = Math.hypot(dx, dy)
    if (L < 1) continue
    const t: P = [dx / L, dy / L]
    let hit = false
    for (const line of lines) {
      for (let k = 0; k + 1 < line.length && !hit; k++) {
        const p = line[k], q = line[k + 1]
        const sx = q[0] - p[0], sy = q[1] - p[1]
        const sl = Math.hypot(sx, sy)
        if (sl < 0.1) continue
        if (Math.abs((sx * t[0] + sy * t[1]) / sl) < Math.cos((30 * Math.PI) / 180)) continue
        const steps = Math.max(1, Math.ceil(sl / 2))
        for (let j = 0; j <= steps && !hit; j++) {
          const x = p[0] + (sx * j) / steps, y = p[1] + (sy * j) / steps
          const along = ((x - a[0]) * t[0] + (y - a[1]) * t[1]) / L
          const off = Math.abs((x - a[0]) * t[1] - (y - a[1]) * t[0])
          if (along >= 0.1 && along <= 0.9 && off <= tol) hit = true
        }
      }
      if (hit) break
    }
    if (hit) out.push(i)
  }
  return out
}

/**
 * Ruling 3 (3 Dec): only OpenMapTiles `transportation` classes that can be a public
 * road trigger the near-road warning. `service` is included: in Bangkok many public
 * sois are mapped as service ways, and "Not a public road" clears a false one.
 * A way tagged access=no or access=private is excluded whatever its class.
 */
export const PUBLIC_ROAD_CLASSES = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service'] as const
export const NOT_PUBLIC_ROAD_CLASSES = [
  'path', 'track', 'raceway', 'busway', 'bus_guideway', 'rail', 'transit', 'ferry', 'aerialway', 'pier',
  'motorway_construction', 'trunk_construction', 'primary_construction', 'secondary_construction',
  'tertiary_construction', 'minor_construction', 'service_construction', 'path_construction', 'track_construction',
] as const
export function canBePublicRoad(props: Record<string, unknown> | null | undefined): boolean {
  const cls = String(props?.class ?? '')
  const access = String(props?.access ?? '')
  if (access === 'no' || access === 'private') return false
  return (PUBLIC_ROAD_CLASSES as readonly string[]).includes(cls)
}

/** Pillar 1c: true when the line runs at least `minLen` metres inside the plot and more than
 *  `margin` metres from every edge. S9 (review 2): the default margin is 0, so any run inside the
 *  drawn plot counts; roadInPlot decides whether it blocks (over 4 m in) or is a road alongside. */
export function lineThroughPlot(ring: P[], line: P[], minLen = 5, margin = 0): boolean {
  const edgeDist = (p: P) => {
    let d = Infinity
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length]
      const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L2))
      d = Math.min(d, Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy))
    }
    return d
  }
  const inside = (p: P) => {
    let c = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j]
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c
    }
    return c
  }
  const step = 0.5
  let run = 0
  for (let k = 0; k + 1 < line.length; k++) {
    const a = line[k], b = line[k + 1]
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.ceil(L / step))
    for (let s = 0; s <= n; s++) {
      const p: P = [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n]
      if (inside(p) && edgeDist(p) > margin) { run += L / n; if (run >= minLen) return true } else run = 0
    }
  }
  return false
}

/** S9 ruling (3 Dec): where a mapped road lies relative to the drawn plot. 'just-inside': its centreline
 *  runs inside the boundary but never more than 4 m in (a road alongside; the height check needs review);
 *  'through': more than 4 m in for at least 5 m (blocks the result); 'none' otherwise. */
export const JUST_INSIDE_M = 4
export function roadInPlot(ring: P[], line: P[]): 'none' | 'just-inside' | 'through' {
  if (!lineThroughPlot(ring, line, 5, 0)) return 'none'
  return lineThroughPlot(ring, line, 5, JUST_INSIDE_M + 1e-9) ? 'through' : 'just-inside'
}
