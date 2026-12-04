// Design brief (4 Dec): pale green #95D7A2 for the allowed space; a law-line colour that is not green, and not
// the red (fail) or amber (needs review) of the checks.
import { describe, expect, it } from 'vitest'
import { COLORS } from '../envelopeLayer'

const hue = ([r, g, b]: readonly number[]) => {
  const [R, G, B] = [r / 255, g / 255, b / 255], mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn
  if (!d) return 0
  const h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4
  return (h * 60 + 360) % 360
}

describe('theme colours on the map', () => {
  it('the allowed space is pale green #95D7A2', () => {
    expect([...COLORS.allowed]).toEqual([0x95, 0xd7, 0xa2])
  })
  it('the law line (height line) is not green, red or amber', () => {
    const h = hue(COLORS.heightline)
    expect(h >= 75 && h <= 165).toBe(false) // green
    expect(h < 20 || h > 340).toBe(false) // red
    expect(h >= 20 && h <= 60).toBe(false) // amber
  })
})
