// Amogh (4 Dec, 20:40): five fixes after 3f4c4af went live.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const src = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')

describe('1. New plot: the old plot leaves with a transition, at once', () => {
  it('New plot fades the old plot out (camera.vanish); drawing\'s start clears it', () => {
    const app = src('App.tsx')
    expect(app).toMatch(/const startNewPlot[\s\S]{0,400}camera\.vanish\(/)
    // Outside review 14 (4 Dec 22:15): the old plot is only faded, not cleared, until drawing starts, so Esc while
    // drawing brings it back; drawing's start clears it and puts the layers' opacity back.
    expect(app).not.toMatch(/vanish\([^)]*\)\.then\(\(\) => \{[^}]*drawRef\.current\?\.clear\(\)/)
    expect(app).toMatch(/const start = \(\) => \{ drawRef\.current\?\.startDrawing\(why\); camera\.unvanish\(\) \}/)
  })
  it('vanish fades every plot layer, the building and the allowed space, then restores them', () => {
    const m = src('map/MapView.tsx')
    for (const id of ['plot-fill', 'plot-line', 'front-edge', 'design-floors']) expect(m).toContain(`'${id}'`)
    expect(m).toMatch(/vanish\(ms[^)]*\): Promise<void>/)
    expect(m).toMatch(/unvanish\(\)/)
  })
})

import { INTRO_STOPS, zoneOutline } from '../intro'
describe('2. The street stop highlights the whole road, not a point', () => {
  it('Soi Sukhumvit 35 as a line from Sukhumvit Road to its end (OpenFreeMap), drawn as a highlighted road', () => {
    const r = INTRO_STOPS[2].road!
    expect(r.length).toBeGreaterThanOrEqual(5)
    expect(r[0]).toEqual([100.56866, 13.731261])
    expect(r[r.length - 1]).toEqual([100.569754, 13.736274])
    const g = src('map/IntroGlobe.tsx')
    expect(g).toMatch(/'road-glow'/)
    expect(g).toMatch(/'road-line'/)
    expect(g).not.toMatch(/lab\.innerHTML = `<i><\/i>/) // no dot: the label sits beside the highlighted road
  })
})

describe('3. Each caption appears on arrival; the city stop centres on the marked zone', () => {
  it('the caption is set when the flight lands, not when it leaves', () => {
    const g = src('map/IntroGlobe.tsx')
    expect(g).toMatch(/arrived/)
    expect(g).not.toMatch(/flight\.current = \{[^}]*\}\n\s*setStop\(s\)/)
  })
  it('the city stop is framed on the zone outline (its bounds), clear of the caption card', () => {
    const g = src('map/IntroGlobe.tsx')
    expect(g).toMatch(/cameraForBounds\(zoneBounds\(\)/)
    const b = zoneOutline().features.length
    expect(b).toBeGreaterThan(0)
  })
  it('Skip intro stays on screen for the whole descent, outside the caption card', () => {
    const g = src('map/IntroGlobe.tsx')
    expect(g).toMatch(/id="skip-intro"/)
  })
})

describe('4. Checks: one column of cards (opening a check moves nothing sideways), neutral tiles, drawn status marks', () => {
  const css = src('ui/proto.css'), k = src('ui/Checks.tsx')
  it('the cards stack in one column; the checks inside a card sit on an even grid', () => {
    expect(css).toMatch(/#details \.ck-cards \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/)
    expect(css).toMatch(/#details \.ck-chips \{ display: grid; grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, 180px\), 1fr\)\);/)
  })
  it('no tinted pills: tiles are white with a hairline; status is a small drawn mark', () => {
    expect(css).not.toMatch(/\.ck-chip\.st-pass \{ background: #EAF4EE/)
    expect(css).not.toMatch(/\.ck-chip \{[^}]*border-radius: 999px/)
    expect(k).toMatch(/<StatusGlyph status=\{k\.status\} \/>\{name\}/)
    expect(k).toMatch(/export function StatusGlyph/)
  })
  it('trust in the working is plain text with a mark, not a boxed chip', () => {
    expect(k).toMatch(/<dt>Trust<\/dt><dd><span className=\{`trust-line \$\{trust\}`\}>/)
  })
})
