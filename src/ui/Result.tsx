// Plain result panel: the reason when nothing is offered, the checks of the
// shown design, and the rules that apply. Agent 9 restyles this in src/ui/.
import type { AppliedRule, Check, EngineOutput } from '../state/engineClient'

const ERRORS: Record<string, string> = {
  'plot-self-intersecting': 'The plot outline crosses itself. Redraw it so no two edges cross.',
  'no-footprint': 'After the road setback and the boundary distances nothing buildable is left. Draw a larger or wider plot.',
  'no-legal-design': 'No design passes every rule on this plot. The rule notes below say what rules the candidates out.',
  'unsupported-corner-plot': 'Corner plots with two road frontages are not supported yet. Pick one road edge.',
  'road-not-found': 'Choose the road edge and enter the road width.',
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
        {checks.map((k, i) => (
          <tr key={i} style={{ borderTop: '1px solid #ddd', verticalAlign: 'top' }} title={k.source}>
            <td style={{ color: COLOR[k.status], fontWeight: 600, paddingRight: 6 }}>{statusText(k.status)}</td>
            <td>{k.label} <span style={{ color: '#666' }}>({k.ruleId})</span></td>
            <td>{n(k.measured, 2)}</td>
            <td style={{ whiteSpace: 'nowrap' }}>{k.limit === null ? '-' : `${k.compare} ${n(k.limit, 2)}`} {k.unit}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function RulesList({ rules }: { rules: AppliedRule[] }) {
  return (
    <ul style={{ fontSize: 12, paddingLeft: 16 }}>
      {rules.map((r) => (
        <li key={r.ruleId} style={{ marginBottom: 4, color: r.active ? undefined : '#666' }}>
          <b>{r.name}</b> ({r.ruleId}, {r.ruleStatus.toLowerCase()}){r.value !== null && <>: {n(r.value, 2)} {r.unit}</>}
          {r.formula && <> = {r.formula}</>}. <span style={{ color: '#555' }}>{r.source}.</span>
          {r.note && <div style={{ color: /fails/.test(r.note) ? '#b00020' : '#555' }}>{r.note}</div>}
        </li>
      ))}
    </ul>
  )
}

export function errorSentence(o: EngineOutput): string | null {
  return o.error ? (ERRORS[o.error] ?? o.error) : null
}
