// Amogh (4 Dec): a clean address bar. The inputs are no longer written into the address while the reader works; a
// #v1= link still opens exactly as before; Copy link gives the full link.
// 4 Dec 21:40 (Amogh): a reload no longer keeps the plot; it starts clean at the draw guide.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

describe('clean address bar', () => {
  it('the inputs are kept nowhere: not in the address, not in sessionStorage', () => {
    const l = src('LinkSync.tsx')
    expect(l).not.toMatch(/sessionStorage\.setItem/)
    expect(l).not.toMatch(/history\.replaceState\(history\.state, '', h \|\|/)
  })
  it('a #v1= link opens as before, then the address is cleaned; with no link a reload starts clean', () => {
    const l = src('LinkSync.tsx')
    expect(l).toMatch(/open\(location\.hash, true\)/)
    expect(l).toMatch(/history\.replaceState\(history\.state, '', `\$\{location\.pathname\}\$\{location\.search\}`\)/)
  })
  it('a Copy link button next to Copy summary, confirming "Link copied"', () => {
    const d = src('Details.tsx')
    expect(d).toMatch(/<CopyLink \/>\s*<CopySummary/)
    expect(src('LinkSync.tsx')).toContain("'Link copied'")
    expect(src('LinkSync.tsx')).toMatch(/navigator\.clipboard\.writeText\(currentLink\(\)\)/)
  })
})
