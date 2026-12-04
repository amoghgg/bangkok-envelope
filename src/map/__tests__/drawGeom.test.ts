// Design step 2 (4 Dec): the drawing's rules.
import { describe, expect, it } from 'vitest'
import { closesAt, CLOSE_PX, GRAB_PX, CLICK_PX, sideLength, ringArea, addCrosses, closeCrosses, drawingHint, drawingCaption, type LngLat } from '../drawGeom'

describe('distances are screen pixels', () => {
  it('closing within 10 px, grabbing 10 px on a mouse and 22 px on touch, a click under 4 px', () => {
    expect([CLOSE_PX, GRAB_PX.mouse, GRAB_PX.touch, CLICK_PX]).toEqual([10, 10, 22, 4])
  })
  it('a click 8 px from the first point closes; 30 px does not; fewer than three points never closes', () => {
    const first = { x: 100, y: 100 }
    expect(closesAt(3, first, { x: 105, y: 106 })).toBe(true)
    expect(closesAt(3, first, { x: 100, y: 130 })).toBe(false)
    expect(closesAt(3, first, { x: 110.1, y: 100 })).toBe(false)
    expect(closesAt(2, first, { x: 100, y: 100 })).toBe(false)
  })
})

describe('lengths and areas on the ground', () => {
  const lat = 13.7355, k = 111_320 * Math.cos((lat * Math.PI) / 180)
  const m = (x: number, y: number): LngLat => [100.57 + x / k, lat + y / 111_320]
  it('a 40 m side reads 40 m; a 40 x 60 m rectangle is 2,400 m2', () => {
    expect(sideLength(m(0, 0), m(40, 0))).toBeCloseTo(40, 3)
    expect(ringArea([m(0, 0), m(40, 0), m(40, 60), m(0, 60)])).toBeCloseTo(2400, 0)
  })
  it('the caption names the side being drawn and, from three points on, the area', () => {
    expect(drawingCaption([m(0, 0)], m(40, 0))).toBe('Side 40.0 m')
    expect(drawingCaption([m(0, 0), m(40, 0)], m(40, 60))).toBe('Side 60.0 m · plot 1,200 m²')
    expect(drawingCaption([], m(1, 1))).toBeNull()
  })
})

describe('crossing sides are refused', () => {
  const sq: LngLat[] = [[0, 0], [10, 0], [10, 10]]
  it('a point whose new side crosses an earlier side is refused', () => {
    expect(addCrosses(sq, [5, -5])).toBe(true)
    expect(addCrosses(sq, [0, 10])).toBe(false)
  })
  it('closing is refused when the closing side would cross', () => {
    expect(closeCrosses([[0, 0], [10, 0], [0, 10], [10, 10]])).toBe(true)
    expect(closeCrosses([[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(false)
  })
})

describe('the hint line names only keys that can act', () => {
  it('no close keys before three points; Backspace only once there is a point', () => {
    expect(drawingHint(0)).not.toMatch(/Backspace|Enter/)
    expect(drawingHint(2)).toMatch(/Backspace/)
    expect(drawingHint(2)).not.toMatch(/Enter/)
    expect(drawingHint(3)).toMatch(/Enter.*double-click/)
  })
})
