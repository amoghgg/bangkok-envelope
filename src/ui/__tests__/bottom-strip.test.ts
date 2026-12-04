// Amogh (4 Dec, 15:05): the banner and the neighbour-heights note never overlap from 1280 px up (one flex strip);
// the zoom buttons stay clear of the result panel; the banner shows the count of open issues, counted from the list.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../proto.css', import.meta.url), 'utf8')
const app = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8')
describe('bottom strip, zoom buttons, banner', () => {
  it('banner and legend share one flex strip, so they sit side by side', () => {
    expect(app).toMatch(/<div id="strip">[\s\S]*<NeighbourLegend \/>[\s\S]*<\/div>/)
    expect(css).toMatch(/#strip \{[^}]*display: flex/)
    expect(css).toMatch(/#strip > \* \{[^}]*position: static/)
  })
  it('the result panel ends above the zoom buttons', () => {
    expect(css).toMatch(/#panel \{[^}]*max-height: calc\(100% - 176px\)/)
  })
  it("banner hidden (Amogh, 4 Dec 21:20); the open issues stay listed in Method and limits", () => {
    expect(app).toMatch(/const BANNER: BannerState = 'hidden'/)
  })
})
