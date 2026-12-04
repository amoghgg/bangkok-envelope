// Amogh (4 Dec, live 2f0567f): the building type on the road card did not switch on a click (Office appeared later
// by itself; Condominium could not be chosen again). Cause: the card read the type once with getState() instead of
// subscribing to it. Also: How to draw reopens the tutorial; the card says when no road was found.
import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { useStore } from '../../state/store'
const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

describe('building type: one click, either way, any number of times', () => {
  beforeEach(() => useStore.getState().setUse('condo'))
  it('the state follows every click, with no road side or width set', () => {
    const st = useStore.getState()
    expect(st.frontEdge === null || st.frontEdge !== undefined).toBe(true)
    for (const u of ['office', 'condo', 'office', 'condo', 'office'] as const) { useStore.getState().setUse(u); expect(useStore.getState().use).toBe(u) }
  })
  it('the road card subscribes to the type and the flat size (no one-off getState read)', () => {
    const r = src('RoadCard.tsx')
    expect(r).not.toMatch(/const use = useStore\.getState\(\)\.use/)
    expect(r).toMatch(/const use = useStore\(\(x\) => x\.use\)/)
    expect(r).toMatch(/const flat = useStore\(\(x\) => x\.avgFlatSize\)/)
  })
})

describe('How to draw reopens the tutorial at any time; first visit unchanged', () => {
  it('a How to draw button on the drawing caption', () => {
    const a = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8')
    expect(a).toMatch(/>How to draw<\/button>/)
    expect(a).toMatch(/if \(tutorialSeen\(\)\) beginDrawing\(\)/)
  })
})

describe('no road found', () => {
  it('the road card says so in a sentence', () => {
    expect(src('RoadCard.tsx')).toContain('No road found next to this plot. Click the side that faces the road and set its width.')
  })
})
