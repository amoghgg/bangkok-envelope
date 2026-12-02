// Fire-road ground (fireRoadGround = ringRoundBuilding): 6 m ring, square corners.
import { describe, expect, it } from 'vitest'
import { fireRingArea, frameFor } from '../geometry'
import type { Ring } from '../types'

const plot: Ring = [[-20, -30], [20, -30], [20, 30], [-20, 30]]
const f = frameFor({ line: [[-100, -36], [100, -36]], width: 12, fronting: true }, [0, 0])

describe('fire ring', () => {
  it('plate exactly 6 m inside the plot (ring edge ON the boundary): 2 x 6 x (28 + 48) + 4 x 36 = 1,056', () => {
    const plate: Ring = [[-14, -24], [14, -24], [14, 24], [-14, 24]]
    expect(fireRingArea(plate, plot, f, 6)).toBeCloseTo(1056, 6)
  })
  it('plate 28 x 30: 2 x 6 x 58 + 144 = 840', () => {
    expect(fireRingArea([[-14, -6], [14, -6], [14, 24], [-14, 24]], plot, f, 6)).toBeCloseTo(840, 6)
  })
  it('ring clipped by the plot when the plate is nearer than 6 m: plate 36 x 48 -> ring inside 40 x 60 = 2,400 - 1,728 = 672', () => {
    expect(fireRingArea([[-18, -24], [18, -24], [18, 24], [-18, 24]], plot, f, 6)).toBeCloseTo(672, 6)
  })
})
