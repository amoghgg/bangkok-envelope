// Pillar 2 (3 Dec): display formatting only. Units, thin spaces, Thai clause glosses, rule groups, trust.
import { describe, expect, it } from 'vitest'
import { pretty, gloss, groupOf, trustOf, area, metres, metreText } from '../text'

const T = ' '
describe('numbers and units', () => {
  it('area: thousands separator, thin space, m²', () => expect(area(9998.98)).toBe(`9,998${T}m²`))
  it('metres: one decimal', () => { expect(metres(21)).toBe(`21.0${T}m`); expect(metres(2)).toBe(`2.0${T}m`) })
  it('engine sentences: m2 becomes m², the space before a unit thin', () => {
    expect(pretty('under 23 m and under 10,000 m2.')).toBe(`under 23${T}m and under 10,000${T}m².`)
    expect(pretty('6 floors, 21.0 m high')).toBe(`6 floors, 21.0${T}m high`)
  })
  it('a metre value from a check row gets one decimal, and keeps more when it has them', () => {
    expect(metreText('2')).toBe('2.0'); expect(metreText('20')).toBe('20.0'); expect(metreText('1,234')).toBe('1,234.0')
    expect(metreText('2.25')).toBe('2.25'); expect(metreText('-')).toBe('-')
  })
  it('does not touch words that only start like units', () => expect(pretty('2 more floors')).toBe('2 more floors'))
})

describe('Thai clause gloss', () => {
  it('MR55 ข้อ 44 → MR 55 clause 44 (ข้อ 44)', () => expect(gloss('MR55 ข้อ 44')).toBe('MR 55 clause 44 (ข้อ 44)'))
  it('BMA 2544 ข้อ 52(1)', () => expect(gloss('BMA 2544 ข้อ 52(1)')).toBe('BMA 2544 clause 52(1) (ข้อ 52(1))'))
  it('several clauses in one source', () => expect(gloss('MR33 ข้อ 1; MR55 ข้อ 44 ¶2')).toBe('MR 33 clause 1 (ข้อ 1); MR 55 clause 44 (ข้อ 44) ¶2'))
  it('CP2556 ข้อ 17', () => expect(gloss('CP2556 ข้อ 17')).toBe('CP 2556 clause 17 (ข้อ 17)'))
})

describe('groups and trust', () => {
  it('every check rule has a group', () => {
    for (const id of ['R-55-cl41', 'R-SMALL-SIDE', 'BMA-55', 'R-33-cl4', 'R-55-cl44', 'R-CLASS-HIGH', 'R-CLASS-XL', 'R-33-roof']) expect(groupOf(id)).toBe('Shape')
    for (const id of ['Z10-FAR', 'Z10-OSR', 'Z10-PLANTED', 'R-55-cl33', 'R-33-cl6', 'BMA-52-1', 'PARK-BMA', 'EIA-FLAG']) expect(groupOf(id)).toBe('Amount')
    for (const id of ['R-33-road', 'R-33-onward', 'R-33-strip', 'R-33-cl3', 'R-33-2021', 'Z10-USE-OFFICE', 'Z10-USE-HOTEL']) expect(groupOf(id)).toBe('Access')
  })
  it('trust from rules.json status', () => {
    expect(trustOf('Z10-FAR')).toBe('checked')
    expect(trustOf('R-SMALL-SIDE')).toBe('assumed')
    expect(trustOf('PARK-BMA')).toBe('assumed')
    expect(trustOf('R-33-cl3')).toBe('review')
  })
})
