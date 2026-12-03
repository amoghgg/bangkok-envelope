// Adversarial review, second pass: what the panel SHOWS (docs/review/findings-2.md).
// Each describe named S<n> fails on night-work 75a758d.
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { computeLocal } from '../../../engine/engine'
import { siteSentence } from '../../../engine/display'
import { DesignPicker } from '../../Checks'
import { errorSentence } from '../../Result'
import type { EngineOutput } from '../../../state/engineClient'
import { rect, road, condo } from '../../../engine/__tests__/adversarial/helpers'
import type { Road } from '../../../engine/types'

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('S1 a design whose height check needs review is headlined "Passes every modelled rule"', () => {
  // Corner plot: a 12 m road in front and a 6 m road along the west side (decision 1: the
  // height line is computed conservatively and R-55-cl44 is "needs review"). Same on the
  // Soi 39 preset as it opens (the near-road warning) and on any marked second road.
  const side: Road = { line: [[-3, -50], [-3, 100]], width: 6, fronting: false }
  const out = computeLocal(rect(40, 60), [road(12), side], condo)
  const A = out.designs[0]
  it('precondition: the height check is needs review', () => {
    expect(A.checks.find((k) => k.ruleId === 'R-55-cl44')!.status).toBe('manual')
  })
  it('the card does not say the design passes the rule it has not settled', () => {
    const card = text(renderToStaticMarkup(<DesignPicker designs={[A]} shown="A" onShow={() => {}} />))
    expect(card).not.toMatch(/Passes every modelled rule/)
  })
})

describe('S7 a design assumption (400 m2 minimum plate) is reported as "Nothing can be built"', () => {
  // 12 x 40 m lot on an 8 m soi: every candidate is set aside by minFloorPlate (design
  // assumption, not law); no candidate fails a rule.
  const out = computeLocal(rect(12, 40), [road(8)], condo)
  it('precondition: no-legal-design, with candidates dropped only by the plate assumption', () => {
    expect(out.error).toBe('no-legal-design')
    expect((out as unknown as EngineOutput).assumptionDrops.minFloorPlate).toBeGreaterThan(0)
  })
  it('the site sentence does not say nothing can be built', () => {
    expect(siteSentence(out, 8)).not.toMatch(/Nothing can be built/)
  })
  it('the error sentence names the design assumption', () => {
    expect(errorSentence(out as unknown as EngineOutput)).toMatch(/assum/i)
  })
})
