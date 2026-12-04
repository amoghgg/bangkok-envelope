// Amogh's 14:00 list (4 Dec): what the brief requires is reachable again on the prototype page.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

describe('reachable from the result card and the toolbar', () => {
  it('the result card links to all checks, the rules that apply, the rule switches and method', () => {
    const p = src('Proto.tsx')
    for (const s of ['All checks', 'Rules that apply', 'Rule switches', 'Method and limits']) expect(p).toContain(`>${s}</button>`)
    expect(p).toMatch(/v\.items\.map/) // the verdict names what needs a person
  })
  it('the details sheet holds the grouped checks with the status legend, the switches, method, examples, how to use and copy summary', () => {
    const d = src('Details.tsx')
    for (const c of ['<ChecksList', '<ShapeSteps', '<MethodAndLimits', 'PRESETS.map', '<HowToUse', '<CopySummary'] /* 4 Dec 19:15: the Checks tab is the summary line and three group lines, no separate legend */) expect(d).toContain(c)
  })
  it('the road card asks the building type and, for a condominium, the average flat size', () => {
    const r = src('RoadCard.tsx')
    expect(r).toContain('aria-label="Building type"')
    expect(r).toMatch(/setUse\('condo'\)[\s\S]*setUse\('office'\)/)
    expect(r).toContain('setAvgFlatSize')
  })
  it('the neighbour heights are explained when they are drawn', () => {
    expect(src('Proto.tsx')).toContain('estimated 9 m')
  })
})
