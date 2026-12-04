// Amogh (4 Dec, 19:15), item 4: one sentence per technical term, in plain words. Wherever a term appears in the
// result card, the caption card (step captions and i panels) and the Checks tab, its first occurrence on that
// card has a dotted underline and shows the meaning at once on hover and on keyboard focus.
import type React from 'react'
import { paramsOf } from '../engine/formulas'

const n = (x: number) => x.toLocaleString('en-GB')
const HI = paramsOf('R-CLASS-HIGH').highRiseMinHeight as number
const XL = paramsOf('R-CLASS-XL').extraLargeMinArea as number

export const GLOSSARY: { term: string; re: RegExp; def: string }[] = [
  { term: 'setback', re: /\bsetback\b/i, def: 'How far the building must stand back from the edge of the road.' },
  { term: 'boundary clearance', re: /\bboundary clearance\b/i, def: "The gap the building must leave to the plot's side and rear boundaries." },
  { term: 'floor area ratio (FAR)', re: /\bfloor area ratio\b|\bFAR\b/, def: "Floor area ratio: the total floor area allowed, as a multiple of the plot's area (FAR 8 on a 1,000 m² plot allows 8,000 m²)." },
  { term: 'open space ratio (OSR)', re: /\bopen space ratio\b|\bOSR\b/, def: "Open space ratio: the open ground the plot must keep, as a share of the building's total floor area." },
  { term: 'high-rise', re: /\bhigh-rise\b/i, def: `A building ${n(HI)} m tall or more; stricter road and fire rules apply to it.` },
  { term: 'extra-large building', re: /\bextra-large\b/i, def: `A building with ${n(XL)} m² of floor area or more; stricter road and fire rules apply to it.` },
  { term: 'frontage', re: /\bfrontage\b/i, def: "The length of the plot's side that runs along the road." },
  { term: 'height line', re: /\bheight line\b/i, def: 'No part of the building may be higher than 2 times its distance to the far side of the road.' },
  { term: 'roof overrun', re: /\b(?:roof )?overrun\b/i, def: 'The lift machine room and stair top on the roof, counted as extra height above the top floor.' },
  { term: 'planted ground', re: /\bplanted ground\b/i, def: 'Open ground covered with soil and plants, not paving.' },
  { term: 'EIA', re: /\bEIA\b/, def: 'Environmental impact assessment: a separate study some large buildings need before a permit; this tool does not do it.' },
  { term: 'building class', re: /\bbuilding class\b/i, def: `Whether the building is small, high-rise (${n(HI)} m or more) or extra-large (${n(XL)} m² or more), from its height and floor area; the class decides which rules apply.` },
]

/** The text with the first occurrence of each term (not yet in `seen`) wrapped; `seen` is shared by one card. */
export function glossText(text: string, seen: Set<string> = new Set()): React.ReactNode {
  type Hit = { at: number; len: number; g: (typeof GLOSSARY)[number] }
  const hits: Hit[] = []
  for (const g of GLOSSARY) {
    if (seen.has(g.term)) continue
    const m = g.re.exec(text)
    if (m && !hits.some((h) => m.index < h.at + h.len && h.at < m.index + m[0].length)) hits.push({ at: m.index, len: m[0].length, g })
  }
  if (!hits.length) return text
  hits.sort((a, b) => a.at - b.at)
  const out: React.ReactNode[] = []
  let i = 0
  for (const h of hits) {
    seen.add(h.g.term)
    if (h.at > i) out.push(text.slice(i, h.at))
    out.push(<span key={h.at} className="term" tabIndex={0} data-def={h.g.def} aria-description={h.g.def}>{text.slice(h.at, h.at + h.len)}</span>)
    i = h.at + h.len
  }
  if (i < text.length) out.push(text.slice(i))
  return out
}
