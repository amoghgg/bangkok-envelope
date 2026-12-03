// Supplement (3 Dec): the fire road is described the same way on the check row and in "Method and limits",
// and the description follows the fireRoadGround parameter (what the engine actually does).
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'
import { computeLocal } from '../engine'
import { fireRoadTreatment } from '../formulas'
import { parameterDefaults } from '../../rules/schema'

const run = () => computeLocal([[0, 0], [30, 0], [30, 56.8], [0, 56.8]] as never,
  [{ line: [[-200, -6], [300, -6]], width: 12, fronting: true }] as never,
  { use: 'condo', units: null, nearestStationM: null, overrun: 3, floorHeight: 3 } as never)

describe('fire road wording', () => {
  it('the treatment follows fireRoadGround: a ring is set aside from planted ground; use needs review', () => {
    expect(parameterDefaults.fireRoadGround).toBe('ringRoundBuilding')
    const t = fireRoadTreatment()
    expect(t.setAside).toBe(true)
  })
  it('the large design\'s fire-road row carries the same treatment text', () => {
    const A = run().designs[0]
    expect(A.cls.highRise).toBe(true)
    const row = A.checks.find((c) => c.ruleId === 'R-33-cl3')!
    expect(row.status).toBe('manual')
    expect(row.label).toContain(fireRoadTreatment().text)
  })
  it('"Method and limits" uses the same function and no longer lists the fire road as not modelled', () => {
    // Wording ruling (4 Dec): Method and limits moved to src/ui/Method.tsx.
    const app = readFileSync('src/ui/Method.tsx', 'utf8')
    expect(app).toContain('fireRoadTreatment().text')
    const notModelled = /'Not modelled: ([^']*)'/.exec(app)![1]
    expect(notModelled).not.toMatch(/fire road/)
  })
})
