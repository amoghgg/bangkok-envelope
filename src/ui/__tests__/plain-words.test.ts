// Amogh (4 Dec, 16:10): the page makes sense to someone who has never heard of setbacks or FAR.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
describe('2. the product is "Buildable Bangkok" on every screen and in the page title', () => {
  it('no "Bangkok Envelope" left in the interface; title and README renamed', () => {
    for (const f of ['../../App.tsx', '../Proto.tsx', '../../map/IntroGlobe.tsx']) expect(read(f)).not.toMatch(/Bangkok Envelope/i)
    expect(read('../../../index.html')).toMatch(/<title>Buildable Bangkok<\/title>/)
    expect(read('../../../README.md')).toMatch(/^# Buildable Bangkok/)
    expect(read('../Proto.tsx')).toMatch(/Buildable Bangkok/)
  })
})

describe('3. the drawing guide shows every time drawing starts', () => {
  it('New plot always opens the card; Got it starts drawing; How to draw stays', () => {
    const a = read('../../App.tsx')
    expect(a).toMatch(/const startNewPlot = \(\) => \{\n(?:.*\n)?\s*setTutorial\(true\);/) // 4 Dec 20:40: the old plot fades out first, on the line before
    expect(a).not.toMatch(/if \(tutorialSeen\(\)\) beginDrawing\(\)/)
    expect(a).toMatch(/>How to draw<\/button>/)
  })
})

describe('5. plain row names; every i panel opens with what the row means', () => {
  it('Building class, in plain values', async () => {
    const { PANEL_ROWS, ROW_MEANING } = await import('../panelLogic')
    expect(PANEL_ROWS[3]).toBe('Building class')
    expect(ROW_MEANING).toHaveLength(PANEL_ROWS.length)
    ROW_MEANING.forEach((m, i) => expect(m.startsWith(`${PANEL_ROWS[i]}:`), m).toBe(true))
    expect(read('../panelLogic.ts')).toMatch(/'may be a high-rise'/)
  })
  it('the i handler puts the meaning first in every caption it shows', () => {
    const p = read('../Proto.tsx')
    expect(p).toMatch(/const setCap = \(c: Cap\) => useUi\.getState\(\)\.setCap\(\{ \.\.\.c, x: `\$\{ROW_MEANING\[k\]\}/)
  })
})

describe('1. a key on the 3D view, and what limits this plot under the verdict', () => {
  it('the key, in the ruled words', async () => {
    const { mapKeyLines } = await import('../panelLogic')
    expect(mapKeyLines('A').slice(0, 2)).toEqual(['Green: the space the rules allow on this plot.', 'Building: the largest design found inside it.'])
    expect(mapKeyLines('B')[1]).toMatch(/^Building: Design B/)
  })
  it('the limit line; in the L2 case it is hidden, and a far-lower building gets the plain reason', async () => {
    const { limitLine } = await import('../panelLogic')
    expect(limitLine({ sentence: 'This plot is limited by its 8 m road: x.', together: false, heightA: 21, spaceTop: 23 })).toEqual({ kind: 'limit', text: 'This plot is limited by its 8 m road: x.' })
    expect(limitLine({ sentence: 'This plot is limited by several rules together: y.', together: true, heightA: 12, spaceTop: 60 })).toEqual({ kind: 'lower', text: 'The building is lower than the allowed space because another rule stops it first. See All checks.' })
    expect(limitLine({ sentence: 'z', together: true, heightA: 21, spaceTop: 23 })).toBeNull()
    expect(limitLine({ sentence: null, together: false, heightA: 21, spaceTop: 23 })).toBeNull()
  })
  it('the panel and the page show them', () => {
    expect(read('../Proto.tsx')).toMatch(/data-limit/)
    expect(read('../Proto.tsx')).toMatch(/export function MapKey/)
    expect(read('../../App.tsx')).toMatch(/<MapKey \/>/)
  })
})

describe('4. the opening globe: large, in the lower half, top half visible, clear of the headline', () => {
  it('from 1280 to 1920 px', async () => {
    const { globeFrame } = await import('../../map/IntroGlobe')
    for (const [w, h] of [[1280, 720], [1366, 768], [1920, 1080]]) {
      const g = globeFrame(w, h)
      expect(h - g.radius).toBeGreaterThanOrEqual(360) // the headline block ends at about 324 px
      expect(g.radius).toBeGreaterThanOrEqual(0.25 * h)
      expect(g.padding.top).toBeGreaterThan(0.95 * h) // the centre on the bottom edge
    }
  })
})

describe('a. (16:23) the limit sentence is in the caption card, under the headline numbers', () => {
  it('Design A caption: x is the limit line when there is one; the old help sentence moves to the key', () => {
    const p = read('../Proto.tsx')
    expect(p).toMatch(/x: d\.id === 'A'\n\s+\? limitNow\(\) \?\?/)
    expect(read('../panelLogic.ts')).toMatch(/Press i on any row for how its number is made; click the building for its floors\./)
  })
})

describe('the caption never grows over the map (4 Dec, 18:50)', () => {
  it('its third line (the limit sentence) is clamped to 4 lines; the full sentence is in the panel', () => {
    expect(read('../proto.css')).toMatch(/#capX\.clamp \{[^}]*-webkit-line-clamp: 4/)
    expect(read('../Proto.tsx')).toMatch(/clamp: true/)
  })
})

describe('b. (18:45) views from above show flat outlines, not the 3D green volume', () => {
  it('setback, clearance and open ground set flatSpace; the layer then draws only ground outlines', () => {
    const p = read('../Proto.tsx'), e = read('../../map/envelopeLayer.ts'), m = read('../../map/MapView.tsx')
    expect(p).toMatch(/if \(k === 0 \|\| k === 1 \|\| k === 5\) st\.setFlatSpace\(true\)/)
    expect(p).toMatch(/if \(st\.flatSpace\) st\.setFlatSpace\(false\)/)
    expect(m).toMatch(/flat: s\.flatSpace/)
    expect(m).toMatch(/s\.flatSpace !== p\.flatSpace/)
    expect(e).toMatch(/if \(s\.flat\)/)
  })
})

describe('c, d (18:45): plain row and check names', () => {
  it('c. the row is "Building height"; its meaning first', async () => {
    const { PANEL_ROWS, ROW_MEANING } = await import('../panelLogic')
    expect(PANEL_ROWS[2]).toBe('Building height')
    expect(ROW_MEANING[2].startsWith('Building height:')).toBe(true)
  })
  it("d. the second 'Road wide enough for the class' check is named for the plot's frontage", async () => {
    const { checkName } = await import('../Checks')
    expect(checkName({ ruleId: 'R-33-road', label: 'Frontage on that road at least 12 m' } as never)).toBe("Plot's frontage on the road")
    expect(checkName({ ruleId: 'R-33-road', label: 'Road right-of-way at least 10 m' } as never)).toBe('Road wide enough for the class')
  })
})

describe('e. (18:45) "No road found" only when the map check has run and found none', () => {
  it('not while the road check is pending; a looking line instead', () => {
    const r = read('../RoadCard.tsx')
    expect(r).toMatch(/roadCheckPending: x\.roadCheckPending/)
    expect(r).toMatch(/s\.frontEdge === null && !s\.roadCheckPending && !\(s\.mapRoadEdges\?\.length\) && <div className="rw-line" data-no-road>/)
    expect(r).toMatch(/data-road-pending/)
  })
})

describe('ship (19:04): the open-issues list adds the N1 rounding item', () => {
  it('three items; the banner counts 3', async () => {
    const { OPEN_ISSUES, bannerText } = await import('../panelLogic')
    expect(OPEN_ISSUES.map((i) => i.id)).toEqual(['L2', 'W2']) // 19:55: N1 confirmed fixed by the reviewer on dba906d
    expect(OPEN_ISSUES[0].text.startsWith("The page hides the 'what limits it' sentence when no rule clearly limits the design.")).toBe(true)
    expect(bannerText('issues', 'x')).toBe('Independent review: 2 known issues open')
  })
})
