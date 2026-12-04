// Amogh (4 Dec, 20:00): the sheet's figures equal the card's for A and for B; the L2 case shows no limit sentence.
import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
vi.mock('../../engine/display', async (orig) => ({ ...(await orig<object>()), siteSentence: () => 'This plot is limited by its floor area ratio.' }))
import { sheetData, SCOPE_LINE } from '../ChooseSheet'
import { panelValues, PANEL_ROWS } from '../panelLogic'
import { computeLocal } from '../../engine/engine'

const rect = (w: number, h: number) => [[0, 0], [w, 0], [w, h], [0, h]] as [number, number][]
const out = computeLocal(rect(50, 60) as never, [{ line: [[-200, -4], [300, -4]], width: 12, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)
const st = (o: unknown) => ({ output: o, plotRing: null, frontEdge: null, frontWidth: 12, mapRoadNames: {}, use: 'condo', avgFlatSize: null }) as never

describe('Choose this design: the sheet', () => {
  it('has designs to test with', () => { expect(out.designs.length).toBeGreaterThan(0) })
  for (const i of [0, 1]) {
    it(`figures equal the card's for design ${['A', 'B'][i]}`, () => {
      const d = out.designs[i]
      if (!d) return
      const s = sheetData(st(out), d, 3000)
      expect(s.figures.map(([k]) => k)).toEqual([...PANEL_ROWS])
      expect(s.figures.map(([, v]) => v)).toEqual(panelValues(d))
      expect(s.title).toMatch(new RegExp(`^Design ${d.id}: `))
    })
  }
  it('the clear case shows the limit sentence; the L2 case does not', () => {
    const clear = sheetData(st({ ...out, limit: { ...(out.limit ?? {}), together: false } }), out.designs[0], 3000)
    expect(clear.limit).toBe('This plot is limited by its floor area ratio.')
    const top = Math.max(...Array.from(out.mesh!.positions).filter((_, j) => j % 3 === 2))
    const l2 = sheetData(st({ ...out, limit: { ...(out.limit ?? {}), together: true }, designs: [{ ...out.designs[0], height: top }] }), out.designs[0], 3000)
    expect(l2.limit).toBeNull()
  })
  it('the scope line and print rules', () => {
    expect(SCOPE_LINE).toBe('This tool applies the Bangkok building rules for zone ย.10. It is not a permit check.')
    const c = readFileSync(new URL('../proto.css', import.meta.url), 'utf8')
    expect(c).toMatch(/@page \{ size: A4;/)
    expect(c).toMatch(/body\.printing-sheet \* \{ visibility: hidden !important; \}/)
  })
})
