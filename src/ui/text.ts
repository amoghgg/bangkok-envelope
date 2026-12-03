// Pillar 2 (3 Dec): display formatting. Never changes a number, only how it is written.
import { ledger } from '../rules/schema'

const T = ' ' // thin space
const UNIT = /(\d)\s(m2|m)(?![A-Za-z0-9])/g

/** "10,000 m2" → "10,000 m²", "21.0 m" → "21.0 m" with a thin space. */
export function pretty(s: string): string {
  return s.replace(UNIT, (_, d: string, u: string) => `${d}${T}${u === 'm2' ? 'm²' : 'm'}`).replace(/\bm2\b/g, 'm²')
}
export const num = (x: number, dp = 0) => x.toLocaleString('en-GB', { maximumFractionDigits: dp, minimumFractionDigits: dp })
/** Areas are floored to whole m² for display (a limit is never shown rounded up past it). */
export const area = (x: number) => `${num(Math.floor(x + 1e-9))}${T}m²`
export const metres = (x: number) => `${num(x, 1)}${T}m`
/** A metre value already written by rowValues: at least one decimal, more kept when present. */
export const metreText = (s: string) => (/^-?[\d,]+$/.test(s) ? `${s}.0` : s)

/** "MR55 ข้อ 44" → "MR 55 clause 44 (ข้อ 44)". */
export function gloss(src: string): string {
  return src
    .replace(/\b(MR|CP)(\d+)/g, '$1 $2')
    .replace(/ข้อ\s*([0-9]+(?:\/[0-9]+)?(?:\([0-9]+\))*)/g, 'clause $1 (ข้อ $1)')
}

export type Group = 'Shape' | 'Amount' | 'Access'
const GROUPS: Record<Group, string[]> = {
  Shape: ['R-55-cl41', 'R-SMALL-SIDE', 'BMA-55', 'R-33-cl4', 'R-55-cl44', 'R-CLASS-HIGH', 'R-CLASS-XL', 'R-33-roof'],
  Amount: ['Z10-FAR', 'Z10-OSR', 'Z10-PLANTED', 'R-55-cl33', 'R-33-cl6', 'BMA-52-1', 'PARK-BMA', 'EIA-FLAG'],
  Access: ['R-33-road', 'R-33-onward', 'R-33-strip', 'R-33-cl3', 'R-33-2021', 'Z10-USE-OFFICE', 'Z10-USE-HOTEL'],
}
export const GROUP_ORDER: Group[] = ['Shape', 'Amount', 'Access']
export const GROUP_HINT: Record<Group, string> = {
  Shape: 'where the building may stand and how tall',
  Amount: 'how much floor area and open ground',
  Access: 'roads, fire access and use',
}
export function groupOf(id: string): Group {
  for (const g of GROUP_ORDER) if (GROUPS[g].includes(id)) return g
  return 'Shape'
}

export type Trust = 'checked' | 'assumed' | 'review'
export const TRUST: Record<Trust, string> = {
  checked: 'checked against the Thai text',
  assumed: 'assumed reading',
  review: 'needs review by a person',
}
export function trustOf(id: string): Trust {
  const st = ledger.rules.find((r) => r.id === id)?.status
  return st === 'CHECKED' ? 'checked' : st === 'MANUAL' ? 'review' : 'assumed'
}

/** S1 (review 2): the card verdict. "Passes every" only when every check is pass; needs-review
 *  items are counted and named; a fail or a switched-off rule is never called a pass. */
export function verdictText<C extends { status: string; label: string }>(checks: C[], name: (c: C) => string = (c) => c.label): { head: string; items: string[] } {
  const by = (s: string) => checks.filter((c) => c.status === s)
  const fail = by('fail'), off = by('off'), manual = by('manual')
  const items = [...new Set(manual.map(name))]
  if (fail.length) return { head: `${fail.length} check${fail.length === 1 ? ' fails' : 's fail'}: not a legal design.`, items: [] }
  if (off.length) return { head: 'Checked with rules switched off: not an overall pass.', items: [] }
  if (!manual.length) return { head: 'Passes every modelled rule.', items: [] }
  const n = items.length
  return { head: `No rule fails; ${n} item${n === 1 ? ' needs' : 's need'} a person to confirm.`, items }
}
