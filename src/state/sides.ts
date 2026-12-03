// Sides named by direction (S3, C8): "the north side", never "edge 1". The direction is the side's
// outward normal, to the nearest of eight compass points; two sides facing the same way are told
// apart by their position ("the north side, west part").
import { toLocal, type LngLat } from './localFrame'

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']

function facing(m: [number, number][], i: number): { dir: number; mid: [number, number] } {
  const a = m[i], b = m[(i + 1) % m.length]
  const cx = m.reduce((s, p) => s + p[0], 0) / m.length, cy = m.reduce((s, p) => s + p[1], 0) / m.length
  let nx = b[1] - a[1], ny = -(b[0] - a[0])
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  if ((mid[0] - cx) * nx + (mid[1] - cy) * ny < 0) { nx = -nx; ny = -ny }
  const bearing = (Math.atan2(nx, ny) * 180) / Math.PI // 0 = north, clockwise
  return { dir: ((Math.round(bearing / 45) % 8) + 8) % 8, mid }
}

export function sideName(ring: LngLat[], edge: number): string {
  const m = toLocal(ring).ring as [number, number][]
  const all = m.map((_, i) => facing(m, i))
  const me = all[edge]
  const same = all.map((f, i) => ({ ...f, i })).filter((f) => f.dir === me.dir)
  const base = `the ${POINTS[me.dir]} side`
  if (same.length < 2) return base
  // Tell apart along the side's own direction: perpendicular axis to the normal.
  const ang = (me.dir * 45 * Math.PI) / 180
  const along = (p: [number, number]) => p[0] * Math.cos(ang) - p[1] * Math.sin(ang) // + = clockwise of the normal
  const sorted = [...same].sort((x, y) => along(x.mid) - along(y.mid))
  const k = sorted.findIndex((f) => f.i === edge)
  const ends = [POINTS[(me.dir + 6) % 8], POINTS[(me.dir + 2) % 8]] // anticlockwise end, clockwise end
  const part = k === 0 ? ends[0] : k === sorted.length - 1 ? ends[1] : 'middle'
  return `${base}, ${part} part`
}
