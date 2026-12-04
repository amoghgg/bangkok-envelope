// Amogh (4 Dec, 18:45, MUST a): on tall designs the building and the green shape were cut off at the top during the
// steps and in the result. The camera now frames the plot AND the height (the taller of the green shape and the
// building), tilted, with a margin.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fitZoom } from '../frame'

const LAT = 13.7357
const mpp = (z: number) => (78271.51696 * Math.cos((LAT * Math.PI) / 180)) / 2 ** z
describe('fitZoom: the whole footprint and its height fit the free view, tilted', () => {
  for (const [label, height] of [['16 floors', 51], ['6 floors', 21]] as const) {
    it(`${label} on a 2,211 m² plot at 1366 × 768 (free area left of the panel, above the caption)`, () => {
      const w = 1366 - 392, h = 768 - 230, pitch = 55
      const z = fitZoom({ area: 2211, heightM: height, pitch, w, h, lat: LAT })
      const s = mpp(z), D = Math.sqrt(2211), p = (pitch * Math.PI) / 180
      // Up from the centre: the height plus half the footprint's depth; it fits in half the free height.
      expect((height * Math.sin(p) + (D * Math.cos(p)) / 2) / s).toBeLessThanOrEqual(h / 2)
      expect(D / s).toBeLessThanOrEqual(w)
    })
  }
  it('a taller design gets a wider view', () => {
    const a = fitZoom({ area: 2211, heightM: 51, pitch: 55, w: 974, h: 538, lat: LAT })
    const b = fitZoom({ area: 2211, heightM: 21, pitch: 55, w: 974, h: 538, lat: LAT })
    expect(a).toBeLessThan(b)
  })
  it('the tilted i views use it; the result and the steps frame the building (19:34)', () => {
    const m = readFileSync(new URL('../MapView.tsx', import.meta.url), 'utf8')
    expect((m.match(/fitZoom\(/g) ?? []).length).toBeGreaterThanOrEqual(1)
    expect((m.match(/buildingFrame\(/g) ?? []).length).toBeGreaterThanOrEqual(2)
  })
})

describe('19:34: the building, not the green shape, is framed, with a third of its height above it', () => {
  for (const [label, h] of [['16 floors', 51], ['6 floors', 21]] as const) {
    it(`${label}, 2,211 m², 1366 × 768, result view`, async () => {
      const { buildingFrame } = await import('../frame')
      const W = 1366, H = 768, top = 92, bottom = 200, right = 392 + 16, pitch = 60
      const f = buildingFrame({ area: 2211, heightM: h, pitch, W, H, top, bottom, left: 16, right, lat: LAT })
      const s = mpp(f.zoom), p = (pitch * Math.PI) / 180, D = Math.sqrt(2211)
      const centreY = (H - f.padTop - f.padBottom) / 2 + f.padTop
      const roofY = centreY - (h * Math.sin(p) + (D * Math.cos(p)) / 2) / s
      const marginY = ((h / 3) * Math.sin(p)) / s
      expect(roofY - marginY).toBeGreaterThanOrEqual(top - 1) // the roof and its margin are below the toolbar
      expect(centreY + (D * Math.cos(p)) / 2 / s).toBeLessThanOrEqual(H - bottom + 1) // the plot's near edge is above the caption
      // and the building is not small: it spans at least half the free height
      expect((h * Math.sin(p)) / s).toBeGreaterThan(h > 30 ? (H - top - bottom) * 0.45 : 40)
    })
  }
  it('steps 5 and 6 refit the camera', () => {
    expect(readFileSync(new URL('../../ui/BuildPlayer.tsx', import.meta.url), 'utf8')).toMatch(/if \(!open \|\| step === null \|\| step < 3\) return\n\s+const h = window\.setTimeout\(\(\) => camera\.stepFrame\(1000\), 60\)/)
  })
})
