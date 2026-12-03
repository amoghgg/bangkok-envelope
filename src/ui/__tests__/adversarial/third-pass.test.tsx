// Adversarial review, third pass (docs/review/verdict-3.md): S1 re-attacked with every source of a
// "needs review" height check the engine now has, on new plots, and on both cards (A and B).
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLocal } from '../../../engine/engine'
import { DesignPicker } from '../../Checks'
import { rect, road, condo } from '../../../engine/__tests__/adversarial/helpers'
import type { Road } from '../../../engine/types'

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const rear = (W: number, D: number, w: number): Road => ({ line: [[-100, D + w / 2], [W + 100, D + w / 2]], width: w, fronting: false })

const cases: [string, ReturnType<typeof computeLocal>][] = [
  ['map shows a road near an unmarked edge (55 x 35, 10 m)', computeLocal(rect(55, 35), [road(10)], { ...condo, unmarkedRoadNear: true } as never)],
  ['road just inside the boundary (S9 ruling) (25 x 70, 15 m)', computeLocal(rect(25, 70), [road(15)], { ...condo, roadJustInside: true } as never)],
  ['map too far out to see small roads (30 x 30, 8 m)', computeLocal(rect(30, 30), [road(8)], { ...condo, roadCheckPending: true } as never)],
  ['marked rear road, office (60 x 45, 18 m + 8 m)', computeLocal(rect(60, 45), [road(18), rear(60, 45, 8)], { ...condo, use: 'office', nearestStationM: 300 } as never)],
]

describe('holds: S1 with new needs-review sources, both cards', () => {
  for (const [name, out] of cases) {
    it(name, () => {
      expect(out.error).toBeNull()
      for (const d of out.designs) {
        const manual = d.checks.filter((k) => k.status === 'manual')
        const card = text(renderToStaticMarkup(<DesignPicker designs={out.designs as never} shown={d.id as never} onShow={() => {}} />))
        if (manual.length) expect(card).not.toMatch(/Passes every/)
      }
      // At least one design carries the needs-review item, so the case is not vacuous.
      expect(out.designs.some((d) => d.checks.some((k) => k.status === 'manual'))).toBe(true)
      const card = text(renderToStaticMarkup(<DesignPicker designs={out.designs as never} shown="A" onShow={() => {}} />))
      expect(card).toMatch(/No rule fails; \d+ items? needs? a person to confirm/)
    })
  }
})
