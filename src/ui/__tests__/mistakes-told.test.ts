// Amogh (4 Dec, 19:15), item 1: mistakes are told to the user, next to the thing they are about.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { validatePlotRing } from '../../state/geom'
import { toLngLat } from '../../state/localFrame'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
const SAY = 'The sides of this plot cross each other. Draw it again so no two sides cross.'
const ll = (r: [number, number][]) => toLngLat(r, [100.57, 13.73]) as [number, number][]

describe('1a. a plot whose sides cross stays in drawing, with the reason', () => {
  it('the validator says it in those words', () => {
    const v = validatePlotRing(ll([[0, 0], [20, 20], [20, 0], [0, 20]]))
    expect(v.ok).toBe(false)
    expect(!v.ok && v.message).toBe(SAY)
  })
  it('closing checks the whole outline and keeps the drawing open', () => {
    const d = read('../../map/draw.ts')
    expect(d).toContain(`export const SELF_X = '${SAY}'`)
    expect(d).toMatch(/v\.code === 'plot-self-intersecting'\) \{ message = SELF_X; render\(\); return false \}/)
  })
  it('a drag that crosses puts the last good outline back and says why', () => {
    expect(read('../../map/draw.ts')).toMatch(/!v\.ok && kind === 'edit' && lastGood/)
  })
  it('a crossing shape found on the map restarts drawing with the reason (never "No plot yet")', () => {
    expect(read('../../App.tsx')).toMatch(/if \(r === 'crossed'\) \{ setRedraw\(true\); beginDrawing\(SELF_X\); return \}/)
    expect(read('../Proto.tsx')).toMatch(/d\.message === SELF_X \? \{ t: 'Draw the plot again'/)
  })
})

describe('1b. road width: 2 to 100 m, said under the field', () => {
  it('in range only', async () => {
    const { widthProblem, roadCardCanConfirm, WIDTH_MIN, WIDTH_MAX } = await import('../roadCardLogic')
    expect([WIDTH_MIN, WIDTH_MAX]).toEqual([2, 100])
    for (const t of ['100000', '200', '0.4', '0', '-3', 'abc', '1.99', '100.01']) expect(widthProblem(t)).toBe('Enter a width between 2 and 100 m.')
    for (const t of ['2', '10', '12.5', '100', '']) expect(widthProblem(t)).toBeNull()
    expect(roadCardCanConfirm(0, 200)).toBe(false)
    expect(roadCardCanConfirm(0, 0.4)).toBe(false)
    expect(roadCardCanConfirm(0, 12)).toBe(true)
  })
  it('the stepper stays in range', async () => {
    const { stepWidth } = await import('../roadCardLogic')
    expect(stepWidth(2, -1)).toBe(2)
    expect(stepWidth(100, 1)).toBe(100)
  })
  it('the card shows the sentence under the field', () => {
    expect(read('../RoadCard.tsx')).toMatch(/data-width-problem/)
  })
})

describe('1c. average flat size: 20 to 500 m², said under the field', () => {
  it('in range or empty', async () => {
    const { flatProblem, FLAT_MIN, FLAT_MAX } = await import('../roadCardLogic')
    expect([FLAT_MIN, FLAT_MAX]).toEqual([20, 500])
    for (const t of ['5', '100000', '0', '-10', 'x', '19.9', '501']) expect(flatProblem(t)).toBe('Enter an average flat size between 20 and 500 m², or leave it empty.')
    for (const t of ['', '20', '45', '500']) expect(flatProblem(t)).toBeNull()
  })
  it('an out-of-range size is not applied and the card says so', () => {
    const r = read('../RoadCard.tsx')
    expect(r).toMatch(/data-flat-problem/)
    expect(r).toMatch(/if \(flatProblem\(t\) === null\) useStore\.getState\(\)\.setAvgFlatSize/)
  })
})

describe('1d. with a rule switched off the result card shows only the sentence', () => {
  it('no design figures, no verdict while any rule is off', async () => {
    const { RULE_OFF } = await import('../panelLogic')
    expect(RULE_OFF).toBe('A rule is switched off. Switch all rules on to see the designs.')
    const p = read('../Proto.tsx')
    expect(p).toMatch(/const ruleOff = useStore\(\(s\) => s\.designsHidden !== null && s\.designsHidden !== 'replay'\)/)
    expect(p).toMatch(/if \(ruleOff\) return <div id="panel"[^\n]*data-rule-off[^\n]*\{RULE_OFF\}/)
  })
})

describe('the road card keeps every hook above its early return (19:34: a hook below it broke the card)', () => {
  it('no useState after "if (!open) return null"', () => {
    const r = read('../RoadCard.tsx')
    const card = r.slice(r.indexOf('export function RoadCard'))
    const ret = card.indexOf('if (!open) return null')
    expect(card.slice(ret, card.indexOf('\n}\n')).match(/use(State|Effect|Memo|Ref)\(/)).toBeNull()
  })
})

describe('19:34 c. "No road found" only after the map has been looked at again', () => {
  it('an empty first check retries on the next idle (up to 3 times), pending meanwhile', () => {
    const m = read('../../map/MapView.tsx')
    expect(m).toMatch(/if \(!r\.edges\.length && tries < 3\) \{ tries\+\+; st\.setRoadCheckPending\(true\);/)
    expect(read('../../state/roadsNear.ts')).toMatch(/export function edgesNearLines\(ring: P\[\], lines: P\[\]\[\], tol = 12\)/)
  })
})

describe('19:45 item 5: satellite after drawing, readable outline, road side and labels', () => {
  it('closing the plot switches to the photograph; labels, outline and road side recoloured on it', () => {
    const m = read('../../map/MapView.tsx')
    expect(m).toMatch(/onFinished: \(\) => \{ camera\.top\(\); useStore\.getState\(\)\.setSatellite\(true\) \}/)
    expect(m).not.toMatch(/'v-label', 'text-opacity', 1 - a/)
    expect(m).toMatch(/'front-edge', 'line-color', sat \? '#FFD23F'/)
  })
})

describe('20:00: "Choose this design" replaces the Next steps box', () => {
  it('a primary button on the card opens the sheet', () => {
    const p = read('../Proto.tsx')
    expect(p).toMatch(/data-choose onClick=\{\(\) => setSheet\(true\)\}><span>Choose this design<\/span>/)
    expect(p).not.toMatch(/<b>Next steps<\/b>/)
  })
})
