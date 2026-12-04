// Pillar 2 (3 Dec): design cards and grouped check rows (docs/DESIGN.md). Status is always an icon,
// a word and a colour. Rows are one line each; open one for measured, limit, working, source and trust.
import type React from 'react'
import type { Check, DesignClass, RuleId } from '../state/engineClient'
import type { EngineOutput } from '../state/engineClient'
import { ledger, parameterDefaults } from '../rules/schema'
import { paramsOf } from '../engine/formulas'
import { rowValues } from './format'
import { heightText, rowText, displayRuleName } from '../engine/display'
import { pretty, area, gloss, groupOf, GROUP_ORDER, GROUP_HINT, trustOf, TRUST, verdictText } from './text'

type Design = EngineOutput['designs'][number]

export const STATUS: Record<Check['status'], { icon: string; word: string; color: string }> = {
  pass: { icon: '✓', word: 'pass', color: '#1e7a46' },
  fail: { icon: '✕', word: 'fail', color: '#b3261e' },
  manual: { icon: '!', word: 'needs review', color: '#946200' },
  off: { icon: '–', word: 'off', color: '#6b7280' },
}

/** A check's name. The class rule (R-33-road) makes two checks under one ledger name: the second is the plot's
 *  frontage on the road, and is named for it (Amogh, 4 Dec 18:45). */
