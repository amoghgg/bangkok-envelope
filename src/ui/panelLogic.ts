// bangkok3.html (4 Dec, Amogh's prototype): the right panel. Seven rows, each an engine figure in the
// prototype's format (metres to two decimals, areas in whole m²). Display only.
import type { EngineOutput } from '../state/engineClient'

type Design = EngineOutput['designs'][number]
type Check = Design['checks'][number]

export const PANEL_ROWS = ['Road setback', 'Boundary clearance', 'Height at the front', 'Class line', 'Floor area', 'Open ground', 'Parking'] as const

export const f2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2)
export const whole = (v: number) => Math.floor(v + 1e-9).toLocaleString('en-US')
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export function panelValues(d: Design): string[] {
  const find = (id: string): Check | undefined => d.checks.find((k) => k.ruleId === id)
  const setback = num(find('R-55-cl41')?.limit)
  const clear = ['R-SMALL-SIDE', 'BMA-55', 'R-33-cl4'].map((id) => num(find(id)?.limit)).filter((x): x is number => x !== null)
  const front = num(find('R-55-cl44')?.measured) ?? d.height
  const high = find('R-CLASS-HIGH')
  const open = num(find('R-55-cl33')?.measured) ?? num(find('BMA-52-1')?.measured)
  const park = num(find('PARK-BMA')?.measured)
  return [
    setback === null ? '–' : `${f2(setback)} m`,
    clear.length ? `${f2(Math.max(...clear))} m` : '–',
    `${f2(front)} m`,
    high ? `under ${f2(num(high.limit) ?? 23)} m` : 'high-rise allowed',
    `${whole(d.gfa)} m²`,
    open === null ? '–' : `${whole(open)} m²`,
    park === null ? '–' : `${park} spaces`,
  ]
}

/** The option button's words, from what the design is (its goal). */
export function optionLabel(d: Design): string {
  const g = d.goal ?? ''
  if (/^Most floor area/i.test(g)) return 'Most floor area'
  if (/planted/i.test(g)) return 'More planted ground'
  if (/other size class/i.test(g)) return 'The other size class'
  return 'Another design'
}

export type Caption = { t: string; s: string; x?: string }

/** A plot with no design is a result, said plainly in the caption card (not an alarm). */
export function noDesignCap(reason: string): Caption {
  return { t: 'Result · No building fits', s: 'nothing can be placed on this plot as drawn', x: reason }
}

/** The parking i: provided against required, and whether a person must confirm the reading. */
export function parkingCap(k: Check | undefined): Caption {
  const have = num(k?.measured), need = num(k?.limit)
  return {
    t: 'How many cars come with it?',
    s: have === null ? 'not worked out' : `${have} spaces`,
    x: `${have === null ? 'Parking could not be worked out for this design.' : `${have} spaces inside the building.${need === null ? '' : ` The rules ask for at least ${need}.`}`}${k?.status === 'manual' ? ' This reading of the parking rule is assumed. A person should confirm it.' : ''}`,
  }
}

/** A single design is never shown silently (Amogh, 4 Dec): the engine's own sentence, or a plain line. */
export function loneNote(out: { designs: { goal: string }[] }): string | null {
  if (out.designs.length !== 1) return null
  return /Only one design is shown: [^.]*(\([^)]*\))?\./.exec(out.designs[0].goal)?.[0] ?? 'Only one design is shown: the search found no second design to offer.'
}

/** The independent reviewer's open findings, in the reviewer's own sentences (verdict-5 on 8da61a8,
 *  docs/review/verdict-5.md). N1 and N2 are fixed; U1 and U2 are closed as "feature removed" while undo stays off. */
export const OPEN_ISSUES: { id: string; text: string }[] = [
  { id: 'L2', text: 'When no single rule clearly limits the design, the "what limits it" sentence still names two rules as having the largest effect, and on a condominium plot one of them can be the office rule, which does not apply.' },
  { id: 'W2', text: 'The floor-area total is rounded down while the check rows round to the nearest, so the same figure can read 19,202 m² in one place and 19,203 m² in another on the same page.' },
]

export type BannerState = 'review' | 'hidden' | 'issues'
/** The review banner (Amogh, 4 Dec): (a) the current text, (b) hidden, (c) the count of open issues. */
export function bannerText(s: BannerState, commit: string): string | null {
  if (s === 'hidden') return null
  if (s === 'issues') return `Independent review: ${OPEN_ISSUES.length} known issues open`
  return `Engine under review: results unverified · build ${commit}`
}
