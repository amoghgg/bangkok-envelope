import { assumptionEmptySentence } from '../engine/display'
// Plain result panel: the reason when nothing is offered, the checks of the
// shown design, and the rules that apply. Agent 9 restyles this in src/ui/.
import { parameterDefaults } from '../rules/schema'
import type { AppliedRule, Check, EngineOutput } from '../state/engineClient'
import { designAssumptions, plateStats } from '../engine/engine'
import { areaText, floorTo, rowValues } from './format'
import { displayRuleName, closestFailSentence } from '../engine/display'
import { pretty, gloss, trustOf, TRUST } from './text'

type Design = EngineOutput['designs'][number]

const ERRORS: Record<string, string> = {
  'plot-self-intersecting': 'The sides of this plot cross each other. Draw it again so no two sides cross.',
  'no-footprint': 'After the road setback and the boundary distances nothing buildable is left. Draw a larger or wider plot.',
  'no-legal-design': 'No design passes every rule on this plot. The rule notes below say which rule rules the candidates out; change the plot, the road width or the use.',
  'unsupported-corner-plot': 'Corner plots with two road frontages are not supported yet. Pick one road edge.',
  'road-not-found': 'Choose the road edge and enter the road width.',
  'flat-size-too-small': `The average flat size is below ${String(parameterDefaults.minAvgFlatSize)} m2, the smallest this tool accepts (a design assumption, not law). Enter a larger size.`,
  'use-out-of-scope': 'Hotels are out of scope for this tool: nothing is computed for a hotel. Choose condo or office.',
  'invalid-input': 'One of the inputs is impossible (for example a negative or fractional flat count, or a zero road width). Correct it to compute.',
  'clipping-failed': 'The geometry calculation failed on this plot shape. This is a calculation error, not a planning result: nudge a corner slightly and it will recompute.',
}

const n = (x: number | null, dp = 1) => (x === null ? '-' : x.toLocaleString('en-GB', { maximumFractionDigits: dp }))
/** Decision 7: 'manual' on an offered design is a rule that needs review by a person. */
export const statusText = (s: Check['status']): string => (s === 'manual' ? 'needs review' : s)

const COLOR: Record<Check['status'], string> = { pass: '#0a6b2f', fail: '#b00020', manual: '#8a5a00', off: '#666' }

export function ChecksTable({ checks }: { checks: Check[] }) {
  return (
    <table style={{ fontSize: 12, borderCollapse: 'collapse', width: '100%' }}>
      <thead>
        <tr style={{ textAlign: 'left' }}><th>Result</th><th>Check</th><th>Measured</th><th>Limit</th></tr>
      </thead>
      <tbody>
        {checks.map((k, i) => { const v = rowValues(k); return (
          <tr key={i} style={{ borderTop: '1px solid #ddd', verticalAlign: 'top' }} title={k.source}>
            <td style={{ color: COLOR[k.status], fontWeight: 600, paddingRight: 6 }}>{statusText(k.status)}</td>
            <td>{k.label} <span style={{ color: '#666' }}>({k.ruleId})</span></td>
            <td>{v.measured}</td>
            <td style={{ whiteSpace: 'nowrap' }}>{k.limit === null ? '-' : `${k.compare} ${v.limit}`} {k.unit}</td>
          </tr>
        ) })}
      </tbody>
    </table>
  )
}

/** Amogh (4 Dec, 19:45): what each main rule means, one line. Rules not listed show their name, value and clause. */
export const RULE_MEANING: Partial<Record<string, string>> = {
  'R-55-cl41': 'How far the building must stand back from the edge of the road.',
  'R-33-cl4': "The gap the building must leave to the plot's boundaries.",
  'R-SMALL-SIDE': "The gap a small building must leave to the plot's side boundaries.",
  'R-55-cl44': 'No part of the building may be higher than 2 times its distance to the far side of the road.',
  'R-CLASS-HIGH': 'From this height the building is a high-rise and stricter rules apply.',
  'R-CLASS-XL': 'From this floor area the building is extra-large and stricter rules apply.',
  'R-33-road': 'A high-rise or extra-large building needs a road at least this wide.',
  'Z10-FAR': "The most floor area allowed: the plot's area times the floor area ratio.",
  'Z10-OSR': 'The open ground the plot must keep, as a share of the floor area.',
  'Z10-PLANTED': 'The part of the open ground that must be planted, not paved.',
  'PARK-BMA': 'The parking spaces the building must provide.',
  'R-33-roof': 'A clear area on the roof of a high-rise, for rescue.',
}

