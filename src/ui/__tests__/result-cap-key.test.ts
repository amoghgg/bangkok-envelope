// CI 73c95b5 (4 Dec): the floor caption snapped back to the result when the same result was recomputed (the map
// reading road names a moment later). The result caption resets only when what it shows changes.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
describe('the result caption is keyed to what it shows', () => {
  it('not to the request id', () => {
    const a = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8')
    expect(a).toMatch(/\}, \[resultKey, resultShown, roadOpen, buildOpen, drawing, noDesign\]\)/)
    expect(a).not.toMatch(/\}, \[output\?\.requestId, resultShown/)
  })
})
