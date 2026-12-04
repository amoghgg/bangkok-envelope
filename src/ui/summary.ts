// Pillar 3, item 5: the plain-text summary of the current result, for the clipboard. Display only: it
// writes the engine's figures through the same sentence builders the panel uses, never new numbers.
import type { EngineOutput, Use } from '../state/engineClient'
import { designSentence } from '../engine/display'
import { ledger } from '../rules/schema'
import { verdictText } from './text'
import { MISSING_ROADS_NOTE } from './RoadWarnings'

type Design = EngineOutput['designs'][number]

export interface SummaryInput {
  /** Plot area in m2 (from the plot ring). */
  plotArea: number
  /** The road width as entered, or null when not given yet. */
  roadWidth: number | null
  use: Use
  /** siteSentence (or the error sentence when nothing is offered). */
  site: string | null
  designs: Design[]
  /** Design assumptions and what checks assume, in words. */
  assumptions: string[]
  /** The user's answers the result relies on (confirmationsInForce). */
  answers: string[]
  link: string
  underReview: boolean
}

/** Plain text: "m2" written as m², ordinary spaces (pastes cleanly into mail and chat). */
const plain = (s: string) => s.replace(/(\d)\s?m2\b/g, '$1 m²').replace(/\bm2\b/g, 'm²')
const thousands = (x: number) => Math.floor(x + 1e-9).toLocaleString('en-GB')
const ruleName = (c: { ruleId: string; label: string }) => ledger.rules.find((r) => r.id === c.ruleId)?.name ?? c.label

export function summaryText(s: SummaryInput): string {
  const out: string[] = ['Bangkok envelope, zone ย.10 (Sukhumvit)']
  if (s.underReview) out.push('Engine under review: results unverified.')
  out.push(`Plot: ${thousands(s.plotArea)} m². Road: ${s.roadWidth === null ? 'road width not given' : `${s.roadWidth} m (as entered)`}. Use: ${s.use === 'office' ? 'Office' : 'Condominium'}.`)
  out.push('')
  if (s.site) out.push(plain(s.site))
  if (!s.designs.length) out.push('No design is offered on this plot.')
  for (const d of s.designs) {
    out.push('')
    out.push(plain(designSentence(d)))
    const c = { pass: 0, manual: 0, fail: 0, off: 0 }
    for (const k of d.checks) c[k.status]++
    const v = verdictText(d.checks, ruleName)
    out.push(`  Checks: ${c.pass} pass, ${c.manual} need review, ${c.fail} fail${c.off ? `, ${c.off} off` : ''}. ${v.head}`)
    if (v.items.length) out.push(`  Needs review: ${v.items.map(plain).join('; ')}.`)
  }
  if (s.assumptions.length) {
    out.push('', 'Assumptions:')
    for (const a of s.assumptions) out.push(`- ${plain(a)}`)
  }
  out.push('', `Roads: ${MISSING_ROADS_NOTE}`)
  if (s.answers.length) {
    out.push('', 'Your answers this result relies on:')
    for (const a of s.answers) out.push(`- ${plain(a)}`)
  }
  out.push('', `Link: ${s.link}`)
  return out.join('\n')
}
