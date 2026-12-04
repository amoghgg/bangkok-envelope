// Amogh's SHOULD items 7-10 (4 Dec).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { INTRO_STOPS } from '../intro'
import { parkingCap } from '../panelLogic'
import { stepZoom } from '../../map/frame'
const src = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')

describe('7. Step 1 of 6 shows only the plot and the road side', () => {
  it('the result arriving after "Use this road" does not undo the build\'s hiding (the panel leaves it to the build)', () => {
    expect(src('ui/Proto.tsx')).toMatch(/if \(!useUi\.getState\(\)\.building\) \{\s*if \(st\.stepMesh\) st\.setStepMesh\(null\)/)
  })
  it('the map reading road names later is not an edit: the build card stays open', () => {
    expect(src('ui/BuildPlayer.tsx')).toMatch(/NOT_EDITS = new Set\(\['mapRoadEdges', 'mapRoadNames', 'frontWidthFor'\]\)/)
  })
})

describe('8. the street stop names the real street and sits on it', () => {
  it('Soi Sukhumvit 35, the marker on the road line from the map data', () => {
    const s = INTRO_STOPS[2]
    expect(s.headline).toBe('Soi Sukhumvit 35')
    expect(JSON.stringify(INTRO_STOPS)).not.toContain('a soi off Sukhumvit Road')
    expect(s.marker?.label).toBe('Soi Sukhumvit 35')
    // OpenFreeMap's Soi Sukhumvit 35 at this latitude: lng 100.56982 (between 100.56986 @ 13.73534 and 100.56975 @ 13.73627).
    expect(s.marker!.at[0]).toBeCloseTo(100.56982, 5)
  })
})

describe('9. during the steps the plot fills about a third of the free map area', () => {
  it('stepZoom: the plot, seen from above, covers a third of the free area', () => {
    const lat = 13.7357, area = 2400, W = 1366 - 392, H = 768 - 230
    const z = stepZoom(area, W, H, lat)
    const mpp = (78271.51696 * Math.cos((lat * Math.PI) / 180)) / 2 ** z
    expect(area / mpp ** 2 / (W * H)).toBeCloseTo(1 / 3, 2)
  })
})

describe('10. the parking explanation in short sentences, nothing about cars drawn', () => {
  it('short sentences', () => {
    const c = parkingCap({ measured: 46, limit: 45, status: 'manual' } as never)
    expect(c.x).toBe('46 spaces inside the building. The rules ask for at least 45. This reading of the parking rule is assumed. A person should confirm it.')
    expect(c.x).not.toMatch(/\bcars?\b/i)
  })
})
