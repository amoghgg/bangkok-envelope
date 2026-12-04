// Amogh (15:41, item 4): a copied link restores the road side and width also when no mapped road is next to the
// plot (seed 900041). Cause: the stuck-plot guard ran with a stale "no plot" in the same render as the link and
// adopted the shape as a new plot, which cleared the side and width. It now reads the store before adopting.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
describe('link restores the road without a mapped road', () => {
  it('the guard checks the live store, not the render\'s copy', () => {
    const a = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8')
    expect(a).toMatch(/const check = \(\) => \{\n\s+if \(useStore\.getState\(\)\.plotRing\) return/)
  })
})
