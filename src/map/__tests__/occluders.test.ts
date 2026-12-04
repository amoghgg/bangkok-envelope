import { describe, expect, it } from 'vitest'
import { eyeFromCamera, occluders, type Blocker } from '../occluders'

type Pt = [number, number]
const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

// Plot: 20 x 20 m square north of the origin. Camera 200 m south of the plot, 200 m up.
const plot = box(-10, 0, 10, 20)
const eye: Pt = [0, -200]
const eyeHeight = 200
const run = (buildings: Blocker[]) => occluders({ eye, eyeHeight, plot, buildings })

describe('occluders (which neighbours hide the plot from the camera)', () => {
  // A building at y -30..-20 sits at 85-90% of the way to the plot's near edge:
  // the sightline to the plot's ground there is 20-30 m up.
  it('flags a tall building standing between the camera and the plot', () => {
    expect(run([{ id: 1, ring: box(-5, -30, 5, -20), height: 40 }])).toEqual([1])
  })

  it('does not flag a building on the line of sight that is below it', () => {
    expect(run([{ id: 1, ring: box(-5, -30, 5, -20), height: 15 }])).toEqual([])
  })

  it('does not flag a tall building off to the side of the view', () => {
    expect(run([{ id: 1, ring: box(60, -30, 80, -20), height: 80 }])).toEqual([])
  })

  it('does not flag a building behind the plot or behind the camera', () => {
    expect(run([
      { id: 1, ring: box(-5, 40, 5, 60), height: 120 },
      { id: 2, ring: box(-5, -260, 5, -240), height: 300 },
    ])).toEqual([])
  })

  // Sightlines to the far side of the plot (y = 20) cross it at most ~45.5 m up.
  it('does not flag a part floating above the line of sight (base above the ray)', () => {
    expect(run([{ id: 1, ring: box(-5, -30, 5, -20), base: 50, height: 80 }])).toEqual([])
  })

  it('flags a building that hides only a corner of the plot', () => {
    // Between the camera and the plot's south-east corner (10, 0) only.
    expect(run([{ id: 7, ring: box(8, -12, 12, -8), height: 25 }])).toEqual([7])
  })

  it('returns each id once, in input order', () => {
    const ids = run([
      { id: 3, ring: box(-5, -30, 5, -20), height: 40 },
      { id: 9, ring: box(-8, -12, 8, -6), height: 30 },
      { id: 4, ring: box(60, -30, 80, -20), height: 80 },
    ])
    expect(ids).toEqual([3, 9])
  })

  it('flags nothing when the camera is straight above the plot', () => {
    expect(occluders({ eye: [0, 10], eyeHeight: 300, plot, buildings: [{ id: 1, ring: box(-5, -30, 5, -20), height: 100 }] })).toEqual([])
  })
})

describe('eyeFromCamera (camera ground position and height from the map camera)', () => {
  const lat = 13.74
  const mpp = (40075016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** 17)
  // fov 36.87 deg: the distance to the centre is 1.5 x the viewport height.
  const d = (0.5 / Math.tan((36.87 * Math.PI) / 360)) * 768 * mpp

  it('looking straight down, the eye is over the centre at the camera distance', () => {
    const e = eyeFromCamera({ center: [100.57, lat], zoom: 17, pitch: 0, bearing: 0, fovDeg: 36.87, heightPx: 768 })
    expect(e.lngLat[0]).toBeCloseTo(100.57, 9)
    expect(e.lngLat[1]).toBeCloseTo(lat, 9)
    expect(e.altitude).toBeCloseTo(d, 3)
  })

  it('pitched 60 deg facing north, the eye is south of the centre and lower', () => {
    const e = eyeFromCamera({ center: [100.57, lat], zoom: 17, pitch: 60, bearing: 0, fovDeg: 36.87, heightPx: 768 })
    expect(e.altitude).toBeCloseTo(d * 0.5, 3)
    expect(Math.abs((lat - e.lngLat[1]) * 110_600 - d * Math.sin(Math.PI / 3))).toBeLessThan(1)
    expect(e.lngLat[0]).toBeCloseTo(100.57, 9)
  })

  it('facing east, the eye is west of the centre', () => {
    const e = eyeFromCamera({ center: [100.57, lat], zoom: 17, pitch: 45, bearing: 90, fovDeg: 36.87, heightPx: 768 })
    expect(e.lngLat[0]).toBeLessThan(100.57)
    expect(e.lngLat[1]).toBeCloseTo(lat, 9)
  })
})
