import { describe, expect, it } from 'vitest'
import { zoneFor } from '../store'

// Small square (~40 m) around a [lng, lat] point.
const sq = (lng: number, lat: number): [number, number][] => {
  const d = 0.0002
  return [[lng - d, lat - d], [lng + d, lat - d], [lng + d, lat + d], [lng - d, lat + d]]
}

describe('zoneFor', () => {
  it('Soi 39 is ย.10', () => {
    expect(zoneFor(sq(100.5735, 13.74)).zone?.id).toBe('ย.10')
  })
  it('Sukhothai Palace (Dusit) is outside the demo area', () => {
    const r = zoneFor(sq(100.5135, 13.7745))
    expect(r.zone).toBeNull()
    // Amogh's wording (4 Dec).
    expect(r.note).toBe('This plot is outside the area this tool covers. It works for one zone: ย.10, along Sukhumvit between Asok and Thong Lo.')
  })
  it('Asok is พ.5, not assessed', () => {
    const r = zoneFor(sq(100.5604, 13.737))
    expect(r.zone).toBeNull()
    expect(r.note).toMatch(/พ\.5/)
  })
})
