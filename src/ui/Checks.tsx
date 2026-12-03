// Block 6 (3 Dec): the readable result panel.
// Plain hairline-separated rows. Status is carried by an icon AND a word AND a
// colour, so the four states never rely on colour alone.
import type { Check, DesignClass, RuleId } from '../state/engineClient'
import type { EngineOutput } from '../state/engineClient'
import { ledger, parameterDefaults } from '../rules/schema'
import { paramsOf } from '../engine/formulas'
import { areaText, rowValues } from './format'
import { heightText } from '../engine/display'

type Design = EngineOutput['designs'][number]

export const STATUS: Record<Check['status'], { icon: string; word: string; color: string }> = {
  pass: { icon: '✓', word: 'pass', color: '#0a6b2f' },
  fail: { icon: '✕', word: 'fail', color: '#b00020' },
  manual: { icon: '!', word: 'needs review', color: '#8a5a00' },
  off: { icon: '–', word: 'off', color: '#6b6b6b' },
}

export function classText(c: DesignClass): string {
  if (c.highRise && c.extraLarge) return 'high-rise and extra-large'
  const hi = (paramsOf('R-CLASS-HIGH').highRiseMinHeight as number).toLocaleString('en-GB')
  const xl = (paramsOf('R-CLASS-XL').extraLargeMinArea as number).toLocaleString('en-GB')
  if (c.highRise) return `high-rise (${hi} m or more)`
  if (c.extraLarge) return `extra-large (${xl} m2 or more)`
  return `under ${hi} m and under ${xl} m2`
}

/** How sure the rule is, from rules.json status. Only the uncertain ones are labelled. */
export function confidenceOf(id: RuleId): 'assumed' | 'medium confidence' | null {
  const st = ledger.rules.find((r) => r.id === id)?.status
  return st === 'ASSUMED' ? 'assumed' : st === 'MEDIUM' ? 'medium confidence' : null
}

/** R-CLASS-HIGH line from rules.json (review R1: heights never shown at or over a line they are under). */
const HIGH_RISE_LINE = (ledger.rules.find((r) => r.id === 'R-CLASS-HIGH')!.params as { highRiseMinHeight: number }).highRiseMinHeight

const ink = '#1a1a1a'
const muted = '#5f6368'
const hair = '1px solid #e3e3e3'
const num: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', textAlign: 'right' }

function StatusMark({ s, assumes }: { s: Check['status']; assumes?: string }) {
  const t = STATUS[s]
  return (
    <span style={{ color: t.color, fontWeight: 600 }}>
      <span aria-hidden style={{ display: 'inline-block', width: 14, textAlign: 'center' }}>{t.icon}</span> {assumes ? `${t.word} (assumes ${assumes})` : t.word}
    </span>
  )
}

/** "18 checks: 13 pass, 5 need review." */
export function checkCountSentence(checks: Check[]): string {
  const c = { pass: 0, fail: 0, manual: 0, off: 0 }
  for (const k of checks) c[k.status]++
  const parts = [
    c.fail && `${c.fail} fail`,
    `${c.pass} pass`,
    c.manual && `${c.manual} need${c.manual === 1 ? 's' : ''} review`,
    c.off && `${c.off} off`,
  ].filter(Boolean)
  return `${checks.length} checks: ${parts.join(', ')}.`
}

export function ChecksList({ checks }: { checks: Check[] }) {
  return (
    <section aria-label="Checks for this design">
      <p style={{ margin: '12px 0 6px', fontSize: 13, color: ink }}>{checkCountSentence(checks)}</p>
      <div role="table" style={{ fontSize: 12.5, color: ink, borderTop: hair }}>
        <div role="row" style={{ display: 'grid', gridTemplateColumns: '96px 1fr auto', gap: 8, padding: '4px 0', color: muted, fontSize: 11.5, borderBottom: hair }}>
          <span role="columnheader">Result</span>
          <span role="columnheader">Check and clause</span>
          <span role="columnheader" style={{ textAlign: 'right' }}>Measured / limit</span>
        </div>
        {checks.map((k, i) => {
          const v = rowValues(k)
          const conf = confidenceOf(k.ruleId)
          const off = k.status === 'off'
          return (
            <div role="row" key={i} style={{ display: 'grid', gridTemplateColumns: '96px 1fr auto', gap: 8, padding: '6px 0', borderBottom: hair, color: off ? muted : ink }}>
              <span role="cell"><StatusMark s={k.status} assumes={k.assumes} /></span>
              <span role="cell">
                {k.label}
                <span style={{ display: 'block', color: muted, fontSize: 11.5, marginTop: 1 }}>
                  {k.source} · {k.ruleId}
                  {conf && <> · <span style={{ fontStyle: 'italic' }}>{conf}</span></>}
                </span>
              </span>
              <span role="cell" style={num}>
                {v.measured === '-' ? '–' : `${v.measured}`}
                <span style={{ display: 'block', color: muted }}>
                  {k.limit === null ? 'no limit' : `${k.compare.replace('<=', '≤').replace('>=', '≥')} ${v.limit}`} {k.unit}
                </span>
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** Design A and B, each with its derived class; click to show one. */
/** Ruling 3: the plate assumptions, named when they changed which designs are offered. */
export function plateAssumptionText(drops?: { minFloorPlate: number; maxSlenderness: number }): string | null {
  if (!drops || drops.minFloorPlate + drops.maxSlenderness === 0) return null
  const p = parameterDefaults
  return `assumes floor plates of ${p.minFloorPlate} m2 or more and height at most ${p.maxSlenderness} x the narrowest plate width (design assumptions, not law)`
}

export function DesignPicker({ designs, shown, onShow, drops }: { designs: Design[]; shown: string; onShow: (id: 'A' | 'B') => void; drops?: { minFloorPlate: number; maxSlenderness: number } }) {
  const plates = plateAssumptionText(drops)
  return (
    <div role="radiogroup" aria-label="Designs" style={{ borderTop: hair, margin: '8px 0' }}>
      {designs.map((d) => {
        const on = d.id === shown
        const fails = d.checks.filter((k) => k.status === 'fail').length
        const off = new Set(d.checks.filter((k) => k.status === 'off').map((k) => k.ruleId)).size
        return (
          <button key={d.id} role="radio" aria-checked={on} type="button" onClick={() => onShow(d.id)}
            style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', borderBottom: hair, padding: '7px 0', cursor: 'pointer', color: ink, font: 'inherit' }}>
            <span style={{ display: 'inline-block', width: 16, color: on ? ink : 'transparent' }} aria-hidden>●</span>
            <strong>Design {d.id}</strong>{' '}
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {areaText(d.gfa)} m2 · {d.floors.length} floors · {heightText(d.height, d.cls.highRise, HIGH_RISE_LINE)} m
            </span>
            <span style={{ display: 'block', paddingLeft: 16, fontSize: 12, color: muted }}>
              Class: {classText(d.cls)}{fails ? ` · ${fails} fail` : ''}
              {off > 0 && <> · <strong>{off} rule{off === 1 ? '' : 's'} switched off</strong></>}
              {plates && <> · {plates}</>}
              {d.flats.count !== null && <> · {d.flats.count} flats</>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
