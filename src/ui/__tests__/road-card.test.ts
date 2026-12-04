// Design step 3: the road card's decisions (pure).
import { describe, it, expect } from 'vitest'
import { QUICK_WIDTHS, stepWidth, roadCardNeeded, defaultFrontEdge, tenMetreLine, roadCardCanConfirm } from '../roadCardLogic'

describe('road card', () => {
  it('steps by 0.5 m from the typed value, or from 8 m when empty, never below 2 m', () => {
    // Outside review 11 (4 Dec 22:15): on an empty field either button gives 8 m itself.
    expect(stepWidth(null, 1)).toBe(8)
    expect(stepWidth(null, -1)).toBe(8)
    expect(stepWidth(9.7, 1)).toBe(10)
    expect(stepWidth(10, -1)).toBe(9.5)
    expect(stepWidth(2, -1)).toBe(2) // 4 Dec 19:15: the card accepts 2 to 100 m
  })
  it('offers quick picks that straddle the 10 m line', () => {
    expect(QUICK_WIDTHS.some((w) => w < 10)).toBe(true)
    expect(QUICK_WIDTHS).toContain(10)
    expect([...QUICK_WIDTHS].sort((a, b) => a - b)).toEqual([...QUICK_WIDTHS])
  })
  it('opens after the plot closes until a side and a width are confirmed, and when asked again', () => {
    const base = { plotRing: [[0, 0], [1, 0], [1, 1]] as [number, number][], zoneOk: true, frontEdge: null as number | null, frontWidth: null as number | null, widthToConfirm: false, drawing: false }
    expect(roadCardNeeded(base)).toBe(true)
    expect(roadCardNeeded({ ...base, frontEdge: 0 })).toBe(true)
    expect(roadCardNeeded({ ...base, frontEdge: 0, frontWidth: 8 })).toBe(false)
    expect(roadCardNeeded({ ...base, frontEdge: 0, frontWidth: 8, widthToConfirm: true })).toBe(true)
    expect(roadCardNeeded({ ...base, plotRing: null })).toBe(false)
    expect(roadCardNeeded({ ...base, zoneOk: false })).toBe(false)
    expect(roadCardNeeded({ ...base, drawing: true })).toBe(false)
  })
  it("picks the map's road by default, and never overrides a side already chosen", () => {
    expect(defaultFrontEdge(null, [2, 0])).toBe(2)
    expect(defaultFrontEdge(null, [])).toBe(null)
    expect(defaultFrontEdge(1, [2])).toBe(1)
  })
  it('confirms only with a side and a width over 0', () => {
    expect(roadCardCanConfirm(0, 8)).toBe(true)
    expect(roadCardCanConfirm(null, 8)).toBe(false)
    expect(roadCardCanConfirm(0, null)).toBe(false)
    expect(roadCardCanConfirm(0, 0)).toBe(false)
  })
  it('says what 10 m unlocks with the rule file numbers', () => {
    expect(tenMetreLine()).toBe('A road of 10 m or more allows a building of 23 m or more, or of 10,000 m² or more (with at least 12 m of frontage); under 10 m it must stay under 23 m and under 10,000 m².')
  })
})
