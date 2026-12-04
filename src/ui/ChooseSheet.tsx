// Amogh (4 Dec, 20:00): "Choose this design" opens a one-screen summary sheet for the design selected (A or B):
// title, street and date; the inputs; the figures through the same formatter as the result card; the verdict and, in
// the clear case only, the limit sentence (the page's condition); what a person must confirm; the scope line; Print,
// Copy summary, Copy link and Back. Print prints only the sheet, on one A4 page.
// 4 Dec 20:40: the sheet shows the building's actual layout (a plan drawn from the engine's shapes, not a map
// snapshot), with Save as JPG and the coordinates as CSV or GeoJSON.
import { useEffect, useMemo } from 'react'
import { useStore } from '../state/store'
import { planGeometry, planSvg, coordinatesCsv, coordinatesGeoJSON } from './layoutPlan'
import { wrapValue } from './ux3'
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

function download(name: string, blob: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The JPG: the plan beside the title, inputs and figures, on one landscape page (1600 × 1000). */
async function saveJpg(data: SheetData, plan: string, name: string) {
  const W = 1600, H = 1000, font = 'Inter, Arial, sans-serif'
  // Label left, value right; a long value (the road) goes on its own lines under its label (4 Dec 21:40: it ran
  // over the labels).
  let y = 200
  const rows: string[] = []
  for (const row of [...data.inputs, null, ...data.figures]) {
    if (!row) { y += 24; continue }
    const [k, v] = row
    rows.push(`<text x="1000" y="${y}" font-family="${font}" font-size="22" fill="#525150">${esc(k)}</text>`)
    if (v.length <= 22) rows.push(`<text x="1540" y="${y}" text-anchor="end" font-family="${font}" font-size="22" fill="#1C1B1A">${esc(v)}</text>`)
    else for (const l of wrapValue(v, 40)) { y += 30; rows.push(`<text x="1000" y="${y}" font-family="${font}" font-size="21" fill="#1C1B1A">${esc(l)}</text>`) }
    y += 40
  }
  const text = rows.join('')
  const inner = plan.replace(/^<svg [^>]*>/, '').replace(/<\/svg>$/, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#FEFEFE"/>`
    + `<text x="60" y="86" font-family="Georgia, serif" font-size="44" fill="#1C1B1A">${esc(data.title)}</text>`
    + `<text x="60" y="126" font-family="${font}" font-size="22" fill="#525150">${esc([data.street, new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(' · '))}</text>`
    + `<svg x="40" y="160" width="900" height="780" viewBox="0 0 320 300">${inner}</svg>${text}`
    + `<text x="1000" y="${y + 20}" font-family="${font}" font-size="20" font-weight="600" fill="#1C1B1A">${esc(data.verdict)}</text>`
    + `<text x="60" y="970" font-family="${font}" font-size="18" fill="#525150">${esc(SCOPE_LINE)}</text></svg>`
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await img.decode()
  const c = document.createElement('canvas'); c.width = W; c.height = H
  c.getContext('2d')!.drawImage(img, 0, 0)
  c.toBlob((b) => { if (b) download(name, b) }, 'image/jpeg', 0.92)
}

export function ChooseSheet({ data, design, onBack }: { data: SheetData; design: Design; onBack(): void }) {
  const st = useStore.getState()
  const plan = useMemo(() => { const g = planGeometry(st, design); return g ? planSvg(g, { w: 320, h: 300 }) : null }, [st, design])
  const base = `buildable-bangkok-design-${design.id}`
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
          {plan && <figure className="cs-plan" data-sheet-plan aria-label="Plan of the plot and the building, north up, to scale">
            <div dangerouslySetInnerHTML={{ __html: plan }} />
            <figcaption>Plan, north up · blue: the ground floor, dashed white: the top floor, dashed green: where the rules let it stand. <span className="cs-coords no-print">Save: <button type="button" className="linkish" onClick={() => download(`${base}-coordinates.csv`, new Blob([coordinatesCsv(st, design)], { type: 'text/csv' }))}>Coordinates (CSV)</button> · <button type="button" className="linkish" onClick={() => download(`${base}.geojson`, new Blob([coordinatesGeoJSON(st, design)], { type: 'application/geo+json' }))}>GeoJSON</button></span></figcaption>
          </figure>}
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
          {plan && <button type="button" className="tb" onClick={() => { void saveJpg(data, plan, `${base}.jpg`) }}>Save as JPG</button>}
          <CopySummary underReview={true} />
          <CopyLink />
          <button type="button" className="tb" onClick={onBack}>Back to the design</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
