// Amogh (4 Dec, 21:20): "the site renders slowly on other devices". Measured on the live site with a phone viewport,
// 4x CPU throttle and slow 4G: first screen 5.6 s (the whole 773 kB gzip bundle runs before anything shows), 2.8 s
// of long tasks in the first 3 s, the globe at 14 fps rendering at 2.6x pixel density, and hashed assets revalidated
// on every visit (max-age=0).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const root = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')

describe('the site renders faster on slower devices', () => {
  it('the first screen is in the HTML, shown before the script runs (the button waits for it)', () => {
    const h = root('index.html')
    expect(h).toMatch(/<div id="root">\s*<div class="intro" data-intro="globe" data-shell>/)
    expect(h).toMatch(/What can be built on a plot, and why\./)
    expect(h).toMatch(/<button id="go" type="button" disabled>Start in Bangkok<\/button>/)
    // A shared link (#v1=...) or reduced motion opens without the opening: the shell is removed at once.
    expect(h).toMatch(/\/\^#v\\d\+=\/\.test\(location\.hash\)/)
  })
  it('the 3D overlay library (deck.gl) loads after the map, not in the first bundle', () => {
    const m = root('src/map/MapView.tsx')
    expect(m).toMatch(/import type \{ EnvelopeOverlay, Scene \} from '\.\/envelopeLayer'/)
    expect(m).toMatch(/import\('\.\/envelopeLayer'\)/)
    expect(m).not.toMatch(/import \{ createEnvelopeOverlay/)
  })
  it('both maps cap their pixel density at 2 (the globe at 1.5)', () => {
    expect(root('src/map/MapView.tsx')).toMatch(/pixelRatio: Math\.min\(window\.devicePixelRatio \|\| 1, 2\)/)
    expect(root('src/map/IntroGlobe.tsx')).toMatch(/pixelRatio: Math\.min\(window\.devicePixelRatio \|\| 1, 1\.5\)/)
  })
  it('hashed assets are cached for a year, immutable', () => {
    const v = JSON.parse(root('vercel.json'))
    const a = v.headers.find((h: { source: string }) => h.source === '/assets/(.*)')
    expect(a.headers).toContainEqual({ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' })
  })
})
