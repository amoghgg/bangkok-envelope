// Design step 1 (4 Dec): the globe opening. What plays, the three stops, skipping and the imagery credit.
import { describe, expect, it } from 'vitest'
import { introMode, INTRO_STOPS, IMAGERY, introTimeline, zoneOutline } from '../intro'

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
  })
  it('each stop holds about 2 s, and the plan map cross-fades 2 s after landing', () => {
    const t = introTimeline()
    for (const s of t.stops) expect(s.hold).toBeGreaterThanOrEqual(1500), expect(s.hold).toBeLessThanOrEqual(2500)
    expect(t.fadeDelay).toBe(2000)
    expect(t.total).toBeLessThan(20000)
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
  it('uses the EOX Sentinel-2 cloudless 2016 layer (CC BY 4.0), never a later non-commercial year', () => {
    expect(IMAGERY.tiles[0]).toMatch(/tiles\.maps\.eox\.at\/wmts\/1\.0\.0\/s2cloudless_3857\//)
    expect(IMAGERY.tiles[0]).not.toMatch(/s2cloudless-20\d\d/)
    expect(IMAGERY.licence).toBe('CC BY 4.0')
  })
  it('credits EOX and Copernicus as the licence asks', () => {
    expect(IMAGERY.attribution).toContain('EOX IT Services GmbH')
    expect(IMAGERY.attribution).toContain('Contains modified Copernicus Sentinel data 2016 & 2017')
  })
})
