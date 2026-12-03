// Rulings of 3 Dec: rules.json edits (permitted once) and what reads them.
import { describe, expect, it } from 'vitest'
import { ledger, parameterDefaults } from '../schema'
import { designAssumptions, liftCoreArea } from '../../engine/engine'

const p = (id: string) => ledger.parameters.find((x) => x.id === id)!

describe('design assumptions in rules.json', () => {
  it.each([['liftCoreArea', 50], ['minFloorPlate', 400], ['maxSlenderness', 8]])('%s = %s, status DESIGN ASSUMPTION, NOT LAW', (id, v) => {
    expect(p(id as string).value).toBe(v)
    expect(p(id as string).status).toBe('DESIGN ASSUMPTION, NOT LAW')
  })
  it('the engine reads them', () => {
    expect(liftCoreArea()).toBe(50)
    expect(designAssumptions()).toEqual({ minFloorPlate: 400, maxSlenderness: 8 })
  })
})

describe('plantedShareBasis', () => {
  it('value is halfOfOsrRequirement (decision 4, cannot be read two ways)', () => {
    expect(parameterDefaults.plantedShareBasis).toBe('halfOfOsrRequirement')
  })
})

describe('parkingBasis note', () => {
  it('no longer says RULES.md or GEOMETRY.md divide total floor area', () => {
    expect(p('parkingBasis').note ?? '').not.toMatch(/divide total floor area/)
  })
})
