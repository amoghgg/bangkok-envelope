// Amogh (4 Dec, 21:40): the guide in the bottom-left card only; one warning at a time, closable; a refresh starts
// clean at the draw guide and both refresh and Back warn first; Skip intro readable; two fonts; shadows on pop-ups;
// the JPG's long values wrap.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const src = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const root = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')
import { warningToShow, startsFresh, wrapValue } from '../ux3'

describe('the draw guide is the bottom-left card, alone', () => {
  it('#tut sits where the caption card sits; the caption card is not shown with it', () => {
    expect(src('ui/proto.css')).toMatch(/#tut \{ top: auto; bottom: 36px;/)
    expect(src('App.tsx')).toMatch(/!tutorial && !buildOpen && !details && \(noDesign/)
  })
})

describe('warnings: one at a time, never stacked, closable', () => {
  it('the zone comes first, then the road through the plot, then a system problem', () => {
    expect(warningToShow({ zone: 'Z', road: 'R', alert: 'A' }, new Set())).toEqual({ key: 'zone:Z', kind: 'zone' })
    expect(warningToShow({ zone: null, road: 'R', alert: null }, new Set())).toEqual({ key: 'road:R', kind: 'road' })
    expect(warningToShow({ zone: 'Z', road: 'R', alert: null }, new Set(['zone:Z']))).toEqual({ key: 'road:R', kind: 'road' })
    expect(warningToShow({ zone: null, road: null, alert: null }, new Set())).toBeNull()
  })
  it('the App renders one Warn, with a close button', () => {
    const a = src('App.tsx')
    expect((a.match(/<Warn[ >]/g) ?? []).length).toBe(1)
    expect(src('ui/Proto.tsx')).toMatch(/aria-label="Close this warning"/)
  })
})

describe('a refresh starts clean; refresh and Back warn first', () => {
  it('a reload opens no saved plot and no opening: it starts at the draw guide', () => {
    expect(startsFresh('reload')).toBe(true)
    expect(startsFresh('navigate')).toBe(false)
    expect(src('ui/LinkSync.tsx')).not.toMatch(/sessionStorage\.getItem/)
    expect(src('App.tsx')).toMatch(/startsFresh\(navType\(\)\)/)
  })
  it('with a plot, leaving or refreshing asks first; Back asks in the page', () => {
    const g = src('ui/LeaveGuard.tsx')
    expect(g).toMatch(/beforeunload/)
    expect(g).toMatch(/popstate/)
    expect(g).toMatch(/All progress will be lost/)
  })
})

describe('Skip intro, fonts, shadows', () => {
  it('Skip intro is a solid button', () => {
    expect(src('ui/proto.css')).toMatch(/#skip-intro \{[^}]*background: #1C1B1A;[^}]*color: #FEFEFE;/)
  })
  it('two fonts: Newsreader and Inter; nothing else is loaded or named', () => {
    const all = [src('ui/proto.css'), src('index.css'), src('main.tsx'), root('index.html')].join('\n')
    expect(all).not.toMatch(/IBM Plex|JetBrains Mono/)
    expect(root('index.html')).toMatch(/family=Inter:wght@400;500;600&family=Newsreader/)
  })
  it('every pop-up has a shadow', () => {
    expect(src('ui/proto.css')).toMatch(/\.glass, #warn, #details, #tut, #rw, \.ck-tip, #choose-sheet \.cs-paper, \.map-key \{ box-shadow: var\(--pop-shadow\)/)
  })
})

describe('the JPG wraps long values', () => {
  it('a long value breaks into lines of at most n characters, on spaces', () => {
    const v = 'the west side, on Soi Sukhumvit 35, 12.00 m wide'
    const ls = wrapValue(v, 22)
    expect(ls.join(' ')).toBe(v)
    expect(Math.max(...ls.map((l) => l.length))).toBeLessThanOrEqual(22)
    expect(wrapValue('2,400 m²', 22)).toEqual(['2,400 m²'])
  })
})