/** The Rules tab: one card per rule (plain name, its value here, one-line meaning, the clause as a small tag). */
export function RuleCards({ rules }: { rules: AppliedRule[] }) {
  return (
    <div className="rule-cards">
      {rules.map((r) => (
        <div key={r.ruleId} className={`rule-card${r.active ? '' : ' off'}`} data-rule={r.ruleId}>
          <div className="rc-top"><b>{displayRuleName(r.name)}</b>{r.value !== null && <span className="rc-val">{pretty(`${n(r.unit === 'm2' ? floorTo(r.value, 0) : r.value, r.unit === 'm' ? 1 : 2)} ${r.unit}`)}</span>}</div>
          {RULE_MEANING[r.ruleId] && <div className="rc-mean">{RULE_MEANING[r.ruleId]}</div>}
          {r.note && <div className="rc-mean" style={{ color: /fails/.test(r.note) ? '#b3261e' : undefined }}>{pretty(r.note)}</div>}
          <span className="rc-tag">{gloss(r.source)}</span>
        </div>
      ))}
    </div>
  )
}

export function RulesList({ rules }: { rules: AppliedRule[] }) {
  return (
    <ul className="small" style={{ paddingLeft: 16 }}>
      {rules.map((r) => (
        <li key={r.ruleId} style={{ marginBottom: 4, color: r.active ? undefined : '#666' }}>
          <b>{displayRuleName(r.name)}</b> <span className={`chip ${trustOf(r.ruleId)}`}>{TRUST[trustOf(r.ruleId)]}</span>{r.value !== null && <>: {pretty(`${n(r.unit === 'm2' ? floorTo(r.value, 0) : r.value, r.unit === 'm' ? 1 : 2)} ${r.unit}`)}</>}
          {r.formula && <> = {pretty(r.formula)}</>}. <span style={{ color: '#4b5160' }}>{gloss(r.source)}.</span>
          {r.note && <div style={{ color: /fails/.test(r.note) ? '#b3261e' : '#4b5160' }}>{pretty(r.note)}</div>}
        </li>
      ))}
    </ul>
  )
}

export function errorSentence(o: EngineOutput, roadWidth = 0, units: number | null = null): string | null {
  if (!o.error) return null
  // S7: emptied by a design assumption, not by a rule.
  const byAssumption = assumptionEmptySentence(o)
  if (byAssumption) return byAssumption
  // Pillar 1d: name the rule the largest candidate fails, and what to change.
  // Wording ruling (4 Dec): the same sentence as the headline (one story).
  if (o.error === 'no-legal-design' && o.rejected) {
    const s = closestFailSentence(o as never, roadWidth, units)
    if (s) return s
  }
  return ERRORS[o.error] ?? o.error
}

/** Decision 5: the two design assumptions, labelled as not law, with this design's own figures. */
export function AssumptionsNote({ design, drops }: { design: Design; drops: EngineOutput['assumptionDrops'] }) {
  const a = designAssumptions()
  const p = plateStats(design.floors)
  const n = (x: number, d = 0) => x.toLocaleString('en-GB', { maximumFractionDigits: d })
  const set = a.minFloorPlate !== null || a.maxSlenderness !== null
  return (
    <p className="small">
      <strong>Design assumptions, not law:</strong>{' '}
      {set ? (
        <>
          {a.minFloorPlate !== null && <>every floor plate at least {n(a.minFloorPlate)}{'\u2009'}m²; </>}
          {a.maxSlenderness !== null && <>height at most {n(a.maxSlenderness, 1)} x the narrowest plate width; </>}
          designs outside them are not offered. Candidates set aside: {drops.minFloorPlate} by the floor-plate
          limit, {drops.maxSlenderness} by the slenderness limit (a candidate can break both).
        </>
      ) : (
        <>minimum floor plate and maximum slenderness are not set in rules.json, so neither limits the designs.</>
      )}{' '}
      This design: smallest plate {areaText(p.smallest)}{'\u2009'}m², height {n(design.height / p.narrowest, 2)} × its narrowest plate width ({n(p.narrowest, 1)}{'\u2009'}m).
    </p>
  )
}

/** Block 5: candidates the search dropped because a calculation failed, grouped by reason. */
export function disqualifiedSummary(list: EngineOutput['disqualified']): { total: number; reasons: { reason: string; count: number }[] } | null {
  if (list.length === 0) return null
  const by = new Map<string, number>()
  for (const d of list) by.set(d.reason, (by.get(d.reason) ?? 0) + 1)
  const reasons = [...by].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason))
  return { total: list.length, reasons }
}

export function DisqualifiedNote({ list }: { list: EngineOutput['disqualified'] }) {
  const s = disqualifiedSummary(list)
  if (!s) return null
  return (
    <p style={{ fontSize: 13 }}>
      <strong>{s.total} candidate{s.total === 1 ? '' : 's'} disqualified</strong> because a calculation failed (not offered):{' '}
      {s.reasons.map((r, i) => <span key={i}>{i > 0 && '; '}{r.reason} ({r.count})</span>)}.
    </p>
  )
}
