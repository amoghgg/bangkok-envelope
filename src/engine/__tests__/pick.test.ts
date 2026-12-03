// Ruling (3 Dec): Design A is the true maximum floor area; ties within 1 m2 go to the lower building.
import { describe, expect, it } from 'vitest'
import { pick } from '../engine'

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
