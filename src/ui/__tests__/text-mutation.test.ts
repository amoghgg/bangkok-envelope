// Mutation proof (3 Dec) for src/ui/text.ts: each test here kills a one-line break that the earlier
// tests let through. The mutant each one answers is named in the test title; the full table is in
// docs/review-fixes/text-mutation.txt.
import { describe, expect, it } from 'vitest'
import { pretty, area, metreText, groupOf, GROUP_ORDER, GROUP_HINT, TRUST, verdictText } from '../text'

const T = ' ' // thin space
const k = (status: string, label = 'x') => ({ status, label })

describe('numbers and units (mutation proof)', () => {
  it('M02: a bare m2 with no number before it still becomes m²', () => {
    expect(pretty('Condo average flat size, m2.')).toBe('Condo average flat size, m².')
    expect(pretty('minFloorPlate (m2)')).toBe('minFloorPlate (m²)')
  })
  it('M07: an area a hair under a whole number by float error is not floored a whole m² down', () => {
    expect(4.35 * 100).toBeLessThan(435) // precondition: 434.99999999999994
    expect(area(4.35 * 100)).toBe(`435${T}m²`)
  })
  it('M10: a negative metre value also gets its one decimal', () => {
    expect(metreText('-2')).toBe('-2.0')
    expect(metreText('-1,234')).toBe('-1,234.0')
  })
})

describe('groups, hints and trust words (mutation proof)', () => {
  it('M14: a rule in no group is shown under Shape', () => {
    expect(groupOf('NOT-A-RULE')).toBe('Shape')
  })
  it('M15: the groups are shown in the order Shape, Amount, Access (docs/STATUS.md, Pillar 2)', () => {
    expect(GROUP_ORDER).toEqual(['Shape', 'Amount', 'Access'])
  })
  it('M16: each group hint describes its own group, and no two hints are the same', () => {
    expect(new Set(Object.values(GROUP_HINT)).size).toBe(3)
    expect(GROUP_HINT.Shape).toMatch(/tall/)
    expect(GROUP_HINT.Amount).toMatch(/floor area/)
    expect(GROUP_HINT.Access).toMatch(/road/)
  })
  it('M17: the trust chips say what docs/DESIGN.md says, and no two say the same', () => {
    expect(TRUST.checked).toBe('checked against the Thai text')
    expect(TRUST.assumed).toMatch(/^assumed/)
    expect(TRUST.review).toMatch(/needs review/)
    expect(new Set(Object.values(TRUST)).size).toBe(3)
  })
})

describe('the card verdict (mutation proof)', () => {
  it('M22: a rule that needs review in several places is listed once', () => {
    const v = verdictText([k('pass'), k('manual', 'Height line'), k('manual', 'Height line'), k('manual', 'Fire road')])
    expect(v.items).toEqual(['Height line', 'Fire road'])
  })
  it('M25: the count in the headline is the number of distinct items listed', () => {
    const v = verdictText([k('manual', 'Height line'), k('manual', 'Height line'), k('manual', 'Fire road')])
    expect(v.head).toBe('No rule fails; 2 items need a person to confirm.')
  })
  it('M23: one fail reads "1 check fails", two read "2 checks fail"', () => {
    expect(verdictText([k('pass'), k('fail')]).head).toBe('1 check fails: not a legal design.')
    expect(verdictText([k('fail'), k('fail'), k('pass')]).head).toBe('2 checks fail: not a legal design.')
  })
  it('M24: a design that fails says it fails, even with a rule switched off', () => {
    expect(verdictText([k('fail'), k('off'), k('manual', 'Fire road')]).head).toBe('1 check fails: not a legal design.')
  })
})
