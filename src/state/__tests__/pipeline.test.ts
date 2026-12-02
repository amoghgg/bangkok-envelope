// Store -> buildInput -> compute(): the drawn plot, grouped frontage,
// confirmed width, zone and use reach the real engine.
import { describe, expect, it } from 'vitest'
import { buildInput, useStore } from '../store'
import { compute } from '../../engine/engine'
import { toLngLat, toLocal } from '../localFrame'

// A 40 x 60 m plot near Soi 39 whose south (road) side is drawn as two
// near-straight edges, so the frontage is a group of two (edges 3 and 4 here).
const origin: [number, number] = [100.5738, 13.7395]
const local: [number, number][] = [[20, 30], [-20, 30], [-20, -30], [0, -30.6], [20, -30]]
const ring = toLngLat(local, origin)

describe('store to engine', () => {
  it('groups edges 3 and 4, sends the centreline, and the engine offers small designs on 8 m', () => {
    const s = useStore.getState()
    s.setPlot(ring)
    s.setFrontEdge(2)
    s.setFrontWidth(8)
    const st = useStore.getState()
    expect(st.frontEdges.map((e) => e + 1)).toEqual([3, 4])
    expect(st.zone?.id).toBe('ย.10')
    expect(st.nearestStationM).not.toBeNull()
    const input = buildInput(st)!
    expect(input).not.toBeNull()
    const out = compute(input)
    expect(out.error).toBeNull()
    expect(out.designs.length).toBeGreaterThanOrEqual(1)
    for (const d of out.designs) {
      expect(d.height).toBeLessThan(23)
      expect(d.gfa).toBeLessThan(10000)
      expect(d.checks.find((k) => k.ruleId === 'R-55-cl41')!.limit).toBeCloseTo(2, 6)
    }
  })

  it('places the result on the drawn plot: origin is the plot frame origin and every floor lies inside the plot', () => {
    const s = useStore.getState()
    s.setPlot(ring)
    s.setFrontEdge(2)
    s.setFrontWidth(12)
    const out = compute(buildInput(useStore.getState())!)
    const o = toLocal(ring).origin
    expect(out.origin[0]).toBeCloseTo(o[0], 12)
    expect(out.origin[1]).toBeCloseTo(o[1], 12)
    // Back to lng/lat, then into the frame the plot was drawn in: inside the 40 x 60 rectangle.
    for (const d of out.designs) for (const f of d.floors) {
      const back = toLocal(toLngLat(f.ring, out.origin), origin).ring
      for (const [x, y] of back) {
        expect(Math.abs(x - 0)).toBeLessThanOrEqual(20 + 1e-6)
        expect(y).toBeGreaterThanOrEqual(-30.6 - 1e-6)
        expect(y).toBeLessThanOrEqual(30 + 1e-6)
      }
    }
  })
})

// Regression (night of 3 Dec): this plot, drawn beside Soi 39 on the live site,
// made polygon-clipping throw on the fire ring, so planted ground read 'manual'.
import soi39 from './fixtures/soi39-plot.json'
describe('Soi 39 plot, 12 m road', () => {
  it('the fire ring is modelled for every offered design (planted ground is checked, not manual)', () => {
    const s = useStore.getState()
    s.setPlot(soi39 as [number, number][])
    s.setFrontEdge(2)
    s.setFrontWidth(12)
    const out = compute(buildInput(useStore.getState())!)
    expect(out.designs.length).toBeGreaterThan(0)
    for (const d of out.designs) expect(d.checks.find((k) => k.ruleId === 'Z10-PLANTED')!.status).not.toBe('manual')
  })
})

// (d) 3 Dec: unit count for condos. Given, parking is computed; not given, manual.
describe('condo unit count', () => {
  const park = (units: number | null, use: 'condo' | 'office' = 'condo') => {
    const s = useStore.getState()
    s.setPlot(ring); s.setFrontEdge(2); s.setFrontWidth(12); s.setUse(use); s.setUnits(units)
    const input = buildInput(useStore.getState())!
    const out = compute(input)
    return { input, rows: out.designs.map((d) => ({ d, k: d.checks.find((c) => c.ruleId === 'PARK-BMA')! })) }
  }
  it('no count: parking stays manual on every design', () => {
    const { rows } = park(null)
    expect(rows.length).toBeGreaterThan(0)
    for (const { k } of rows) expect(k.status).toBe('manual')
  })
  it('250 flats: parking is computed (pass), at least 250 spaces, provided = required, inside the floor area', () => {
    const { input, rows } = park(250)
    expect(input.units).toBe(250)
    for (const { d, k } of rows) {
      expect(k.status).toBe('pass')
      expect(k.limit).toBeGreaterThanOrEqual(250)
      expect(k.measured).toBe(k.limit)
      expect(d.parking.spaces).toBe(k.limit)
      expect(d.parking.area).toBe(28 * d.parking.spaces)
    }
  })
  it('the count is sent for condos only', () => {
    const { input } = park(250, 'office')
    expect(input.units).toBeNull()
    useStore.getState().setUse('condo')
  })
})
