// Amogh (4 Dec, 14:37): a single design is never shown silently; the review banner is a three-state setting.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { loneNote, bannerText, OPEN_ISSUES } from '../panelLogic'
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

describe('one design: the card says so, with the engine\'s reason', () => {
  const one = (goal: string) => ({ designs: [{ goal }] }) as never
  it('the engine\'s own sentence', () => {
    expect(loneNote(one('Most floor area. Only one design is shown: no other passing design differs enough (2 floors, or 10% planted ground or plate).'))).toBe('Only one design is shown: no other passing design differs enough (2 floors, or 10% planted ground or plate).')
  })
  it('never silent: a plain line when the engine gives no reason', () => {
    expect(loneNote(one('Most floor area.'))).toBe('Only one design is shown: the search found no second design to offer.')
  })
  it('two designs: no note', () => {
    expect(loneNote({ designs: [{ goal: 'a' }, { goal: 'b' }] } as never)).toBeNull()
  })
  it('the panel shows it where the A/B choice would be', () => {
    expect(src('Proto.tsx')).toMatch(/data-lone/)
  })
})

describe('the review banner: three states, default unchanged', () => {
  it('(a) the current text, (b) hidden, (c) the count of open issues', () => {
    expect(bannerText('review', 'abc1234')).toBe('Engine under review: results unverified · build abc1234')
    expect(bannerText('hidden', 'abc1234')).toBeNull()
    expect(bannerText('issues', 'abc1234')).toBe(`Independent review: ${OPEN_ISSUES.length} known issues open`)
  })
  it('the state is (b) hidden (Amogh, 4 Dec 21:20: "no need of that 2 issues banner"); the list stays in Method and limits', () => {
    const a = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8')
    expect(a).toMatch(/const BANNER: BannerState = 'hidden'/)
    expect(src('Method.tsx')).toMatch(/id="open-issues"/)
  })
})
