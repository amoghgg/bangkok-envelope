// Wording ruling (4 Dec): Method and limits in two layers. Shown: plain sentences a client can use. Folded
// under "Evidence, for reviewers": the measured figures, each with its source. Nothing is deleted, only moved.
import { OPEN_ISSUES } from './panelLogic'
import type { EngineOutput } from '../state/engineClient'
import { designAssumptions, plateStats } from '../engine/engine'
import { fireRoadTreatment } from '../engine/formulas'
import { areaText } from '../engine/display'
import { MISSING_ROADS_NOTE } from './RoadWarnings'
import { DisqualifiedNote } from './Result'
import { RulesList } from './Result'
import { pretty } from './text'

type Design = EngineOutput['designs'][number]
const n = (x: number, d = 0) => x.toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: d })

/** The allowed-space toggle, in words a client knows (no "size class"). */
export function allowedSpaceToggleText(regime: 'small' | 'large'): string {
  return regime === 'small'
    ? 'Show the allowed space (translucent green) for a building under 23 m and under 10,000 m2: the space this search found, so the rules may allow more'
    : 'Show the allowed space (translucent green) for a high-rise or extra-large building: the space this search found, so the rules may allow more'
}

/** The shown layer: each entry is "Heading: text" (or plain text). */
export function methodShown(): string[] {
  const a = designAssumptions()
  const asm = a.minFloorPlate !== null || a.maxSlenderness !== null
    ? `Design assumptions, not law: ${[a.minFloorPlate !== null && `every floor plate at least ${n(a.minFloorPlate)} m2`, a.maxSlenderness !== null && `height at most ${n(a.maxSlenderness, 1)} x the narrowest plate width`].filter(Boolean).join('; ')}; designs outside them are not offered.`
    : 'Design assumptions, not law: minimum floor plate and maximum slenderness are not set in rules.json, so neither limits the designs.'
  return [
    'This tool applies the Bangkok building rules for zone ย.10. It is not a permit check. No design shown fails a rule the tool models; rules it cannot evaluate are marked "needs review", a design with any of them is not called a pass, and each says what a person must check.',
    'Modelled: floor area ratio and open space (CP 2556 clause 17 (ข้อ 17)), road setback and height line (MR 55 clauses 41 and 44 (ข้อ 41, ข้อ 44)), building class and the road it needs, boundary clearances, roof deck (MR 33), open-space shares, parking, the EIA flag.',
    'Design A: the largest design the tool found, not a proven maximum. On about one test plot in eight a larger legal design exists, so treat the floor area as a minimum.',
    'Allowed space: the green space and its floor-area figure come from the same search, with the floor area ratio and the use rule set aside. It can be well under what the rules allow, so treat it as a minimum too.',
    `Roads: ${MISSING_ROADS_NOTE}`,
    `Fire road: on a large building, ${fireRoadTreatment().text}.`,
    'Not modelled: the 12 m access strip, the road running on unbroken to the network, the fire-engine pad (each "needs review"); curved roads; corner plots with two frontages; the exact lift and stair layout.',
    asm,
  ]
}

/** The folded layer: measured figures, each with its source. */
export function methodEvidence(d: { drops: { minFloorPlate: number; maxSlenderness: number }; smallestPlate: number; narrowest: number; height: number } | null): string[] {
  const out = [
    'Design A against a finer search: on 172 random test plots measured against an extended finer search (seeds 900000 to 900198), 151 had a design; 132 matched it to within 0.01%; 16 were more than 2% smaller; the worst was 24.1% smaller, and that figure is a lower bound. Source: docs/review-fixes/finer-search-ext-900000.jsonl.',
    'Allowed space, measured: on the Soi 35, 12 m example this search finds 19,409 m2, and a finer search found 25,375 m2. Source: this preset\'s result; the finer search in docs/review-fixes/search-fix.md (branch search-fix-v34, gate f).',
    'Speed: the result for every example arrives in under 0.1 s, and for 98% of 500 random test plots in under 1 s (worst 1.9 s); on a few long L-shaped plots the limit sentence can take up to about 13 s; the result itself does not wait for it. Source: docs/DECISIONS.md D17.',
  ]
  if (d) {
    out.push(`Candidates set aside: ${d.drops.minFloorPlate} by the floor-plate limit, ${d.drops.maxSlenderness} by the slenderness limit (a candidate can break both). Source: this result.`)
    out.push(`This design: smallest plate ${areaText(d.smallestPlate)} m2, height ${n(d.height / d.narrowest, 2)} x its narrowest plate width (${n(d.narrowest, 1)} m). Source: this result.`)
  }
  return out
}

function Para({ s }: { s: string }) {
  const i = s.indexOf(': ')
  const head = i > 0 && i < 40 && /^[A-Z][a-zA-Z ,()-]*$/.test(s.slice(0, i)) ? s.slice(0, i) : null
  return <p className="small">{head ? <><strong>{head}:</strong> {pretty(s.slice(i + 2))}</> : pretty(s)}</p>
}

/** Amogh (4 Dec, 19:15): the Method tab opens with three plain sentences; the full text is under "Read more". */
export function methodBrief(open: number): [string, string, string] {
  return [
    'This tool applies the Bangkok building rules for zone ย.10. It draws the space the rules allow on a plot and finds a large design inside it.',
    'It is not a permit check: it does not prove the largest design, and a rule it cannot work out is marked "needs review", never "pass".',
    `The independent review has ${open} known issue${open === 1 ? '' : 's'} open, listed under Read more.`,
  ]
}

export function MethodAndLimits({ output, design, brief }: { output: EngineOutput | null; design: Design | undefined; brief?: boolean }) {
  const p = design ? plateStats(design.floors) : null
  const ev = methodEvidence(design && output && p ? { drops: output.assumptionDrops, smallestPlate: p.smallest, narrowest: p.narrowest, height: design.height } : null)
  return (
    <section className="section" id="method" aria-label="Method and limits">
      <h2>Method and limits</h2>
      {brief ? <>
        {methodBrief(OPEN_ISSUES.length).map((s) => <p key={s} className="small">{pretty(s)}</p>)}
        <details className="more" data-read-more><summary>Read more</summary>{full()}</details>
      </> : full()}
    </section>
  )
  function full() {
    return <>
      {methodShown().map((s) => <Para key={s} s={s} />)}
      {output && <DisqualifiedNote list={output.disqualified} />}
      <details className="more" id="open-issues">
        <summary>Known issues open in the independent review ({OPEN_ISSUES.length})</summary>
        <ul>{OPEN_ISSUES.map((i) => <li key={i.id}><b>{i.id}</b> {i.text}</li>)}</ul>
      </details>
      <details className="more">
        <summary>Evidence, for reviewers</summary>
        {ev.map((s) => <Para key={s} s={s} />)}
      </details>
      {output && !brief && (
        <details className="more" open={output.designs.length === 0}>
          <summary>Every rule that applies here ({output.rules.length})</summary>
          <RulesList rules={output.rules} />
        </details>
      )}
    </>
  }
}
