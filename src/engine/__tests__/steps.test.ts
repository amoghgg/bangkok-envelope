// Moment 1 (3 Dec): the rules cut the space. Each step is a real compute() result:
// the shape rules switched off by `active`, the mesh drawn for the final design's class.
import { describe, expect, it } from 'vitest'
import { computeLocal } from '../engine'
import { SHAPE_STEPS, activeForStep } from '../steps'

const rect = (W: number, D: number): [number, number][] => [[0, 0], [W, 0], [W, D], [0, D]]
const road = (w: number) => ({ line: [[-200, -w / 2], [300, -w / 2]] as [[number, number], [number, number]], width: w, fronting: true })
const base = { use: 'condo' as const, units: null, nearestStationM: null, overrun: 3 }
const maxZ = (m: { positions: Float32Array } | null) => { let z = 0; for (let i = 2; i < m!.positions.length; i += 3) z = Math.max(z, m!.positions[i]); return z }
const step = (W: number, D: number, w: number, k: number, regime: 'small' | 'large') =>
  computeLocal(rect(W, D), [road(w)], { ...base, active: activeForStep(k), meshOnly: true, meshRegime: regime } as never)

describe('shape steps on a 40 x 60 m plot, 8 m road (small class)', () => {
  it('four steps in order: road setback, boundary clearance, height line, class cap', () => {
    expect(SHAPE_STEPS.map((s) => s.key)).toEqual(['road', 'boundary', 'height', 'class'])
  })
  it('0: no rules: the whole plot, drawn to the height the height line reaches at the back', () => {
    const o = step(40, 60, 8, 0, 'small')
    expect(o.shape!.footprintArea).toBeCloseTo(2400, 3)
    expect(o.shape!.refHeight).toBeCloseTo(2 * (8 + 60), 6) // 136 m at the rear boundary
    expect(maxZ(o.mesh)).toBeCloseTo(136, 3)
    // flat: every vertex above the ground is at 136 m (no height line slope)
    const tops = Array.from(o.mesh!.positions).filter((_, i) => i % 3 === 2 && o.mesh!.positions[i] > 0)
    expect(Math.min(...tops)).toBeCloseTo(136, 3)
    expect(o.designs).toHaveLength(0) // mesh only: no design search
  })
  it('1: road setback 6 - 8/2 = 2 m: 40 x 58', () => {
    const o = step(40, 60, 8, 1, 'small')
    expect(o.shape!.frontSetback).toBeCloseTo(2, 6)
    expect(o.shape!.footprintArea).toBeCloseTo(40 * 58, 3)
  })
  it('2: + 3 m from the other boundaries: 34 x 55', () => {
    const o = step(40, 60, 8, 2, 'small')
    expect(o.shape!.otherClearance).toBeCloseTo(3, 6)
    expect(o.shape!.footprintArea).toBeCloseTo(34 * 55, 3)
  })
  it('3: + the height line: 2 x (8 + 2) = 20 m at the front face', () => {
    const o = step(40, 60, 8, 3, 'small')
    expect(o.shape!.heightAtFrontFace).toBeCloseTo(20, 6)
    expect(maxZ(o.mesh)).toBeCloseTo(2 * (8 + 57), 3) // rear of the footprint, 57 m from the boundary
  })
  it('4: + the class cap: under 23 m', () => {
    const o = step(40, 60, 8, 4, 'small')
    expect(o.shape!.classCap).toBe(23)
    expect(maxZ(o.mesh)).toBeCloseTo(23, 3)
    // the last step is the space the full result draws
    const full = computeLocal(rect(40, 60), [road(8)], base as never)
    expect(Array.from(o.mesh!.positions)).toEqual(Array.from(full.mesh!.positions))
  })
})

describe('a 12 m road (large class)', () => {
  it('the class cap step changes nothing: no cap on a 12 m road', () => {
    const a = step(40, 60, 12, 3, 'large'), b = step(40, 60, 12, 4, 'large')
    expect(b.shape!.classCap).toBeNull()
    expect(Array.from(b.mesh!.positions)).toEqual(Array.from(a.mesh!.positions))
    expect(b.shape!.otherClearance).toBe(6)
  })
})
