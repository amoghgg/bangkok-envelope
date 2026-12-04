// Amogh (4 Dec, 19:15), items 2 to 4: Details in tabs, toolbar hints, the glossary.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { isValidElement } from 'react'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')

describe('2a. five tabs; the result card buttons open the matching tab; only the content scrolls', () => {
  it('the tabs, in order', async () => {
    const { DETAIL_TABS, tabFor } = await import('../Details')
    expect(DETAIL_TABS.map((t) => t.label)).toEqual(['Checks', 'Rules', 'Try the rules', 'Method', 'Examples'])
    expect([tabFor('checks'), tabFor('rules'), tabFor('switches'), tabFor('method'), tabFor('more')]).toEqual(['checks', 'rules', 'switches', 'method', 'examples'])
  })
  it('the sheet does not scroll, the tab body does', () => {
    const c = read('../proto.css')
    expect(c).toMatch(/#details \{ display: flex; flex-direction: column; overflow: hidden;/)
    expect(c).toMatch(/#details \.dt-body \{ flex: 1 1 auto; min-height: 0; overflow-y: auto;/)
  })
})

describe('2b (19:45). Checks: three cards with chips', () => {
  it('card counts', async () => {
    const { cardCount } = await import('../Checks')
    expect(cardCount(Array(6).fill({ status: 'pass' }))).toBe('6 of 6 pass')
    expect(cardCount([{ status: 'pass' }, { status: 'manual' }, { status: 'manual' }] as never)).toBe('1 of 3 pass · 2 need review')
  })
  it('chips by status with an icon; a chip opens its working under the card; a working link clicks its chip', () => {
    const k = read('../Checks.tsx')
    expect(k).toMatch(/className=\{`ck-chip st-\$\{k\.status\}/)
    expect(k).toMatch(/<StatusGlyph status=\{k\.status\} \/>\{name\}/) // 4 Dec 20:40: a drawn mark replaced the text glyph
    expect(k).toMatch(/className="ck-work"/)
    expect(k).toMatch(/if \(chip\.getAttribute\('aria-expanded'\) !== 'true'\) chip\.click\(\)/)
  })
  it('3. seven checks replay their i animation on the main map; the rest show one line', async () => {
    const { PREVIEW_ROW, checkMeaning } = await import('../Checks')
    expect(new Set(Object.values(PREVIEW_ROW))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6]))
    expect(checkMeaning({ label: 'Road connects onward; more' })).toBe('Road connects onward.')
    expect(read('../Proto.tsx')).toMatch(/window\.addEventListener\('preview-row', on\)/)
  })
  it('the Rules tab is one card per rule', async () => {
    expect(read('../Result.tsx')).toMatch(/export function RuleCards/)
    expect(read('../Details.tsx')).toMatch(/<RuleCards rules=\{output\.rules\} \/>/)
  })
})

describe('2c. Method: three plain sentences, then Read more', () => {
  it('the sentences', async () => {
    const { methodBrief } = await import('../Method')
    const s = methodBrief(3)
    expect(s).toHaveLength(3)
    expect(s[2]).toBe('The independent review has 3 known issues open, listed under Read more.')
    expect(read('../Method.tsx')).toMatch(/<summary>Read more<\/summary>/)
  })
})

describe('2d. small status icon, solid sheet', () => {
  it('css', () => {
    const c = read('../proto.css')
    expect(c).toMatch(/#details \.status \.ic, #details \.counts \.ic \{ min-width: 0; width: 14px; height: auto; padding: 0; border: 0;/)
    expect(c).toMatch(/background: #FAF9F6; backdrop-filter: none;/)
  })
})

describe('3. toolbar hints show at once on hover and focus', () => {
  it('each button has its short label and no slow title', () => {
    const p = read('../Proto.tsx')
    const bar = p.slice(p.indexOf('export function TopBar'), p.indexOf('\n}\n', p.indexOf('export function TopBar')))
    for (const h of ['Satellite photo', '2D / 3D', 'Turn left', 'Turn right', 'Orbit', 'Road', 'New plot', 'Details']) expect(bar).toContain(`data-hint="${h}"`)
    expect(bar).not.toMatch(/ title=/)
    expect(read('../proto.css')).toMatch(/#bar \[data-hint\]:hover::after, #bar \[data-hint\]:focus-visible::after \{ content: attr\(data-hint\)/)
  })
})

describe('4. glossary', () => {
  it('one plain sentence per term, all twelve', async () => {
    const { GLOSSARY } = await import('../glossary')
    expect(GLOSSARY.map((g) => g.term)).toEqual(['setback', 'boundary clearance', 'floor area ratio (FAR)', 'open space ratio (OSR)', 'high-rise', 'extra-large building', 'frontage', 'height line', 'roof overrun', 'planted ground', 'EIA', 'building class'])
    for (const g of GLOSSARY) expect(g.def).toMatch(/^[A-Z][^]*\.$/)
  })
  it('first occurrence per card only', async () => {
    const { glossText } = await import('../glossary')
    const seen = new Set<string>()
    const a = glossText('Road setback and the setback again', seen) as unknown[]
    expect(a.filter(isValidElement)).toHaveLength(1)
    expect(glossText('another setback', seen)).toBe('another setback')
  })
  it('used in the result card, the caption card and the Checks tab', () => {
    expect((read('../Proto.tsx').match(/glossText\(/g) ?? []).length).toBeGreaterThanOrEqual(5)
    expect(read('../Checks.tsx')).toMatch(/glossText\(pretty\(lt\.label\), seen\)/)
  })
})

