// Amogh (4 Dec, 14:46): from the 3D result to the flat drawing view was abrupt (the 3D vanished while the camera
// was still tilted). Now the view flattens first, with the 3D still shown, and the drawing starts once it is flat.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
describe('3D to 2D before drawing is one smooth move', () => {
  it('flatten first, then start drawing', () => {
    const a = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8')
    expect(a).toMatch(/const flat = camera\.isTop\(\)/)
    // Outside review 14 (4 Dec 22:15): the start (draw, then put the faded layers back) is one helper, run after FLATTEN_MS.
    expect(a).toMatch(/const start = \(\) => \{ drawRef\.current\?\.startDrawing\(why\); camera\.unvanish\(\) \}/)
    expect(a).toMatch(/window\.setTimeout\(start, FLATTEN_MS\)/)
    expect(readFileSync(new URL('../../map/MapView.tsx', import.meta.url), 'utf8')).toMatch(/drawView\(ms = 600\)/)
  })
})
