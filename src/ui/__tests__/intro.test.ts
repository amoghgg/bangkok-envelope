// Design step 1 (4 Dec): the globe opening. What plays, the three stops, skipping and the imagery credit.
import { describe, expect, it } from 'vitest'
import { introMode, INTRO_STOPS, IMAGERY, introTimeline, zoneOutline, INTRO_SPEEDUP, sped } from '../intro'
import { readFileSync } from 'node:fs'

describe('when the opening plays', () => {
  it('first load with no link: the globe plays', () => {
    expect(introMode({ hash: '', reducedMotion: false })).toBe('play')
  })
  it('a link with a plot opens straight on the plot, no globe', () => {
    expect(introMode({ hash: '#v1=abc', reducedMotion: false })).toBe('skip')
  })
  it('reduced motion: no flight, open on the street', () => {
    expect(introMode({ hash: '', reducedMotion: true })).toBe('skip')
  })
  it('an empty or unrelated hash still plays', () => {
    expect(introMode({ hash: '#', reducedMotion: false })).toBe('play')
    expect(introMode({ hash: '#method', reducedMotion: false })).toBe('play')
  })
})

describe('the descent', () => {
  it('three stops, in order: the city with the district outlined, the district naming the zone, the street with a marker', () => {
    expect(INTRO_STOPS.map((s) => s.id)).toEqual(['city', 'district', 'street'])
    expect(INTRO_STOPS[0].zoom).toBeLessThan(INTRO_STOPS[1].zoom)
    expect(INTRO_STOPS[1].zoom).toBeLessThan(INTRO_STOPS[2].zoom)
    expect(INTRO_STOPS[0].outline).toBe(true)
    expect(INTRO_STOPS[1].caption).toMatch(/ย\.10/)
    expect(INTRO_STOPS[2].marker).toBeTruthy()
    expect(INTRO_STOPS.map((s) => s.title)).toEqual(['Stop 1 of 3 · The city', 'Stop 2 of 3 · The district', 'Stop 3 of 3 · The street'])
  })
  it('each stop holds about 2 s, and the plan map cross-fades 2 s after landing', () => {
    const t = introTimeline()
    for (const s of t.stops) expect(s.hold).toBeGreaterThanOrEqual(1500), expect(s.hold).toBeLessThanOrEqual(2500)
    expect(t.fadeDelay).toBe(2000)
    // bangkok3.html's flights: 6 s to the city, 3.6 s to the district, 4.2 s to the street.
    expect(t.stops.map((s) => s.fly)).toEqual([6000, 3600, 4200])
    expect(t.total).toBeLessThan(25000)
  })
})

describe('the zone outline is the bundled CP2556 slice, labelled as such', () => {
  it('returns the ย.10 polygons and a label that says where they come from', () => {
    const z = zoneOutline()
    expect(z.features.length).toBeGreaterThan(0)
    for (const f of z.features) expect(f.properties!.zone).toBe('ย.10')
    expect(z.label).toMatch(/not an official/i)
  })
})

describe('imagery licence and credit', () => {
  it('uses Esri World Imagery (Amogh accepted its terms, 4 Dec), with its credit', () => {
    expect(IMAGERY.tiles[0]).toMatch(/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\//)
    expect(IMAGERY.attribution).toMatch(/Esri/)
    expect(IMAGERY.maxzoom).toBeGreaterThanOrEqual(18)
  })
})

describe('a click during the opening speeds it up (Amogh, 4 Dec), it does not skip it', () => {
  it('the rest of the opening runs three times faster from the click', () => {
    expect(INTRO_SPEEDUP).toBe(3)
    expect(sped(9000, 3000, 3)).toBe(2000) // 6 s left becomes 2 s
    expect(sped(9000, 9500, 3)).toBe(0)
  })
  it('a click no longer ends the opening; Esc still does', () => {
    const g = readFileSync(new URL('../../map/IntroGlobe.tsx', import.meta.url), 'utf8')
    expect(g).toMatch(/addEventListener\('pointerdown', faster, true\)/)
    expect(g).toMatch(/e\.key === 'Escape'\) finish\(250\)/)
  })
})
