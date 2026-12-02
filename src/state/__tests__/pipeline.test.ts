// Store -> buildInput -> compute(): the drawn plot, grouped frontage,
// confirmed width, zone and use reach the real engine.
import { describe, expect, it } from 'vitest'
import { buildInput, useStore } from '../store'
import { compute } from '../../engine/engine'
import { toLngLat } from '../localFrame'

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
})
