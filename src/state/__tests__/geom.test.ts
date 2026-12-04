import { describe, expect, it } from 'vitest'
import { normaliseRing, selfIntersects, validatePlotRing, signedArea } from '../geom'
import { toLocal, toLngLat } from '../localFrame'

// A ~40 x 60 m rectangle near Soi 39, given clockwise with a closing point.
const lng0 = 100.5735
const lat0 = 13.74
const dLng = 40 / 108150
const dLat = 60 / 110637
const cwClosed: [number, number][] = [
  [lng0, lat0],
  [lng0, lat0 + dLat],
  [lng0 + dLng, lat0 + dLat],
  [lng0 + dLng, lat0],
  [lng0, lat0],
]

describe('normaliseRing', () => {
  it('drops the closing point and makes the ring counter-clockwise', () => {
    const r = normaliseRing(cwClosed)
    expect(r).toHaveLength(4)
    expect(signedArea(r)).toBeGreaterThan(0)
  })
  it('drops repeated consecutive points', () => {
    const r = normaliseRing([cwClosed[0], cwClosed[0], ...cwClosed.slice(1)])
    expect(r).toHaveLength(4)
  })
  it('drops a collinear middle point', () => {
    const mid: [number, number] = [lng0, lat0 + dLat / 2]
    const r = normaliseRing([cwClosed[0], mid, ...cwClosed.slice(1)])
    expect(r).toHaveLength(4)
  })
})

describe('selfIntersects', () => {
  it('is false for a rectangle', () => {
    expect(selfIntersects(normaliseRing(cwClosed))).toBe(false)
  })
  it('is true for a bow-tie', () => {
    const bow: [number, number][] = [
      [0, 0],
      [10, 10],
      [10, 0],
      [0, 10],
    ]
    expect(selfIntersects(bow)).toBe(true)
  })
})

describe('validatePlotRing', () => {
  it('accepts the 40 x 60 m plot', () => {
    expect(validatePlotRing(normaliseRing(cwClosed))).toEqual({ ok: true })
  })
  it('rejects a bow-tie with a sentence', () => {
    const bow: [number, number][] = [
      [lng0, lat0],
      [lng0 + dLng, lat0 + dLat],
      [lng0 + dLng, lat0],
      [lng0, lat0 + dLat],
    ]
    const v = validatePlotRing(bow)
    expect(v.ok).toBe(false)
    if (!v.ok) {
      expect(v.code).toBe('plot-self-intersecting')
      expect(v.message).toBe('The sides of this plot cross each other. Draw it again so no two sides cross.')
    }
  })
  it('rejects a plot under 100 m2', () => {
    const tiny: [number, number][] = [
      [lng0, lat0],
      [lng0 + 5 / 108150, lat0],
      [lng0 + 5 / 108150, lat0 + 5 / 110637],
      [lng0, lat0 + 5 / 110637],
    ]
    expect(validatePlotRing(tiny).ok).toBe(false)
  })
})

describe('localFrame', () => {
  it('round-trips and gives about 40 x 60 m', () => {
    const ring = normaliseRing(cwClosed)
    const { ring: local, origin } = toLocal(ring)
    const xs = local.map((p) => p[0])
    const ys = local.map((p) => p[1])
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(40, 0)
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(60, 0)
    const back = toLngLat(local, origin)
    back.forEach((p, i) => {
      expect(p[0]).toBeCloseTo(ring[i][0], 9)
      expect(p[1]).toBeCloseTo(ring[i][1], 9)
    })
  })
})
