// Outside review (4 Dec, 22:05), first batch: 11, 19, 21, 22 and the meta description.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { stepWidth } from '../roadCardLogic'
const src = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8')
const root = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8')

describe('outside review, batch 1', () => {
  it('11: − or + on an empty width gives the starting 8.00 m, not a step from it', () => {
    expect(stepWidth(null, -1)).toBe(8)
    expect(stepWidth(null, 1)).toBe(8)
    expect(stepWidth(8, -1)).toBe(7.5)
  })
  it('19: the road side is yellow on both maps, and every sentence says yellow', () => {
    const m = src('map/MapView.tsx')
    expect(m).toMatch(/'front-edge', 'line-color', sat \? '#FFD23F' : '#E0A800'/)
    expect(m).toMatch(/id: 'front-edge'[^\n]*'line-color': '#E0A800'/)
    for (const f of ['ui/RoadCard.tsx', 'ui/Proto.tsx', 'ui/BuildPlayer.tsx', 'ui/panelLogic.ts', 'ui/buildNarration.ts']) expect(src(f)).not.toMatch(/in black/)
  })
  it('21: the caption heading uses the width only when it is a valid one', () => {
    expect(src('ui/RoadCard.tsx')).toMatch(/<RoadCaption width=\{wProblem \? null : draft\}/)
  })
  it('22: chips break between words, not inside them', () => {
    const c = src('ui/proto.css')
    expect(c).not.toMatch(/#details \.ck-chip \{[^}]*overflow-wrap: anywhere/)
  })
  it('a meta description', () => {
    expect(root('index.html')).toMatch(/<meta name="description" content="[^"]{40,}"/)
  })
})

describe('outside review 5: Try the rules follows the design shown', () => {
  it('ShapeSteps takes the shown design\'s size class, not Design A\'s', () => {
    expect(src('ui/Details.tsx')).toMatch(/<ShapeSteps input=\{input\} regime=\{\(design \?\? output\.designs\[0\]\)\.regime\} \/>/)
  })
})
