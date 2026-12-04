// Pillar 3, item 5: the plain-text summary copied to the clipboard.
import { describe, expect, it } from 'vitest'
import { summaryText, type SummaryInput } from '../summary'

type Status = 'pass' | 'manual' | 'fail' | 'off'
const chk = (ruleId: string, status: Status, label = ruleId, assumes?: string) => ({ ruleId, status, label, ...(assumes ? { assumes } : {}) })
const floors = (n: number) => Array.from({ length: n }, () => ({ ring: [], z0: 0, z1: 0 }))
const design = (id: 'A' | 'B', checks: ReturnType<typeof chk>[]) => ({
  id, floors: floors(7), height: 21, gfa: 9998.94, cls: { highRise: false, extraLarge: false }, checks,
})

const base = (designs: ReturnType<typeof design>[]): SummaryInput => ({
  plotArea: 2400.4, roadWidth: 8, use: 'condo',
  site: 'This plot is limited by its 8 m road: Design A, 9,998 m2, is the largest design that does.',
  designs: designs as unknown as SummaryInput['designs'],
  assumptions: ['every floor plate at least 150 m2 (a design assumption, not law)'],
  answers: [],
  link: 'https://example.test/#v1=abc',
  underReview: true,
})

describe('summaryText', () => {
  it('has the plot, road as entered, use, site sentence, one line per design, the assumptions and the link', () => {
    const t = summaryText(base([design('A', [chk('Z10-FAR', 'pass')]), design('B', [chk('Z10-FAR', 'pass')])]))
    expect(t).toContain('2,400 m²')
    expect(t).toContain('8 m (as entered)')
    expect(t).toContain('Condominium')
    expect(t).toContain('This plot is limited by its 8 m road')
    expect(t).toMatch(/^Design A: 7 floors, 21\.0 m high, 9,998 m² of floor area, /m)
    expect(t).toMatch(/^Design B: 7 floors/m)
    expect(t).toContain('every floor plate at least 150 m²')
    expect(t).toContain('https://example.test/#v1=abc')
    expect(t).toContain('Engine under review: results unverified.')
    expect(t).not.toMatch(/m2\b/)
  })
  it('says "passes every" only when every check passes', () => {
    const all = summaryText(base([design('A', [chk('Z10-FAR', 'pass'), chk('Z10-OSR', 'pass')])]))
    expect(all).toContain('Passes every modelled rule.')
    expect(all).toContain('2 pass, 0 need review, 0 fail')
    const review = summaryText(base([design('A', [chk('Z10-FAR', 'pass'), chk('R-33-strip', 'manual', 'strip'), chk('PARK-BMA', 'manual', 'parking')])]))
    expect(review).not.toMatch(/passes every/i)
    expect(review).toContain('1 pass, 2 need review, 0 fail')
    expect(review).toMatch(/Needs review: .+; .+\./)
    const fail = summaryText(base([design('A', [chk('Z10-FAR', 'fail'), chk('Z10-OSR', 'pass')])]))
    expect(fail).not.toMatch(/passes every/i)
    expect(fail).toContain('1 check fails: not a legal design.')
    const off = summaryText(base([design('A', [chk('Z10-FAR', 'off'), chk('Z10-OSR', 'pass')])]))
    expect(off).not.toMatch(/passes every/i)
    expect(off).toContain('1 off')
  })
  it('names the needs-review items once each', () => {
    const t = summaryText(base([design('A', [chk('R-33-strip', 'manual'), chk('R-33-strip', 'manual')])]))
    expect(t.match(/Needs review: (.*)\./)![1].split('; ')).toHaveLength(1)
  })
  it('with no design offered, says so, and still gives the inputs and the link', () => {
    const t = summaryText({ ...base([]), site: 'Nothing can be built on this plot: the road setback and the boundary distances leave no ground.' })
    expect(t).toContain('No design is offered on this plot.')
    expect(t).toContain('Nothing can be built')
    expect(t).toContain('#v1=abc')
  })
  it('a road width not given yet is said so; the answers the result relies on are listed', () => {
    const t = summaryText({ ...base([]), roadWidth: null, site: null, answers: ['The north side: Soi A (on the map) is not a public road (your answer)'] })
    expect(t).toContain('road width not given')
    expect(t).toContain('Soi A (on the map) is not a public road')
  })
})

describe('the copied summary carries the roads note', () => {
  it('says roads come from OpenStreetMap and a missing road cannot be ruled out', async () => {
    const { MISSING_ROADS_NOTE } = await import('../RoadWarnings')
    expect(summaryText(base([design('A', [chk('Z10-FAR', 'pass')])]))).toContain(`Roads: ${MISSING_ROADS_NOTE}`)
    expect(summaryText(base([]))).toContain(`Roads: ${MISSING_ROADS_NOTE}`)
  })
})
