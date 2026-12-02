// Block 2 (3 Dec): displayed numbers. Areas are rounded DOWN; heights and
// distances are rounded so a passing value never shows past its limit.
import { describe, expect, it } from 'vitest'
import { areaText, rowValues } from '../format'
import type { Check } from '../../state/engineClient'

const row = (o: Partial<Check>): Check => ({ ruleId: 'R-CLASS-XL', label: '', status: 'pass', measured: 0, limit: 0, unit: 'm2', compare: '<', source: '', ...o })

describe('display', () => {
  it('areas round down: 9,999.85 shows as 9,999 in text, 9,999.85 in the table; 10,000.00 as 10,000', () => {
    expect(areaText(9999.85)).toBe('9,999')
    expect(areaText(10000)).toBe('10,000')
    expect(rowValues(row({ measured: 9999.85, limit: 10000 })).measured).toBe('9,999.85')
    expect(rowValues(row({ measured: 9999.999, limit: 10000 })).measured).toBe('9,999.99')
  })
  it('a passing height within tolerance of its limit never shows over it', () => {
    const v = rowValues(row({ ruleId: 'R-55-cl44', unit: 'm', compare: '<=', measured: 21.0000005, limit: 20.999999999 }))
    expect(Number(v.measured.replace(/,/g, ''))).toBeLessThanOrEqual(Number(v.limit.replace(/,/g, '')))
  })
  it('a passing distance never shows under its minimum', () => {
    const v = rowValues(row({ ruleId: 'R-55-cl41', unit: 'm', compare: '>=', measured: 1.9999995, limit: 2 }))
    expect(Number(v.measured)).toBeGreaterThanOrEqual(Number(v.limit))
  })
  it('a failing value always shows on the wrong side (more decimals if needed)', () => {
    const v = rowValues(row({ ruleId: 'R-55-cl44', unit: 'm', compare: '<=', status: 'fail', measured: 21.004, limit: 21 }))
    expect(Number(v.measured)).toBeGreaterThan(Number(v.limit))
    const a = rowValues(row({ status: 'fail', measured: 10000, limit: 10000 }))
    expect(a.measured).toBe('10,000')
  })
})
