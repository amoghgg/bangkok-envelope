// S9 ruling (3 Dec): a mapped road centreline up to 4 m inside the plot is a road alongside, and the
// height check reads "needs review: the map shows a road just inside your boundary; check the boundary".
// Beyond 4 m it blocks, as before.
import { describe, expect, it } from 'vitest'
import { roadInPlot } from '../roadsNear'
import { computeLocal } from '../../engine/engine'
import { useStore, buildInput } from '../store'

type P = [number, number]
const ring: P[] = [[0, 0], [40, 0], [40, 60], [0, 60]]
const across = (y: number): P[] => [[-10, y], [50, y]]

describe('a mapped road inside the drawn plot', () => {
  it('outside the plot: none', () => expect(roadInPlot(ring, across(62))).toBe('none'))
  it('3.9 m inside along the north edge: just inside', () => expect(roadInPlot(ring, across(56.1))).toBe('just-inside'))
  it('4.0 m inside: just inside', () => expect(roadInPlot(ring, across(56))).toBe('just-inside'))
  it('4.5 m inside: through (blocks)', () => expect(roadInPlot(ring, across(55.5))).toBe('through'))
  it('across the middle: through', () => expect(roadInPlot(ring, across(30))).toBe('through'))
})

describe('the height check with a road just inside', () => {
  const run = (flag: boolean) => computeLocal(ring as never, [{ line: [[-200, -6], [300, -6]], width: 12, fronting: true }] as never,
    { use: 'condo', units: null, nearestStationM: null, overrun: 3, roadJustInside: flag } as never)
  it('is needs review with the ruled words, never pass', () => {
    const k = run(true).designs[0].checks.find((c) => c.ruleId === 'R-55-cl44')!
    expect(k.status).toBe('manual')
    expect(k.label).toMatch(/needs review: the map shows a road just inside your boundary; check the boundary/)
  })
  it('without it the check is unchanged', () => {
    expect(run(false).designs[0].checks.find((c) => c.ruleId === 'R-55-cl44')!.status).toBe('pass')
  })
  it('the store passes it to the engine and a new plot clears it', () => {
    const st = useStore.getState()
    st.setPlot(null, 'new')
    useStore.setState({ roadJustInside: true } as never)
    expect((buildInput({ ...useStore.getState(), plot: { type: 'Polygon', coordinates: [] }, zone: {} as never, roads: [{}] as never }) as { roadJustInside?: boolean })!.roadJustInside).toBe(true)
    st.setPlot(null, 'new')
    expect((useStore.getState() as unknown as { roadJustInside: boolean }).roadJustInside).toBe(false)
  })
})
