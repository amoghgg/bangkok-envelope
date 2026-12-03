// Ruling 2b (3 Dec): every golden design fails only the rules its case says it fails
// (expected "check.<RuleId>": "fail"). A design whose case expects no fail must fail nothing.
import { describe, expect, it } from 'vitest'
import raw from './cases.json'
import { parseCases } from '../../rules/casesSchema'
import { analyse, measureBlock, runChecks } from '../engine'
import type { Ring, Road, Use } from '../types'

const file = parseCases(raw)

describe('golden designs fail exactly what their case says', () => {
  for (const g of file.golden.filter((x) => x.design)) {
    it(g.id, () => {
      const c = g.input as { plot: Ring; roads: Road[]; use: Use; units: number | null; nearestStationM: number | null }
      const a = analyse(c.plot, c.roads, { use: c.use, units: c.units, nearestStationM: c.nearestStationM, floorHeight: file.defaults.floorHeight as number, overrun: file.defaults.overrun as number })
      const fails = [...new Set(runChecks(a, measureBlock(a, g.design as never)).filter((k) => k.status === 'fail').map((k) => k.ruleId))].sort()
      const expected = Object.entries(g.expected).filter(([k, v]) => k.startsWith('check.') && v === 'fail').map(([k]) => k.slice(6)).sort()
      expect(fails).toEqual(expected)
    })
  }
})
