import { describe, expect, it } from 'vitest'
import { buildContext, estimatedShare, type TileBuilding } from '../contextBuildings'
import { createHeightIndex } from '../../data/heights'

type LL = [number, number]
// ~11 m squares around a point.
const sq = (lng: number, lat: number, half = 0.00005): LL[] => [[lng - half, lat - half], [lng + half, lat - half], [lng + half, lat + half], [lng - half, lat + half], [lng - half, lat - half]]

const index = createHeightIndex({ '100.5000,13.7000': { id: 'way/1', h: 30, s: 'osm-height', a: 120 } })

describe('buildContext (tile buildings to one feature per part, with a height and an estimated flag)', () => {
  it('takes a measured height from the bundled file and marks it not estimated', () => {
    const out = buildContext([{ id: 10, properties: { render_height: 5 }, geometry: { type: 'Polygon', coordinates: [sq(100.5, 13.7)] } }], index)
    expect(out.features).toHaveLength(1)
    expect(out.features[0].properties).toMatchObject({ h: 30, est: false, base: 0, k: 0 })
  })

  it('marks a building with no mapped height as estimated, at the tile height', () => {
    const out = buildContext([{ id: 11, properties: { render_height: 12 }, geometry: { type: 'Polygon', coordinates: [sq(100.51, 13.71)] } }], index)
    expect(out.features[0].properties).toMatchObject({ h: 12, est: true })
  })

  it('splits a merged MultiPolygon into one feature per part, each judged on its own', () => {
    const tb: TileBuilding = { id: 12, properties: { render_height: 5 }, geometry: { type: 'MultiPolygon', coordinates: [[sq(100.5, 13.7)], [sq(100.52, 13.72)]] } }
    const out = buildContext([tb], index)
    expect(out.features.map((f) => [f.properties.est, f.properties.h])).toEqual([[false, 30], [true, 5]])
    expect(out.features.map((f) => f.properties.k)).toEqual([0, 1])
  })

  it('drops exact duplicates (the same part from two tiles) and keeps the base height', () => {
    const g = { type: 'Polygon' as const, coordinates: [sq(100.51, 13.71)] }
    const out = buildContext([
      { id: 13, properties: { render_height: 20, render_min_height: 8 }, geometry: g },
      { id: 13, properties: { render_height: 20, render_min_height: 8 }, geometry: g },
    ], index)
    expect(out.features).toHaveLength(1)
    expect(out.features[0].properties).toMatchObject({ h: 20, base: 8, est: true })
  })

  it('ignores non-polygon geometry', () => {
    expect(buildContext([{ id: 1, properties: {}, geometry: { type: 'Point', coordinates: [100.5, 13.7] } }], index).features).toEqual([])
  })
})

describe('estimatedShare (share of buildings near the plot with an estimated height)', () => {
  // Plot ~22 m square at 100.5, 13.7. Buildings: one measured at the plot, two estimated ~110 m and
  // ~220 m east, and one estimated ~550 m east (outside 300 m).
  const plot: LL[] = sq(100.5, 13.7, 0.0001).slice(0, 4)
  const ctx = buildContext([
    { id: 1, properties: { render_height: 5 }, geometry: { type: 'Polygon', coordinates: [sq(100.5, 13.7)] } },
    { id: 2, properties: { render_height: 5 }, geometry: { type: 'Polygon', coordinates: [sq(100.501, 13.7)] } },
    { id: 3, properties: { render_height: 5 }, geometry: { type: 'Polygon', coordinates: [sq(100.502, 13.7)] } },
    { id: 4, properties: { render_height: 5 }, geometry: { type: 'Polygon', coordinates: [sq(100.505, 13.7)] } },
  ], index)

  it('counts buildings whose centre is within the radius of the plot', () => {
    expect(estimatedShare(ctx.features, plot, 300)).toEqual({ total: 3, estimated: 2, share: 2 / 3 })
  })

  it('counts everything with a large radius and only the plot building with a tiny one', () => {
    expect(estimatedShare(ctx.features, plot, 1000)).toMatchObject({ total: 4, estimated: 3 })
    expect(estimatedShare(ctx.features, plot, 1)).toMatchObject({ total: 1, estimated: 0 })
  })
})
