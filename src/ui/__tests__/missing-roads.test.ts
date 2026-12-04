// Supplement (3 Dec): the tool says that a road missing from the map cannot be ruled out, both with the
// result and in "Method and limits".
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { MISSING_ROADS_NOTE } from '../RoadWarnings'

describe('roads missing from the map', () => {
  it('the note says a missing road cannot be ruled out and what to do', () => {
    expect(MISSING_ROADS_NOTE).toMatch(/cannot be ruled out/)
    expect(MISSING_ROADS_NOTE).toMatch(/mark it as a road/)
  })
  it('the app shows it with the result and in Method and limits', () => {
    // Wording ruling (4 Dec): next to the roads input and in Method and limits; not under the design cards.
    // bangkok3.html layout (4 Dec): no roads input any more; the height i says it with the height line.
    const ui = readFileSync('src/ui/Proto.tsx', 'utf8')
    expect(ui).toMatch(/How tall may the front be\?[^\n]*The height line uses the lowest over all the roads\. \$\{MISSING_ROADS_NOTE\}/)
    expect(readFileSync('src/ui/Method.tsx', 'utf8')).toContain('`Roads: ${MISSING_ROADS_NOTE}`')
  })
})
