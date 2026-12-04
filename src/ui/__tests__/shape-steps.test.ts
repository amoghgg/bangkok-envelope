// Moment 1: four manual switches, each with its caption from a real compute() result.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ShapeSteps } from '../ShapeSteps'
import { toLngLat } from '../../state/localFrame'

const plot = { type: 'Polygon' as const, coordinates: [[...toLngLat([[0, 0], [40, 0], [40, 60], [0, 60]], [100.5738, 13.7395]), toLngLat([[0, 0]], [100.5738, 13.7395])[0]]] }

describe('ShapeSteps', () => {
  it('renders the four rules as switches with this plot\'s numbers and clauses', () => {
    // A road 4 m south of the plot's south edge (local y = -4), 8 m wide.
    const road = { line: [[-200, -4], [300, -4]] as [number, number][], width: 8, fronting: true }
    const input = { plot, roads: [road], zone: { id: 'ย.10', far: 8, osr: 0.04 }, use: 'condo', floorHeight: 3, overrun: 3, active: {}, nearestStationM: null, units: null } as never
    // Pillar 2: formatted display (thin spaces, m², clause glosses); read back as plain text.
    const html = renderToStaticMarkup(createElement(ShapeSteps, { input, regime: 'small' })).replace(/\u2009/g, ' ').replace(/m²/g, 'm2')
    expect((html.match(/type="checkbox"/g) || []).length).toBe(4)
    expect(html).toMatch(/Road setback: 2.0 m from the front boundary on this 8.0 m road \(MR 55 clause 41 \(ข้อ 41\)\)/)
    expect(html).toMatch(/Boundary clearance: 3.0 m/)
    expect(html).toMatch(/Height line: at most 2 x the distance to the far side of the road: 20.0 m at the setback line, 2.0 m from the front boundary, rising 2 m for every 1 m further back/)
    expect(html).toMatch(/Without the setbacks and the class cap, the whole plot, [0-9,]+ m2, could be built on, up to [0-9.]+ m, where the height line stands at the back of the plot\./)
    expect(html).toMatch(/Class cap: under 23.0 m/)
    expect(html).toMatch(/Replay/)
    expect(html).not.toMatch(/\d\.\d+ m2/) // areas whole m², never 2,400.3 (pillar 2)
  })
})
