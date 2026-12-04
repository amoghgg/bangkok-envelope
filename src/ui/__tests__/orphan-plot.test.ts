// BLOCKER (Amogh, 4 Dec, live 0d2b7f2): a closed plot on the map while the page said "No plot yet". Not
// reproduced; these pin the guards added for it. The browser half is e2e/routes.mjs.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { INTRO_STOPS, introTimeline, INTRO_SPEEDUP } from '../intro'
const src = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')

describe('a plot on the map is never left behind "No plot yet"', () => {
  it('the draw control can adopt a closed shape the store does not have, or clear it', () => {
    const d = src('map/draw.ts')
    expect(d).toMatch(/adopt\(\): 'adopted' \| 'cleared' \| 'crossed' \| 'none'/)
    expect(d).toMatch(/shape\(\): LngLat\[\] \| null/)
  })
  it('the app adopts an orphan shape (road card) or clears it and says "Draw the plot again"', () => {
    const a = src('App.tsx')
    expect(a).toMatch(/drawRef\.current\?\.adopt\(\)/)
    expect(a).toContain("'Draw the plot again'")
    // "No plot yet" only when no shape is on the map, and never before the first drawing has started.
    expect(a).toMatch(/!drawRef\.current\?\.shape\(\)/)
    expect(a).toMatch(/autoPending/)
  })
  it('the plan map cannot be dragged, zoomed or rotated while the opening plays', () => {
    expect(src('App.tsx')).toMatch(/camera\.setInteractive\(!intro\)/)
    const m = src('map/MapView.tsx')
    for (const h of ['dragPan', 'scrollZoom', 'dragRotate', 'doubleClickZoom', 'touchZoomRotate', 'keyboard', 'boxZoom']) expect(m).toContain(`'${h}'`)
  })
})

describe('the opening at fast speed (Amogh, 4 Dec)', () => {
  it('every stop stays on screen at least 1 s, even sped up', () => {
    const tl = introTimeline()
    tl.stops.forEach((s, i) => {
      const onScreen = s.fly + (i === INTRO_STOPS.length - 1 ? tl.fadeDelay : s.hold)
      expect(onScreen / INTRO_SPEEDUP).toBeGreaterThanOrEqual(1000)
    })
  })
  it('a visible Skip intro button', () => {
    expect(src('map/IntroGlobe.tsx')).toMatch(/>Skip intro<\/button>/)
  })
})
