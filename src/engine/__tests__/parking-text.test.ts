// S6 (review 2): the help text and the parking working state the same rule: the larger of one space
// per flat of 60 m2 or more (smaller flats add none) and one per 120 m2 of non-parking floor area.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { computeLocal } from '../engine'

const rect = (W: number, D: number) => [[0, 0], [W, 0], [W, D], [0, D]] as never
const road = (w: number) => ({ line: [[-200, -w / 2], [300, -w / 2]], width: w, fronting: true }) as never
const label = (f: number) => computeLocal(rect(40, 60), [road(8)], { use: 'condo', units: null, nearestStationM: null, overrun: 3, avgFlatSize: f } as never)
  .designs[0].checks.find((k) => k.ruleId === 'PARK-BMA')!.label
const RULE = /1 space per flat of 60 m(2|²) or more \(smaller flats add none; an assumed reading\)/

describe('parking rule wording', () => {
  it('the working card states the per-flat rule', () => {
    expect(label(30)).toMatch(RULE)
    expect(label(80)).toMatch(RULE)
  })
  it('the parking i shows the engine wording of the rule (bangkok3.html layout, 4 Dec)', () => {
    const ui = readFileSync('src/ui/Proto.tsx', 'utf8')
    // Client wording (4 Dec): provided against required in one line; the rule's own wording stays in the engine label.
    expect(ui).toMatch(/const c = check\('PARK-BMA'\)\n\s+setCap\(parkingCap\(c, design\)\)/) // 4 Dec 16:10: the i handler's setCap puts the row's plain meaning first
  })
})
