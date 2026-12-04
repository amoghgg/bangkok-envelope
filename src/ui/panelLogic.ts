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
    setback === null ? '–' : f2(setback),
    clear.length ? f2(Math.max(...clear)) : '–',
    f2(front),
    high ? `under ${f2(num(high.limit) ?? 23)}` : 'high-rise allowed',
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
    x: `${have === null ? 'Parking could not be worked out for this design.' : `${have} spaces inside the building${need === null ? '' : `; the rules ask for at least ${need}`}.`}${k?.status === 'manual' ? ' The reading of the parking rule is assumed, so a person should confirm it.' : ''}`,
  }
}
