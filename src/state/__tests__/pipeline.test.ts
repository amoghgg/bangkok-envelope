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

// Block 3 (3 Dec): average flat size for condos. Each design derives its own
// flat count from its own flat (non-parking) area. Empty: parking and EIA stay manual.
describe('condo average flat size', () => {
  const run = (size: number | null, use: 'condo' | 'office' = 'condo', w = 12) => {
    const s = useStore.getState()
    s.setPlot(ring); s.setFrontEdge(2); s.setFrontWidth(w); s.setUse(use); s.setAvgFlatSize(size)
    const input = buildInput(useStore.getState())!
    return { input, out: compute(input) }
  }
  const row = (d: { checks: { ruleId: string; status: string; limit: number | null }[] }, id: string) => d.checks.find((c) => c.ruleId === id)!
  it('empty: parking and EIA stay manual on every design, and no flat count is shown', () => {
    const { out } = run(null)
    expect(out.designs.length).toBeGreaterThan(0)
    for (const d of out.designs) {
      expect(row(d, 'PARK-BMA').status).toBe('manual')
      expect(row(d, 'EIA-FLAG').status).toBe('manual')
      expect(d.flats.count).toBeNull()
    }
  })
  it('80 m2: each design counts ceil(its own flat area / 80); parking is computed from that count', () => {
    const { out } = run(80)
    for (const d of out.designs) {
      expect(d.flats.count).toBe(Math.ceil(d.flats.area / 80 - 1e-9))
      expect(d.flats.area + d.parking.area).toBeLessThanOrEqual(d.gfa + 1e-6) // whole m2 of flats; the split never exceeds the total
      const k = row(d, 'PARK-BMA')
      expect(k.status).toBe('pass')
      expect(d.parking.spaces).toBeGreaterThanOrEqual(d.flats.count!)
    }
  })
  it('A and B get different counts (12 m road: 18,902 m2 tower vs 9,999 m2 block)', () => {
    const { out } = run(80)
    expect(out.designs.map((d) => d.id)).toEqual(['A', 'B'])
    expect(out.designs[0].flats.count).not.toBe(out.designs[1].flats.count)
  })
  it('EIA uses the derived count: 80 flats or more is flagged (manual), never a pass', () => {
    const { out } = run(80)
    for (const d of out.designs) if (d.flats.count! >= 80) expect(row(d, 'EIA-FLAG').status).toBe('manual')
  })
  it('the size is sent for condos only', () => {
    const { input } = run(80, 'office')
    expect(input.avgFlatSize).toBeNull()
    useStore.getState().setUse('condo')
    useStore.getState().setAvgFlatSize(null)
  })
})
