// Amogh (4 Dec): a clean address bar. The inputs are no longer written into the address while the reader works; a
// #v1= link still opens exactly as before; a reload keeps the plot (sessionStorage); Copy link gives the full link.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

describe('clean address bar', () => {
  it('the inputs go to sessionStorage, not the address', () => {
    const l = src('LinkSync.tsx')
    expect(l).toMatch(/sessionStorage\.setItem\(SESSION_KEY, h\)/)
    expect(l).not.toMatch(/history\.replaceState\(history\.state, '', h \|\|/)
  })
  it('a #v1= link opens as before, then the address is cleaned; with no link a reload reopens the session', () => {
    const l = src('LinkSync.tsx')
    expect(l).toMatch(/open\(location\.hash \|\| sessionStorage\.getItem\(SESSION_KEY\) \|\| '', true\)/)
    expect(l).toMatch(/history\.replaceState\(history\.state, '', `\$\{location\.pathname\}\$\{location\.search\}`\)/)
  })
  it('a Copy link button next to Copy summary, confirming "Link copied"', () => {
    const d = src('Details.tsx')
    expect(d).toMatch(/<CopyLink \/>\s*<CopySummary/)
    expect(src('LinkSync.tsx')).toContain("'Link copied'")
    expect(src('LinkSync.tsx')).toMatch(/navigator\.clipboard\.writeText\(currentLink\(\)\)/)
  })
})
