// Amogh's 14:00 list (4 Dec): what the brief requires, back on the page. A sheet on the left, opened from the
// result card or the toolbar: all checks for the shown design (grouped, with status, values, clause and the
// legends), the rule switches, Method and limits (with the evidence fold and every rule that applies), the
// worked examples, How to use and Copy summary. Existing components; display only.
import { useEffect, useMemo, useState } from 'react'
import { useStore, buildInput } from '../state/store'
import { ChecksList } from './Checks'
import { RuleCards } from './Result'
import { ShapeSteps } from './ShapeSteps'
import { MethodAndLimits } from './Method'
import { CopySummary } from './CopySummary'
import { CopyLink } from './LinkSync'
import { HowToUse } from './HowToUse'
import { PRESETS, type Preset } from '../state/presets'
import { pretty } from './text'

export type DetailsSection = 'checks' | 'switches' | 'method' | 'rules' | 'more'

/** Amogh (4 Dec, 19:15): five tabs instead of one long scroll; only the tab's content scrolls. */
export const DETAIL_TABS: { key: Exclude<DetailsSection, 'more'> | 'examples'; label: string }[] = [
  { key: 'checks', label: 'Checks' },
  { key: 'rules', label: 'Rules' },
  { key: 'switches', label: 'Try the rules' },
  { key: 'method', label: 'Method' },
  { key: 'examples', label: 'Examples' },
]
type Tab = (typeof DETAIL_TABS)[number]['key']
export const tabFor = (s: DetailsSection): Tab => (s === 'more' ? 'examples' : s)

export function Details({ section, onClose, onExample, underReview }: { section: DetailsSection; onClose(): void; onExample(p: Preset): void; underReview: boolean }) {
  const output = useStore((s) => s.output)
  const shown = useStore((s) => s.shownDesign)
  const design = output?.designs.find((d) => d.id === shown) ?? output?.designs[0]
  const input = useMemo(() => (output ? buildInput(useStore.getState()) : null), [output?.requestId]) // eslint-disable-line react-hooks/exhaustive-deps
  const [tab, setTab] = useState<Tab>(tabFor(section))
  useEffect(() => { setTab(tabFor(section)) }, [section])
  // Every tab stays mounted (hidden when not chosen), so the rule switches keep their state across tabs.
  const pane = (k: Tab) => ({ role: 'tabpanel', id: `dt-${k}`, 'aria-labelledby': `dtt-${k}`, hidden: tab !== k, 'data-sec': k === 'examples' ? 'more' : k })
  return (
    <aside id="details" className="solid" aria-label="Details" data-details>
      <div className="dt-head"><span>Details{design ? ` · Design ${design.id}` : ''}</span><button type="button" className="tb" onClick={onClose}>Close</button></div>
      <div className="dt-tabs" role="tablist" aria-label="Details">
        {DETAIL_TABS.map((x, i) => (
          <button key={x.key} type="button" role="tab" id={`dtt-${x.key}`} aria-selected={tab === x.key} aria-controls={`dt-${x.key}`} tabIndex={tab === x.key ? 0 : -1}
            className={tab === x.key ? 'on' : undefined} onClick={() => setTab(x.key)}
            onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = DETAIL_TABS[(i + d + DETAIL_TABS.length) % DETAIL_TABS.length].key; setTab(n); document.getElementById(`dtt-${n}`)?.focus() } }}>{x.label}</button>
        ))}
      </div>
      <div className="dt-body">
        <div {...pane('checks')}>
          {design ? <ChecksList checks={design.checks} onPreview={(row) => window.dispatchEvent(new CustomEvent('preview-row', { detail: row }))} /> : <p className="small">No design for this plot, so no checks to list.</p>}
        </div>
        <div {...pane('rules')}>
          {output ? <><p className="small muted">{output.rules.length} rules apply to this plot.</p><RuleCards rules={output.rules} /></> : <p className="small">No plot yet.</p>}
        </div>
        <div {...pane('switches')}>
          {output && output.designs.length > 0 && input ? <ShapeSteps input={input} regime={(design ?? output.designs[0]).regime} /> : <p className="small">No design for this plot, so no rules to switch.</p>}
        </div>
        <div {...pane('method')}><MethodAndLimits output={output} design={design} brief /></div>
        <div {...pane('examples')}>
          <h2 className="dt-h">Worked examples</h2>
          <div className="dt-ex">{PRESETS.map((p) => <button key={p.id} type="button" className="tb" onClick={() => onExample(p)}>{pretty(p.title)}</button>)}</div>
          <h2 className="dt-h" style={{ marginTop: 16 }}>Help and sharing</h2>
          <div className="dt-ex"><HowToUse /></div>
          <CopyLink />
          <CopySummary underReview={underReview} />
        </div>
      </div>
    </aside>
  )
}
