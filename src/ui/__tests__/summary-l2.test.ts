// Reviewer (4 Dec, 19:55): the copied summary applies the page's condition. On an L2 plot (no rule clearly limits
// Design A) it leaves the engine's limit sentence out (or uses the plain line); on a clear plot it keeps it.
import { describe, it, expect, vi } from 'vitest'
vi.mock('../../engine/display', async (orig) => ({ ...(await orig<object>()), siteSentence: () => 'ENGINE LIMIT SENTENCE naming the office rule.' }))
import { summarySite } from '../CopySummary'

const out = (together: boolean, heightA: number, spaceTop: number) => ({
  designs: [{ height: heightA }], mesh: { positions: new Float32Array([0, 0, 0, 0, 0, spaceTop]), indices: new Uint32Array() }, limit: { together }, error: null,
}) as never

describe('the copied summary and the L2 case', () => {
  it('L2, building near the top of the space: the sentence is left out', () => {
    expect(summarySite(out(true, 21, 23), 8)).toBeNull()
  })
  it('L2, building well below the space: the plain line, not the sentence', () => {
    const s = summarySite(out(true, 12, 60), 8)
    expect(s).not.toMatch(/ENGINE LIMIT SENTENCE/)
    expect(s).toBe('The building is lower than the allowed space because another rule stops it first. See All checks.')
  })
  it('a clear plot: the sentence is copied', () => {
    expect(summarySite(out(false, 63, 144), 12)).toBe('ENGINE LIMIT SENTENCE naming the office rule.')
  })
})
