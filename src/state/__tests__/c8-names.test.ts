// Group C8 (3 Dec): no internal names on screen. Sides are named by direction (and by the mapped road's
// name when the map has one), never "edge N"; the engine's status line and request number are not shown.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { computeLocal } from '../../engine/engine'
import { useStore, sideLabel } from '../store'
import { PRESETS } from '../presets'

describe('C8: no internal names on screen', () => {
  it('sideLabel names a side by direction, and adds the mapped road name when there is one', () => {
    const st = useStore.getState()
    st.setPlot(null, 'new'); st.setPlot(PRESETS[0].ring, 'new')
    const s = useStore.getState()
    for (let e = 0; e < s.plotRing!.length; e++) expect(sideLabel(s, e)).toMatch(/^the (north|south|east|west|north-east|north-west|south-east|south-west) side/)
    useStore.setState({ mapRoadNames: { 0: 'Soi Test' } })
    expect(sideLabel(useStore.getState(), 0)).toMatch(/side, on Soi Test$|side \(Soi Test\)$/)
  })
  it('the height-check row never says "edge N"', () => {
    const o = computeLocal([[0, 0], [30, 0], [30, 40], [0, 40]] as never,
      [{ line: [[-200, -4], [300, -4]], width: 8, fronting: true }] as never,
      { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3, unmarkedRoadNear: true, clearedEdges: [1, 2] } as never)
    for (const d of o.designs) for (const c of d.checks) expect(c.label).not.toMatch(/\bedges? \d/i)
  })
  it('the app shows no "edge N", no "Edge N" and no engine status or request number', () => {
    for (const f of ['src/App.tsx', 'src/ui/RoadWarnings.tsx']) {
      const t = readFileSync(f, 'utf8')
      expect(t).not.toMatch(/`edges? \$\{|>Edge \{|Engine: \{status\}|request \$\{output/)
    }
  })
})
