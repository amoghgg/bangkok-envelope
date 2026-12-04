// Pillar 3, item 5: "Copy summary" puts a plain-text summary of the current result, with its link,
// on the clipboard. The text is built by summaryText (src/ui/summary.ts).
import { plainSite, pageLimit } from './panelLogic'
import { useState } from 'react'
import { useStore, confirmationsInForce, type AppState } from '../state/store'
import { siteSentence } from '../engine/display'
import { designAssumptions } from '../engine/engine'
import { signedArea } from '../state/geom'
import { toLocal } from '../state/localFrame'
import { ledger } from '../rules/schema'
import { errorSentence } from './Result'
import { summaryText } from './summary'
import { currentLink } from './LinkSync'
import './pillar3.css'

/** The summary's limit line: the page's condition (in the L2 case left out, or the plain line), else the error. */
export function summarySite(o: NonNullable<AppState['output']>, frontWidth: number | null): string | null {
  if (o.error) return errorSentence(o)
  return frontWidth !== null ? pageLimit(o, plainSite(siteSentence(o, frontWidth)))?.text ?? null : null
}

export function summaryFromState(s: AppState, underReview: boolean): string | null {
  const o = s.output
  if (!o || !s.plotRing) return null
  const a = designAssumptions()
  const assumptions: string[] = []
  if (a.minFloorPlate !== null) assumptions.push(`every floor plate at least ${a.minFloorPlate} m2 (a design assumption, not law)`)
  if (a.maxSlenderness !== null) assumptions.push(`height at most ${a.maxSlenderness} x the narrowest plate width (a design assumption, not law)`)
  assumptions.push(`floor-to-floor ${s.floorHeight} m and lift overrun ${s.overrun} m (inputs)`)
  for (const d of o.designs) for (const k of d.checks) {
    if (!k.assumes) continue
    const line = `${ledger.rules.find((r) => r.id === k.ruleId)?.name ?? k.label}: assumes ${k.assumes}`
    if (!assumptions.includes(line)) assumptions.push(line)
  }
  return summaryText({
    plotArea: Math.abs(signedArea(toLocal(s.plotRing).ring)),
    roadWidth: s.frontWidth,
    use: s.use,
    // The same condition as the page (reviewer, 19:55): in the L2 case the limit sentence is left out (or the plain line).
    site: summarySite(o, s.frontWidth),
    designs: o.designs,
    assumptions,
    answers: confirmationsInForce(s),
    link: currentLink(),
    underReview,
  })
}

async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true } catch { /* fall back below */ }
  try {
    const t = document.createElement('textarea')
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'
    document.body.appendChild(t); t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  } catch { return false }
}

export function CopySummary({ underReview }: { underReview: boolean }) {
  const has = useStore((s) => !!s.output && !!s.plotRing && s.status !== 'computing')
  const [said, setSaid] = useState<string | null>(null)
  if (!has) return null
  const onClick = async () => {
    const text = summaryFromState(useStore.getState(), underReview)
    if (!text) return
    const ok = await copy(text)
    setSaid(ok ? 'Copied: the summary and its link are on the clipboard.' : 'Could not copy: the browser blocked the clipboard.')
    window.setTimeout(() => setSaid(null), 4000)
  }
  return (
    <p className="p3-line">
      <button type="button" className="btn quiet small" onClick={onClick}>Copy summary</button>
      <span role="status" aria-live="polite">{said}</span>
    </p>
  )
}
