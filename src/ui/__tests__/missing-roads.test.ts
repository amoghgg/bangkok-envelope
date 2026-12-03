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
    const app = readFileSync('src/App.tsx', 'utf8')
    expect(app.split('MISSING_ROADS_NOTE').length - 1).toBeGreaterThanOrEqual(3) // import + two uses
    const method = app.slice(app.indexOf('id="method"'))
    expect(method).toContain('{MISSING_ROADS_NOTE}')
  })
})
