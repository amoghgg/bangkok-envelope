// Block 6 (3 Dec): the readable panel's pure parts.
import { describe, expect, it } from 'vitest'
import { STATUS, classText, confidenceOf } from '../Checks'

describe('four status treatments', () => {
  it('pass, fail, needs review and off differ in icon, word and colour (never colour alone)', () => {
    const s = (['pass', 'fail', 'manual', 'off'] as const).map((k) => STATUS[k])
    expect(s.map((x) => x.word)).toEqual(['pass', 'fail', 'needs review', 'off'])
    for (const key of ['icon', 'word', 'color'] as const) expect(new Set(s.map((x) => x[key])).size).toBe(4)
  })
})

describe('class per design', () => {
  it('names the derived class in words', () => {
    expect(classText({ highRise: false, extraLarge: false })).toBe('under 23 m and under 10,000 m2')
    expect(classText({ highRise: true, extraLarge: false })).toBe('high-rise (23 m or more)')
    expect(classText({ highRise: false, extraLarge: true })).toBe('extra-large (10,000 m2 or more)')
    expect(classText({ highRise: true, extraLarge: true })).toBe('high-rise and extra-large')
  })
})

describe('rule confidence from rules.json', () => {
  it('ASSUMED rules are labelled assumed; MEDIUM ones medium confidence; CHECKED and MANUAL carry no label', () => {
    expect(confidenceOf('R-SMALL-SIDE')).toBe('assumed')
    expect(confidenceOf('BMA-52-1')).toBe('medium confidence')
    expect(confidenceOf('Z10-FAR')).toBeNull()
    expect(confidenceOf('R-33-onward')).toBeNull()
  })
})
