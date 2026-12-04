// bangkok3.html (4 Dec, Amogh's prototype): the right panel. Seven rows, each an engine figure in the
// prototype's format (metres to two decimals, areas in whole m²). Display only.
import { paramsOf } from '../engine/formulas'
import type { EngineOutput } from '../state/engineClient'

type Design = EngineOutput['designs'][number]
type Check = Design['checks'][number]

export const PANEL_ROWS = ['Road setback', 'Boundary clearance', 'Building height', 'Building class', 'Floor area', 'Open ground', 'Parking'] as const

export const f2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2)
export const whole = (v: number) => Math.floor(v + 1e-9).toLocaleString('en-US')
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** What each row means, in plain words: the first sentence of its i panel (Amogh, 4 Dec 16:10). */
export const ROW_MEANING: string[] = [
  'Road setback: how far the building must stand back from the edge of the road.',
  'Boundary clearance: the gap the building must keep from the neighbouring plots.',
  'Building height: how tall the building may be; on the side facing the road the limit grows the further back it stands.',
  'Building class: a building of 23 m or more is a high-rise under Thai law and needs a road of at least 10 m.',
  'Floor area: all the floors of the building added together.',
  'Open ground: the part of the plot with no building on it.',
  'Parking: the car spaces the building must provide inside it.',
]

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
    high ? `must stay under ${f2(num(high.limit) ?? 23)} m` : 'may be a high-rise',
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
/** Wording pass (19:45): the parking i shows its sum when the design's figures give it exactly. */
export function parkingSum(d: { gfa: number; parking: { area: number; required: number; large?: boolean } } | undefined): string | null {
  if (!d) return null
  const per = paramsOf('PARK-BMA').largeBuildingAreaPerSpace as number
  const rest = d.gfa - d.parking.area
  if (!(per > 0) || !(rest > 0)) return null
  const k = Math.ceil(rest / per)
  return k === d.parking.required ? `${whole(rest)} m² of other floor area ÷ ${per} m² per space = ${k} spaces required` : null
}

export function parkingCap(k: Check | undefined, d?: Parameters<typeof parkingSum>[0]): Caption {
  const sum = parkingSum(d)
  const have = num(k?.measured), need = num(k?.limit)
  return {
    t: 'How many cars come with it?',
    s: have === null ? 'not worked out' : `${have} spaces`,
    x: `${sum ? `${sum}. ` : ''}${have === null ? 'Parking could not be worked out for this design.' : `${have} spaces inside the building.${need === null ? '' : ` The rules ask for at least ${need}.`}`}${k?.status === 'manual' ? ' This reading of the parking rule is assumed. A person should confirm it.' : ''}`,
  }
}

/** A single design is never shown silently (Amogh, 4 Dec): the engine's own sentence, or a plain line. */
export function loneNote(out: { designs: { goal: string }[] }): string | null {
  if (out.designs.length !== 1) return null
  return /Only one design is shown: [^.]*(\([^)]*\))?\./.exec(out.designs[0].goal)?.[0] ?? 'Only one design is shown: the search found no second design to offer.'
}

/** The independent reviewer's open findings, in the reviewer's own sentences (final pass on 58548f2,
 *  docs/review/final-5.md). N1 is fixed here (the walkthrough sum from the exact area); N2 is closed; U1 and U2 are
 *  closed as "feature removed" while undo stays off. */
export const OPEN_ISSUES: { id: string; text: string }[] = [
  { id: 'L2', text: "The page hides the 'what limits it' sentence when no rule clearly limits the design. The copied summary now leaves it out in the same case, so the engine's sentence naming two rules (one can be the office rule on a condominium plot) is not shown anywhere a user can see; the engine still produces it. Listed for the reviewer to decide." },
  { id: 'W2', text: 'The floor-area total rounds down while the check rows round to the nearest, so one figure can read 19,202 m² and 19,203 m² on the same page. It makes no number wrong.' },
]

/** Item 1d (4 Dec, 19:15): the result card while any rule is switched off. */
export const RULE_OFF = 'A rule is switched off. Switch all rules on to see the designs.'

/** Wording pass (4 Dec, 19:45): the engine's "N rules hold this plot together:" reads "Four rules limit this plot:". */
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export function plainSite(s: string | null): string | null {
  if (!s) return s
  return s.replace(/^(\d+) rules hold this plot together:/, (_, k: string) => `${WORDS[Number(k)] ?? k} rules limit this plot:`)
}

/** "a 12.00 m road", "an 8.00 m road", "an 11 m road", "an 18 m road": the article by how the number is said. */
export function aOrAn(x: number): 'a' | 'an' {
  const i = Math.floor(Math.abs(x))
  const s = String(i)
  return s.startsWith('8') || i === 11 || i === 18 ? 'an' : 'a'
}

export type BannerState = 'review' | 'hidden' | 'issues'
/** The review banner (Amogh, 4 Dec): (a) the current text, (b) hidden, (c) the count of open issues. */
export function bannerText(s: BannerState, commit: string): string | null {
  if (s === 'hidden') return null
  if (s === 'issues') return `Independent review: ${OPEN_ISSUES.length} known issues open`
  return `Engine under review: results unverified · build ${commit}`
}

/** The key on the 3D view (Amogh, 4 Dec 16:10), for the design shown. */
export function mapKeyLines(shown: string): [string, string, string] {
  return ['Green: the space the rules allow on this plot.', shown === 'B' ? 'Building: Design B, another design that fits inside it.' : 'Building: the largest design found inside it.',
    'Press i on any row for how its number is made; click the building for its floors.']
}

/** Under the verdict: what limits this plot (the engine's sentence). When no rule clearly limits it (reviewer L2)
 *  the sentence is hidden; if the building is then far lower than the allowed space (under 85% of its top), a plain
 *  reason is shown instead. */
/** The limit line as the page shows it, for one result (Panel, result caption and the copied summary use the same
 *  condition; reviewer, 4 Dec 19:55): in the L2 case the engine's sentence is left out, or replaced by the plain line. */
export function pageLimit(o: Pick<EngineOutput, 'designs' | 'mesh' | 'limit'>, sentence: string | null): { kind: 'limit' | 'lower'; text: string } | null {
  const A = o.designs[0]
  if (!A) return null
  let top = 0
  const pos = o.mesh?.positions
  if (pos) for (let j = 2; j < pos.length; j += 3) top = Math.max(top, pos[j])
  return limitLine({ sentence, together: !!o.limit?.together, heightA: A.height, spaceTop: top })
}

export function limitLine(x: { sentence: string | null; together: boolean; heightA: number; spaceTop: number }): { kind: 'limit' | 'lower'; text: string } | null {
  if (!x.sentence) return null
  if (!x.together) return { kind: 'limit', text: x.sentence }
  if (x.spaceTop > 0 && x.heightA < 0.85 * x.spaceTop) return { kind: 'lower', text: 'The building is lower than the allowed space because another rule stops it first. See All checks.' }
  return null
}
