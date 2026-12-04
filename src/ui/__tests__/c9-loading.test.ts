// Group C9 (3 Dec): a loading state on first load, until the map and drawing are ready.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { headlineFor, FIRST_LOAD } from '../deadEnds'

describe('C9: first load', () => {
  it('before the map is ready the headline says it is loading, not what to draw', () => {
    expect(headlineFor({ ready: false, site: null, err: null, computing: false, step: 'Draw your plot' })).toBe(FIRST_LOAD)
    expect(FIRST_LOAD).toMatch(/Loading/)
  })
  // B.4 (ruling 4 Dec): while a new result is computing, the previous plot's sentence or error is stale,
  // so the headline says it is computing (was: the old sentence won).
  it('once ready: computing, else the result, else the error, else the next step', () => {
    expect(headlineFor({ ready: true, site: 'S', err: 'E', computing: true, step: 'X' })).toMatch(/Computing/)
    expect(headlineFor({ ready: true, site: null, err: 'E', computing: true, step: 'X' })).toMatch(/Computing/)
    expect(headlineFor({ ready: true, site: 'S', err: 'E', computing: false, step: 'X' })).toBe('S')
    expect(headlineFor({ ready: true, site: null, err: 'E', computing: false, step: 'X' })).toBe('E')
    expect(headlineFor({ ready: true, site: null, err: null, computing: true, step: 'X' })).toMatch(/Computing/)
    expect(headlineFor({ ready: true, site: null, err: null, computing: false, step: 'X' })).toBe('X')
  })
  it('the map shows a loading status until it is ready', () => {
    const app = readFileSync('src/App.tsx', 'utf8')
    // bangkok3.html layout (4 Dec): the note at the bottom says it is loading until the map is ready.
    expect(app).toMatch(/\{!drawReady && <div id="note" role="status">Loading the map…<\/div>\}/)
  })
})
