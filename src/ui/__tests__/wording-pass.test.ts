// Wording pass (rulings 4 Dec), the panel's text. Display only.
import { describe, expect, it } from 'vitest'
import { rowValues, displayRuleName, rowText } from '../../engine/display'
import { ledger } from '../../rules/schema'
import { stepCaption, withoutThemText } from '../ShapeSteps'
import { setbackLineLabel } from '../../map/sceneLabels'
import { allowedSpaceToggleText, methodShown, methodEvidence } from '../Method'
import type { Check } from '../../state/engineClient'

const row = (o: Partial<Check>): Check => ({ ruleId: 'R-CLASS-XL', label: '', status: 'pass', measured: 0, limit: 0, unit: 'm2', compare: '<', source: '', ...o })

describe('row numbers: whole m2 and one decimal for metres in the row, exact when opened, rounded to nearest', () => {
  it('9,998.946 m2 shows 9,999 in the row and 9,998.946 when opened', () => {
    expect(rowValues(row({ measured: 9998.946, limit: 10000 }), 'row').measured).toBe('9,999')
    expect(rowValues(row({ measured: 9998.946, limit: 10000 }), 'exact').measured).toBe('9,998.946')
  })
  it('731.026 >= 720.1: 731 >= 720 in the row (nearest, not down), exact when opened', () => {
    const v = rowValues(row({ ruleId: 'BMA-52-1', measured: 731.026, limit: 720.1, compare: '>=' }), 'row')
    expect(v).toEqual({ measured: '731', limit: '720' })
    expect(rowValues(row({ ruleId: 'BMA-52-1', measured: 731.026, limit: 720.1, compare: '>=' }), 'exact')).toEqual({ measured: '731.026', limit: '720.1' })
  })
  it('metres: one decimal in the row', () => {
    expect(rowValues(row({ ruleId: 'R-55-cl41', unit: 'm', measured: 2.04, limit: 2, compare: '>=' }), 'row')).toEqual({ measured: '2.0', limit: '2.0' })
  })
  it('rounding never puts a value on the wrong side: 9,999.85 < 10,000 is not shown as 10,000 < 10,000', () => {
    const v = rowValues(row({ measured: 9999.85, limit: 10000 }), 'row')
    expect(Number(v.measured.replace(/,/g, ''))).toBeLessThan(Number(v.limit.replace(/,/g, '')))
  })
  it('a failing value is never shown on the passing side', () => {
    const v = rowValues(row({ ruleId: 'Z10-FAR', compare: '<=', status: 'fail', measured: 19200.4, limit: 19200 }), 'row')
    expect(Number(v.measured.replace(/,/g, ''))).toBeGreaterThan(Number(v.limit.replace(/,/g, '')))
  })
})

describe('no internal words in visible names', () => {
  it('no rule name shown says "regime" or "size class"; the small side distance reads "Side and rear distance"', () => {
    for (const r of ledger.rules) expect(displayRuleName(r.name), r.id).not.toMatch(/regime|size class/i)
    expect(displayRuleName(ledger.rules.find((r) => r.id === 'R-SMALL-SIDE')!.name)).toBe('Side and rear distance')
  })
  it('the allowed-space toggle names what it shows without "size class"', () => {
    expect(allowedSpaceToggleText('large')).not.toMatch(/size class|regime/i)
  })
  it('reviewer W1: the toggle never claims the most the rules allow; it matches Method and limits (a minimum)', () => {
    expect(allowedSpaceToggleText('small')).toBe('Show the allowed space (translucent green) for a building under 23 m and under 10,000 m2: the space this search found, so the rules may allow more')
    expect(allowedSpaceToggleText('large')).toBe('Show the allowed space (translucent green) for a high-rise or extra-large building: the space this search found, so the rules may allow more')
    for (const r of ['small', 'large'] as const) expect(allowedSpaceToggleText(r)).not.toMatch(/the most the rules allow/)
  })
})

describe('long labels', () => {
  it('a label over 25 words shows its first clause; the rest opens below', () => {
    const t = rowText('Parking inside the building: 299 spaces provided, 400 required (8,372 m2, counted in floor area); 1 space per flat of 60 m2 or more (smaller flats add none; an assumed reading)')
    expect(t.label).toBe('Parking inside the building: 299 spaces provided, 400 required (8,372 m2, counted in floor area)')
    expect(t.detail).toMatch(/^1 space per flat of 60 m2 or more/)
  })
})

describe('height line: the step caption and the map label tell the same story as the check row', () => {
  const r = { shape: { regime: 'small', frontSetback: 2, otherClearance: 3, footprintArea: 1, heightAtFrontFace: 20, classCap: 23, refHeight: 136 } } as never
  it('caption: 20.0 m at the setback line, 2.0 m back, rising 2 m per metre back', () => {
    expect(stepCaption('height', r, 8)).toBe('Height line: at most 2 x the distance to the far side of the road: 20.0 m at the setback line, 2.0 m from the front boundary, rising 2 m for every 1 m further back (MR55 ข้อ 44).')
  })
  it('map label: "20.0 m at the setback line"', () => {
    expect(setbackLineLabel(20).replace(/\u2009/g, ' ')).toBe('20.0 m at the setback line')
  })
})

describe('"Without them", as one plain sentence', () => {
  it('reads as one sentence a client can follow', () => {
    // Reviewer W3: the 136 m comes from the height line, so the sentence does not say "none of these rules".
    expect(withoutThemText(2400, 136)).toBe('Without the setbacks and the class cap, the whole plot, 2,400 m2, could be built on, up to 136.0 m, where the height line stands at the back of the plot.')
    expect(withoutThemText(2400, 136)).not.toMatch(/none of these rules/)
  })
})

describe('Method and limits: plain sentences shown, evidence folded', () => {
  const ev = methodEvidence({ drops: { minFloorPlate: 0, maxSlenderness: 0 }, smallestPlate: 1652.4, narrowest: 34, height: 21 })
  it('shown: Design A and the allowed space as minimums, in plain words, with no test figures', () => {
    const s = methodShown().join(' ')
    expect(s).toContain('Design A: the largest design the tool found, not a proven maximum. On about one test plot in eight a larger legal design exists, so treat the floor area as a minimum.')
    expect(s).toMatch(/Allowed space: .*treat it as a minimum too\./)
    expect(s).not.toMatch(/172|19,409|25,375|set aside: \d/)
  })
  it('folded: the 172-plot figures, the Soi 35 example, the slow limit sentence, and this design\'s plate numbers, each with its source', () => {
    const e = ev.join(' ')
    expect(e).toMatch(/172 random test plots.*151 had a design.*132.*16.*24\.1%.*Source: docs\/review-fixes\/finer-search-ext-900000\.jsonl/)
    expect(e).toMatch(/19,409 m2.*25,375 m2.*Source:/)
    expect(e).toMatch(/on a few long L-shaped plots the limit sentence can take up to about 13 s; the result itself does not wait for it\. Source: docs\/DECISIONS\.md D17/)
    expect(e).toMatch(/Candidates set aside: 0 by the floor-plate limit, 0 by the slenderness limit/)
    expect(e).toMatch(/This design: smallest plate 1,652 m2, height 0\.62 x its narrowest plate width \(34\.0 m\)\. Source: this result/)
  })
})
