// Pillar 3, item 6: the How to use panel says it in 5 to 7 short plain sentences.
import { describe, expect, it } from 'vitest'
import { HOW_TO_USE } from '../HowToUse'

describe('How to use', () => {
  it('has 5 to 7 sentences, each short and plain', () => {
    expect(HOW_TO_USE.length).toBeGreaterThanOrEqual(5)
    expect(HOW_TO_USE.length).toBeLessThanOrEqual(7)
    for (const s of HOW_TO_USE) {
      expect(s.length).toBeLessThan(160)
      expect(s).toMatch(/\.$/)
      expect(s).not.toMatch(/\p{Extended_Pictographic}/u)
    }
  })
})

describe('How to use names the real button', () => {
  it('says "Draw your own plot", the label on the button', () => {
    const all = HOW_TO_USE.join(' ')
    expect(all).toContain('"Draw your own plot"')
    expect(all).not.toMatch(/"Draw plot"/)
  })
})

describe('design steps 2-5: How to use names the drawing keys, the road card and the build', () => {
  it('says how to close, remove a point and cancel, and how the road is confirmed', () => {
    const all = HOW_TO_USE.join(' ')
    expect(all).toMatch(/Enter or double-click/)
    expect(all).toMatch(/Backspace/)
    expect(all).toMatch(/Esc cancels/)
    expect(all).toContain('"Use this road"')
    expect(all).toMatch(/\bi\b.*on any check|"i" on any check/)
  })
})
