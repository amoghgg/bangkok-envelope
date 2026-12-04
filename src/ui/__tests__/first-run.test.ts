// Pillar 3, item 3: the first-run strip is shown until dismissed, then never again.
import { describe, expect, it } from 'vitest'
import { firstRunShown, dismissFirstRun, FIRST_RUN_STEPS } from '../firstRun'

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) } } }

describe('first-run strip', () => {
  it('is shown on a first visit and never after it is dismissed', () => {
    const s = mem()
    expect(firstRunShown(s)).toBe(true)
    dismissFirstRun(s)
    expect(firstRunShown(s)).toBe(false)
  })
  it('a browser that blocks storage still shows it, and dismissing does not throw', () => {
    const bad = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(firstRunShown(bad)).toBe(true)
    expect(() => dismissFirstRun(bad)).not.toThrow()
  })
  it('has the three steps, in order', () => {
    expect(FIRST_RUN_STEPS).toEqual([
      'Pick an example or draw your plot',
      'Click the side on the road and enter its width',
      'Read the limit and the two designs',
    ])
  })
})
