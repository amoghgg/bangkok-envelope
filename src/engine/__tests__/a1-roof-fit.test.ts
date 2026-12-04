// Speed (a1), ruling 4 Dec: the roof-deck check decides pass or fail with one fit test of a
// (minSide - 1e-6) square instead of finding the largest square to about 1 mm. The two must agree:
// "largestSquare(plate) < minSide - 1e-6" exactly when "a (minSide - 1e-6) square does not fit", with the
// same tolerance, on at least 2,000 plate shapes: rectangles, rotated rectangles, L-shapes, rotated
// L-shapes, convex quadrilaterals, and shapes built to sit just either side of the line (9.99, 10.00, 10.01).
import { describe, expect, it } from 'vitest'
import { frameFor, largestSquare, squareFits } from '../geometry'
import type { Pt, Ring } from '../types'

const MIN = 10
const frame = frameFor({ line: [[-500, 0], [500, 0]], width: 10, fronting: true } as never, [0, 50])
let seed = 20261204
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
const rot = (r: Ring, deg: number, c: Pt = [0, 50]): Ring => {
  const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a)
  return r.map(([x, y]) => [c[0] + (x - c[0]) * cs - (y - c[1]) * sn, c[1] + (x - c[0]) * sn + (y - c[1]) * cs]) as Ring
}
const rect = (w: number, h: number, x = -w / 2, y = 30): Ring => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
// An L: a w x h block with a (w - armW) x (h - armH) bite out of its top right; the arm widths decide the square.
const ell = (w: number, h: number, armW: number, armH: number, x = -w / 2, y = 30): Ring =>
  [[x, y], [x + w, y], [x + w, y + armH], [x + armW, y + armH], [x + armW, y + h], [x, y + h]]

const agree = (plate: Ring) => {
  const exactFails = largestSquare(frame, plate, 60, MIN) < MIN - 1e-6
  const fitFails = !squareFits(frame, plate, MIN - 1e-6)
  return { exactFails, fitFails }
}

describe('(a1) the one fit test agrees with the exact largest square on the roof-deck line', () => {
  const shapes: { name: string; ring: Ring }[] = []
  for (let i = 0; i < 600; i++) shapes.push({ name: `rect ${i}`, ring: rect(4 + rnd() * 30, 4 + rnd() * 30) })
  for (let i = 0; i < 500; i++) shapes.push({ name: `rotated rect ${i}`, ring: rot(rect(4 + rnd() * 30, 4 + rnd() * 30), rnd() * 90) })
  for (let i = 0; i < 500; i++) {
    const w = 8 + rnd() * 30, h = 8 + rnd() * 30
    shapes.push({ name: `L ${i}`, ring: ell(w, h, 3 + rnd() * (w - 4), 3 + rnd() * (h - 4)) })
  }
  for (let i = 0; i < 300; i++) {
    const w = 8 + rnd() * 30, h = 8 + rnd() * 30
    shapes.push({ name: `rotated L ${i}`, ring: rot(ell(w, h, 3 + rnd() * (w - 4), 3 + rnd() * (h - 4)), rnd() * 90) })
  }
  for (let i = 0; i < 200; i++) {
    const q: Ring = [[-10 - rnd() * 10, 30 + rnd() * 3], [10 + rnd() * 10, 30 + rnd() * 3], [8 + rnd() * 12, 45 + rnd() * 10], [-8 - rnd() * 12, 45 + rnd() * 10]]
    shapes.push({ name: `quad ${i}`, ring: q })
  }
  // On the line: the narrowest side exactly 9.99, 10.00 or 10.01 m, as rectangles and as L arms, unrotated
  // and rotated by a whole number of right angles (still frame-aligned).
  for (const s of [9.99, 10, 10.01]) {
    for (const other of [10, 10.01, 12, 20, 35]) {
      shapes.push({ name: `rect ${s} x ${other}`, ring: rect(s, other) }, { name: `rect ${other} x ${s}`, ring: rect(other, s) })
      shapes.push({ name: `L arm ${s} (${other})`, ring: ell(s + other, s + other, s, s) })
      shapes.push({ name: `L arm ${s} rotated 90 (${other})`, ring: rot(ell(s + other, s + other, s, s), 90) })
      shapes.push({ name: `rect ${s} x ${other} rotated 180`, ring: rot(rect(s, other), 180) })
    }
  }
  it(`covers at least 2,000 shapes (${shapes.length}), with both outcomes`, () => {
    expect(shapes.length).toBeGreaterThanOrEqual(2000)
    const r = shapes.map((x) => agree(x.ring).exactFails)
    expect(r.filter(Boolean).length).toBeGreaterThan(200)
    expect(r.filter((x) => !x).length).toBeGreaterThan(200)
  }, 600000)
  it('agrees on every shape', () => {
    const bad = shapes.filter((x) => { const a = agree(x.ring); return a.exactFails !== a.fitFails }).map((x) => x.name)
    expect(bad).toEqual([])
  }, 600000)
  it('the shapes on the line come out as the law reads: 9.99 m fails, 10.00 m and 10.01 m pass', () => {
    for (const other of [10.01, 12, 20]) {
      expect(agree(rect(9.99, other)).fitFails, `9.99 x ${other}`).toBe(true)
      expect(agree(rect(10, other)).fitFails, `10.00 x ${other}`).toBe(false)
      expect(agree(rect(10.01, other)).fitFails, `10.01 x ${other}`).toBe(false)
    }
  })
})
