// Ruling (3 Dec): Design A is the true maximum floor area; ties within 1 m2 go to the lower building.
import { describe, expect, it } from 'vitest'
import { pick, bDifference } from '../engine'
import { ledger } from '../../rules/schema'

const c = (gfa: number, height: number, planted = 0, regime = 'small') => ({ m: { gfa, height, planted }, regime }) as never

describe('Design A', () => {
  it('is the true maximum, not the lowest within 2%', () => {
    const [A] = pick([c(9852, 21), c(9998, 24)]) // seed 283's pair before the ruling
    expect((A as { m: { gfa: number } }).m.gfa).toBe(9998)
  })
  it('a tie within 1 m2 goes to the lower building', () => {
    const [A] = pick([c(10000, 30), c(9999.2, 27)])
    expect((A as { m: { height: number } }).m.height).toBe(27)
  })
  it('more than 1 m2 is not a tie', () => {
    const [A] = pick([c(10000, 30), c(9998.9, 27)])
    expect((A as { m: { gfa: number } }).m.gfa).toBe(10000)
  })
})

// Ruling (3 Dec, A/B minimum difference): B is shown only if it differs from A in floors by 2 or
// more, planted ground by 10% or more, or floor plate area by 10% or more. Each side of each line.
describe('Design B differs meaningfully from A', () => {
  const d = (gfa: number, storeys: number, planted: number, plate: number, regime = 'small') =>
    ({ m: { gfa, height: storeys * 3 + 3, planted, storeys, largestFloor: plate }, regime }) as never
  const A = d(10000, 6, 500, 1800)
  const shown = (b: never) => pick([A, b]).length === 2
  it('floors: 2 more qualifies, 1 more does not', () => {
    expect(shown(d(9500, 8, 500, 1800))).toBe(true)
    expect(shown(d(9500, 7, 500, 1800))).toBe(false)
    expect(shown(d(9500, 4, 500, 1800))).toBe(true) // 2 fewer
  })
  it('planted ground: 10% more qualifies, 9.8% does not', () => {
    expect(shown(d(9500, 6, 550, 1800))).toBe(true)
    expect(shown(d(9500, 6, 549, 1800))).toBe(false)
    expect(shown(d(9500, 6, 450, 1800))).toBe(true) // 10% less
  })
  it('floor plate: 10% larger qualifies, 9.9% does not', () => {
    expect(shown(d(9500, 6, 500, 1980))).toBe(true)
    expect(shown(d(9500, 6, 500, 1979))).toBe(false)
    expect(shown(d(9500, 6, 500, 1620))).toBe(true) // 10% smaller
  })
  it('the B card states which difference qualified it', () => {
    expect(bDifference(A, d(9500, 8, 600, 1800))).toEqual(['2 more floors', '20% more planted ground'])
    expect(bDifference(A, d(9500, 6, 500, 1620))).toEqual(['a 10% smaller floor plate'])
    expect(bDifference(A, d(9500, 7, 510, 1850))).toEqual([])
  })
  it('a qualifying candidate is chosen over a non-qualifying one that would otherwise win', () => {
    const near = d(9900, 6, 520, 1800) // most planted within 10%, but not different enough
    const far = d(9000, 9, 500, 1800)
    const [, B] = pick([A, near, far])
    expect(B).toBe(far)
  })
  it('the thresholds come from rules.json parameters, marked design assumption, not law', () => {
    for (const id of ['bMinFloorsDiff', 'bMinPlantedDiff', 'bMinPlateDiff']) {
      const p = ledger.parameters.find((x) => x.id === id)!
      expect(p.status).toBe('DESIGN ASSUMPTION, NOT LAW')
    }
  })
})
