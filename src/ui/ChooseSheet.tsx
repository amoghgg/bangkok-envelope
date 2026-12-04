// Amogh (4 Dec, 20:00): "Choose this design" opens a one-screen summary sheet for the design selected (A or B):
// title, street and date; the inputs; the figures through the same formatter as the result card; the verdict and, in
// the clear case only, the limit sentence (the page's condition); what a person must confirm; the scope line; Print,
// Copy summary, Copy link and Back. Print prints only the sheet, on one A4 page. No map picture: the map canvas is not
// kept after drawing (preserveDrawingBuffer is off), so a snapshot is not cheap.
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { AppState } from '../state/store'
import { sideLabel } from '../state/store'
import type { EngineOutput } from '../state/engineClient'
import { siteSentence, displayRuleName } from '../engine/display'
import { ledger } from '../rules/schema'
import { PANEL_ROWS, panelValues, optionLabel, pageLimit, plainSite, whole, f2 } from './panelLogic'
import { pretty, verdictText } from './text'
import { CopySummary } from './CopySummary'
import { CopyLink } from './LinkSync'

type Design = EngineOutput['designs'][number]
export const SCOPE_LINE = 'This tool applies the Bangkok building rules for zone ย.10. It is not a permit check.'

export type SheetData = {
  title: string
  street: string | null
  inputs: [string, string][]
  figures: [string, string][]
  verdict: string
  limit: string | null
  confirm: string[]
}

/** Everything the sheet shows, from the store and the design (pure, so the figures can be tested against the card). */
export function sheetData(s: Pick<AppState, 'output' | 'plotRing' | 'frontEdge' | 'frontWidth' | 'mapRoadNames' | 'use' | 'avgFlatSize'>, d: Design, plotArea: number | null): SheetData {
  const o = s.output!
  const name = (id: string, label: string) => displayRuleName(ledger.rules.find((r) => r.id === id)?.name ?? label)
  const v = verdictText(d.checks, (k) => name(k.ruleId, k.label))
  const street = s.frontEdge !== null ? (s.mapRoadNames[s.frontEdge] || null) : null
  const side = s.frontEdge !== null && s.plotRing ? sideLabel(s, s.frontEdge) : null
  const lim = s.frontWidth !== null ? pageLimit(o, plainSite(siteSentence(o, s.frontWidth))) : null
  const inputs: [string, string][] = [
    ['Plot area', plotArea === null ? 'not worked out' : `${whole(plotArea)} m²`],
    ['Road', `${side ?? 'side not chosen'}, ${s.frontWidth === null ? 'width not given' : `${f2(s.frontWidth)} m wide`}`],
    ['Building type', s.use === 'office' ? 'Office' : 'Condominium'],
  ]
  if (s.use === 'condo' && s.avgFlatSize !== null) inputs.push(['Average flat size', `${whole(s.avgFlatSize)} m²`])
  const values = panelValues(d)
  return {
    title: `Design ${d.id}: ${optionLabel(d).toLowerCase()}`,
    street,
    inputs,
    figures: PANEL_ROWS.map((r, i) => [r, values[i]]),
    verdict: pretty(v.head),
    limit: lim?.kind === 'limit' ? pretty(lim.text) : null,
    confirm: v.items.map((x) => pretty(x)),
  }
}

export function ChooseSheet({ data, onBack }: { data: SheetData; onBack(): void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onBack() }
    window.addEventListener('keydown', k)
    document.body.classList.add('printing-sheet')
    return () => { window.removeEventListener('keydown', k); document.body.classList.remove('printing-sheet') }
  }, [onBack])
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  // On the page body, above every card and the map key (the result card is its own stacking context).
  return createPortal(
    <div id="choose-sheet" role="dialog" aria-modal="true" aria-labelledby="cs-title" data-choose-sheet>
      <div className="cs-paper">
        <header className="cs-head">
          <h1 id="cs-title">{data.title}</h1>
          <p className="cs-sub">{data.street ? `${data.street} · ` : ''}{date}</p>
        </header>
        <div className="cs-cols">
          <section aria-label="Inputs">
            <h2>Inputs</h2>
            <dl className="cs-dl">{data.inputs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </section>
          <section aria-label="Figures">
            <h2>Figures</h2>
            <dl className="cs-dl" data-sheet-figures>{data.figures.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </section>
        </div>
        <p className="cs-verdict" data-sheet-verdict>{data.verdict}</p>
        {data.limit && <p className="cs-limit" data-sheet-limit>{data.limit}</p>}
        {data.confirm.length > 0 && <section aria-label="A person must confirm"><h2>A person must confirm</h2><ul className="cs-confirm">{data.confirm.map((x) => <li key={x}>{x}</li>)}</ul></section>}
        <p className="cs-scope">{SCOPE_LINE}</p>
        <div className="cs-actions no-print">
          <button type="button" className="go2" onClick={() => window.print()}><span>Print</span></button>
          <CopySummary underReview={true} />
          <CopyLink />
          <button type="button" className="tb" onClick={onBack}>Back to the design</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