export function checkName(k: Pick<Check, 'ruleId' | 'label'>): string {
  if (k.ruleId === 'R-33-road' && /^Frontage\b/i.test(k.label)) return "Plot's frontage on the road"
  return displayRuleName(ledger.rules.find((r) => r.id === k.ruleId)?.name ?? k.label)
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

const HIGH_RISE_LINE = (ledger.rules.find((r) => r.id === 'R-CLASS-HIGH')!.params as { highRiseMinHeight: number }).highRiseMinHeight

export function StatusMark({ s, assumes }: { s: Check['status']; assumes?: string }) {
  const t = STATUS[s]
  return (
    <span className={`status st-${s}`}>
      <span className="ic" aria-hidden>{t.icon}</span>{assumes ? `${t.word} (assumes ${assumes})` : t.word}
    </span>
  )
}

/** "18 checks: 13 pass, 5 need review." */
export function checkCountSentence(checks: Check[]): string {
  const c = { pass: 0, fail: 0, manual: 0, off: 0 }
  for (const k of checks) c[k.status]++
  const parts = [c.fail && `${c.fail} fail`, `${c.pass} pass`, c.manual && `${c.manual} need${c.manual === 1 ? 's' : ''} review`, c.off && `${c.off} off`].filter(Boolean)
  return `${checks.length} checks: ${parts.join(', ')}.`
}

const cmpText = (c: Check['compare']) => c.replace('<=', '≤').replace('>=', '≥')

function Row({ k }: { k: Check }) {
  // Wording ruling (4 Dec): whole m2 and metres to 0.1 in the row, exact values when opened; the label's
  // first 25 words, the rest as the row's detail; names without internal words.
  const v = rowValues(k, 'row')
  const x = rowValues(k, 'exact')
  const lt = rowText(k.label)
  const trust = trustOf(k.ruleId)
  const name = checkName(k)
  const unit = pretty(`1 ${k.unit}`).slice(1)
  const valText = v.measured === '-' ? '' : `${v.measured}${k.limit === null ? '' : ` ${cmpText(k.compare)} ${v.limit}`}${unit}`
  return (
    <details className={`row${k.status === 'off' ? ' off' : ''}`} data-rule={k.ruleId} data-status={k.status}>
      <summary>
        <StatusMark s={k.status} />
        <span>{name}{k.assumes && <span className="xs muted" style={{ display: 'block' }}>assumes {pretty(k.assumes)}</span>}</span>
        <span className="val">{valText}</span>
        <span className="chev" aria-hidden>›</span>
      </summary>
      <dl className="working">
        <dt>Check</dt><dd>{pretty(lt.label)}</dd>
        {lt.detail && <><dt>Detail</dt><dd>{pretty(lt.detail)}</dd></>}
        <dt>Measured</dt><dd>{x.measured === '-' ? 'not measured: a person must check this' : `${x.measured}${unit}`}</dd>
        <dt>Limit</dt><dd>{k.limit === null ? 'no number: see the check' : `${cmpText(k.compare)} ${x.limit}${unit}`}</dd>
        <dt>Result</dt><dd><StatusMark s={k.status} assumes={k.assumes} /></dd>
        <dt>Source</dt><dd>{gloss(k.source)}</dd>
        <dt>Trust</dt><dd><span className={`chip ${trust}`}>{TRUST[trust]}</span></dd>
      </dl>
    </details>
  )
}

export function ChecksList({ checks }: { checks: Check[] }) {
  return (
    <section aria-label="Checks for this design">
      <p className="small muted">{checkCountSentence(checks)} Open a row for its working and source.</p>
      {GROUP_ORDER.map((g) => {
        const rows = checks.filter((k) => groupOf(k.ruleId) === g)
        if (!rows.length) return null
        return (
          <div key={g}>
            <div className="group-title"><span>{g}</span><span className="faint">{GROUP_HINT[g]}</span></div>
            {rows.map((k, i) => <Row key={`${k.ruleId}-${i}`} k={k} />)}
          </div>
        )
      })}
      <p className="legend" style={{ marginTop: 8 }}>
        <span className="chip checked">{TRUST.checked}</span>
        <span className="chip assumed">{TRUST.assumed}</span>
        <span className="chip review">{TRUST.review}</span>
      </p>
    </section>
  )
}

/** Ruling 3: the plate assumptions, named when they changed which designs are offered. */
export function plateAssumptionText(drops?: { minFloorPlate: number; maxSlenderness: number }): string | null {
  if (!drops || drops.minFloorPlate + drops.maxSlenderness === 0) return null
  const p = parameterDefaults
  return `assumes floor plates of ${p.minFloorPlate} m2 or more and height at most ${p.maxSlenderness} x the narrowest plate width (design assumptions, not law)`
}

const COLOR = { A: 'var(--design-a)', B: 'var(--design-b)' } as const

/** C10: the check row that holds the working of a card figure. */
export function workingFor(d: Design, k: 'area' | 'floors' | 'height' | 'class'): RuleId {
  const has = (id: string) => d.checks.some((c) => c.ruleId === id)
  if (k === 'area') return 'Z10-FAR'
  if (k === 'class') return (d.cls.highRise || d.cls.extraLarge) && has('R-33-road') ? 'R-33-road' : 'R-CLASS-HIGH'
  return 'R-55-cl44' // floors x floor height + overrun = the height the height line checks
}

/** C10: open a check row (by rule, or the first with a status) below the cards, scroll to it and focus it. */
export function openWorking(sel: { rule?: string; status?: string }) {
  if (typeof document === 'undefined') return
  setTimeout(() => {
    const list = document.querySelector('section[aria-label="Checks for this design"]')
    const row = list?.querySelector<HTMLDetailsElement>(sel.rule ? `details[data-rule="${sel.rule}"]` : `details[data-status="${sel.status}"]`)
    if (!row) { list?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return }
    row.open = true
    row.scrollIntoView({ block: 'center', behavior: 'smooth' })
    row.querySelector('summary')?.focus({ preventScroll: true })
  }, 50)
}

/** One bar per floor, width by plate area; parking drawn as the lowest floors' share. */
function Stack({ d }: { d: Design }) {
  const plates = d.floors.map((f) => Math.abs(f.ring.reduce((s, p, i, r) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)))
  const max = Math.max(...plates)
  const parkingFloors = d.gfa > 0 ? Math.round((d.parking.area / d.gfa) * d.floors.length) : 0
  return (
    <span className="stack" aria-hidden title={`${d.floors.length} floors; parking (${area(d.parking.area)}) drawn as the lowest floors: where it goes is not modelled`}>
      {[...d.floors.keys()].reverse().map((i) => (
        <i key={i} style={{ width: `${Math.max(20, (plates[i] / max) * 100)}%`, background: i < parkingFloors ? 'var(--parking)' : COLOR[d.id] }} />
      ))}
    </span>
  )
}

/** C10: a card figure; a click shows that design and opens the check row with its working. */
function Fig({ d, k, onShow, className, children }: { d: Design; k: 'area' | 'floors' | 'height' | 'class'; onShow: (id: 'A' | 'B') => void; className?: string; children: React.ReactNode }) {
  const rule = workingFor(d, k)
  return (
    <button type="button" className={`fig${className ? ` ${className}` : ''}`} data-working={`${d.id}:${rule}`} title="Open its working"
      onClick={(e) => { e.stopPropagation(); onShow(d.id); openWorking({ rule }) }}>{children}</button>
  )
}

/** Design A and B as cards side by side; click to show one. */
export function DesignPicker({ designs, shown, onShow, drops, loneNote, hidden }: { designs: Design[]; shown: string; onShow: (id: 'A' | 'B') => void; drops?: { minFloorPlate: number; maxSlenderness: number }; loneNote?: string; hidden?: string | null }) {
  const plates = plateAssumptionText(drops)
  // Group A3: while a rule is switched off (or the steps replay) no design is shown, so no figures or counts.
  if (hidden) {
    const text = hidden === 'replay'
      ? 'Designs hidden while the rule steps replay. They return when it ends.'
      : `Designs hidden: ${hidden} ${hidden.includes(' and ') ? 'are' : 'is'} switched off, so the space shown ignores ${hidden.includes(' and ') ? 'them' : 'it'}. Tick all four rules below to see the designs again.`
    return <div className="cards"><div className="card empty" role="status" style={{ gridColumn: '1 / -1' }}>{text}</div></div>
  }
  return (
    <div role="radiogroup" aria-label="Designs" className="cards">
      {designs.map((d) => {
        const c = { pass: 0, fail: 0, manual: 0, off: 0 }
        for (const k of d.checks) c[k.status]++
        const off = new Set(d.checks.filter((k) => k.status === 'off').map((k) => k.ruleId)).size
        const why = d.id === 'B' ? /Shown because it differs from A by ([^.]*)\./.exec(d.goal)?.[1] : null
        const verdict = verdictText(d.checks, (k) => ledger.rules.find((r) => r.id === k.ruleId)?.name ?? k.label)
        return (
          <div key={d.id} role="radio" aria-checked={d.id === shown} tabIndex={0} className="card" onClick={() => onShow(d.id)}
            onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); onShow(d.id) } }}>
            <span className="head"><span className="sw" style={{ background: COLOR[d.id] }} />Design {d.id}<span className="faint" style={{ fontWeight: 400 }}>{d.id === 'A' ? 'most floor area found' : 'an alternative'}</span></span>
            <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>
                <Fig d={d} k="area" onShow={onShow} className="big">{area(d.gfa)}</Fig>
                <span className="facts" style={{ display: 'block' }}>
                  <Fig d={d} k="floors" onShow={onShow}>{d.floors.length} floors</Fig> · <Fig d={d} k="height" onShow={onShow}>{pretty(`${heightText(d.height, d.cls.highRise, HIGH_RISE_LINE)} m`)}</Fig> · <Fig d={d} k="class" onShow={onShow}>{pretty(classText(d.cls))}</Fig>
                </span>
              </span>
              <Stack d={d} />
            </span>
            <span className="counts">
              {(['pass', 'manual', 'fail'] as const).map((s) => (
                <button key={s} type="button" className={`fig status st-${s}`} data-working-status={`${d.id}:${s}`} title={`Open the first check that is ${STATUS[s].word}`}
                  onClick={(e) => { e.stopPropagation(); onShow(d.id); openWorking({ status: s }) }}><span className="ic" aria-hidden>{STATUS[s].icon}</span><span className="num">{c[s]}</span> {STATUS[s].word}</button>
              ))}
            </span>
            {off > 0 && <span className="offnote">Checked with {off} rule{off === 1 ? '' : 's'} switched off: not an overall pass.</span>}
            {off === 0 && <span className="why">{verdict.head}{verdict.items.length > 0 && <> To confirm: {verdict.items.map(pretty).join('; ')}.</>} <a href="#method">What is not modelled</a>.</span>}
            {why && <span className="why">Shown because it differs from A by {pretty(why)}.</span>}
            {plates && <span className="why">{pretty(plates)}</span>}
            {d.flats.count !== null && <span className="why">{d.flats.count} flats</span>}
          </div>
        )
      })}
      {designs.length === 1 && loneNote && <div className="card empty">{pretty(loneNote)}</div>}
    </div>
  )
}
