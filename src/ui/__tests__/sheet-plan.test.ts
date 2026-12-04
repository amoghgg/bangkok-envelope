// Amogh (4 Dec, 20:40): the Choose this design sheet shows the building's actual layout, and lets you save it as a
// JPG and save the coordinates.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { planGeometry, planSvg, coordinatesCsv, coordinatesGeoJSON } from '../layoutPlan'
import { computeLocal } from '../../engine/engine'
import { toLngLat } from '../../state/localFrame'

const rect = (w: number, h: number) => [[0, 0], [w, 0], [w, h], [0, h]] as [number, number][]
const out = computeLocal(rect(50, 60) as never, [{ line: [[-200, -4], [300, -4]], width: 12, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)
const origin: [number, number] = [100.57, 13.735]
const o = { ...out, origin }
const plotRing = toLngLat(rect(50, 60), origin)
const st = { output: o, plotRing, frontEdges: [0], frontEdge: 0, frontWidth: 12 } as never
const area = (r: [number, number][]) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y }, 0) / 2)

describe('the plan of the chosen design', () => {
  const d = o.designs[0]
  const g = planGeometry(st, d)!
  it('plot, buildable footprint, every floor clipped to it, and the road side', () => {
    expect(g.plot.length).toBe(4)
    expect(area(g.plot)).toBeCloseTo(3000, 0)
    expect(g.floors.length).toBe(d.floors.length)
    expect(area(g.floors[0].rings[0])).toBeLessThanOrEqual(area(o.footprint!) + 0.01)
    expect(g.road?.width).toBe(12)
  })
  it('an SVG with the plot, the building, the road, a north arrow and a scale bar', () => {
    const s = planSvg(g, { w: 320, h: 300 })
    expect(s).toMatch(/^<svg [^>]*viewBox="0 0 320 300"/)
    for (const k of ['data-plan="plot"', 'data-plan="building"', 'data-plan="road"', 'data-plan="north"', 'data-plan="scale"']) expect(s).toContain(k)
    expect(s).toMatch(/>\d+ m</)
  })
  it('coordinates: CSV and GeoJSON round-trip the plot corners and give every floor with its heights', () => {
    const csv = coordinatesCsv(st, d).trim().split('\n')
    expect(csv[0]).toBe('shape,floor,base_m,top_m,vertex,longitude,latitude')
    const plotRows = csv.filter((l) => l.startsWith('plot,'))
    expect(plotRows.length).toBe(4)
    expect(Number(plotRows[1].split(',')[5])).toBeCloseTo(plotRing[1][0], 7)
    expect(csv.some((l) => l.startsWith(`building,${d.floors.length},`))).toBe(true)
    const gj = JSON.parse(coordinatesGeoJSON(st, d))
    expect(gj.type).toBe('FeatureCollection')
    const kinds = gj.features.map((f: { properties: { shape: string } }) => f.properties.shape)
    for (const k of ['plot', 'road side', 'buildable footprint', 'building']) expect(kinds).toContain(k)
  })
  it('the sheet shows the plan and offers Save as JPG and the coordinates', () => {
    const c = readFileSync(new URL('../ChooseSheet.tsx', import.meta.url), 'utf8')
    expect(c).toMatch(/data-sheet-plan/)
    expect(c).toMatch(/>Save as JPG</)
    expect(c).toMatch(/>Coordinates \(CSV\)</)
    expect(c).toMatch(/>GeoJSON</)
    expect(c).toMatch(/image\/jpeg/)
  })
})
