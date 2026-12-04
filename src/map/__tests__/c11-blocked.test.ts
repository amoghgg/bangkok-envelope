// Group C11 (3 Dec): the blocked example. One message (the reason, with the real minimum width), never
// "needs to be at least 6 m wide" on a plot that is 6 m wide; the road and setback labels never overlap.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { computeLocal } from '../../engine/engine'
import { siteSentence } from '../../engine/display'
import { sceneLabels } from '../sceneLabels'

// 6 m wide along the road, 30 m deep, 8 m road on the short side (the "Blocked: 6 m lot" example).
const ring: [number, number][] = [[0, 0], [6, 0], [6, 30], [0, 30]]
const o = computeLocal(ring as never, [{ line: [[-200, -4], [300, -4]], width: 8, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)

describe('C11: the blocked example', () => {
  it('states the real minimum width: side distances 2 x 3 m plus a 36 m2 footprint over the 25 m left in depth', () => {
    expect(o.error).toBe('no-footprint')
    const note = o.footprintNote!
    expect(note).not.toMatch(/at least 6 m wide/)
    // 6 + 36 / (30 - 2 - 3) = 7.44, rounded up to 7.5 m
    expect(note).toMatch(/at least 7\.5 m wide/)
  })
  it('one message: the headline is the reason, and the reason is not repeated as a warning', () => {
    expect(siteSentence(o as never, 8)).toBe(o.footprintNote)
    const app = readFileSync('src/App.tsx', 'utf8')
    // Client wording (4 Dec): with no design the reason is said once, in the caption card; the amber box is for
    // system problems only.
    expect(app).toMatch(/setCap\(noDesignCap\(pretty\(err \?\? site/)
    expect(app).toMatch(/const alert = noWebgl \|\| message \|\| null/)
  })
  it('the road and setback labels are drawn apart on screen whatever the edge direction', () => {
    const L = sceneLabels({ output: o as never, ring, frontEdges: [0], width: 8, design: undefined })
    const road = L.find((l) => /road \(/.test(l.text))!, sb = L.find((l) => /setback/.test(l.text))!
    expect(road.offset![1]).toBeLessThanOrEqual(-12)
    expect(sb.offset![1]).toBeGreaterThanOrEqual(12)
    const layer = readFileSync('src/map/envelopeLayer.ts', 'utf8')
    expect(layer).toMatch(/getPixelOffset: \(d\) => d\.offset \?\? \[0, 0\]/)
  })
})
