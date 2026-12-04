// Amogh's 14:00 list (4 Dec): what the brief requires, back on the page. A sheet on the left, opened from the
// result card or the toolbar: all checks for the shown design (grouped, with status, values, clause and the
// legends), the rule switches, Method and limits (with the evidence fold and every rule that applies), the
// worked examples, How to use and Copy summary. Existing components; display only.
import { useEffect, useMemo, useRef } from 'react'
import { useStore, buildInput } from '../state/store'
import { ChecksList, STATUS } from './Checks'
import { ShapeSteps } from './ShapeSteps'
import { MethodAndLimits } from './Method'
import { CopySummary } from './CopySummary'
import { CopyLink } from './LinkSync'
import { HowToUse } from './HowToUse'
import { PRESETS, type Preset } from '../state/presets'
import { pretty } from './text'

export type DetailsSection = 'checks' | 'switches' | 'method' | 'rules' | 'more'

export function Details({ section, onClose, onExample, underReview }: { section: DetailsSection; onClose(): void; onExample(p: Preset): void; underReview: boolean }) {
  const output = useStore((s) => s.output)
  const shown = useStore((s) => s.shownDesign)
  const design = output?.designs.find((d) => d.id === shown) ?? output?.designs[0]
  const input = useMemo(() => (output ? buildInput(useStore.getState()) : null), [output?.requestId]) // eslint-disable-line react-hooks/exhaustive-deps
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current?.querySelector(`[data-sec="${section === 'rules' ? 'method' : section}"]`)
    el?.scrollIntoView({ block: 'start' })
    if (section === 'rules') box.current?.querySelector<HTMLDetailsElement>('[data-sec="method"] details:last-of-type')?.setAttribute('open', '')
  }, [section])
  return (
    <aside id="details" className="glass" aria-label="Details" data-details ref={box}>
      <div className="dt-head"><span>Details{design ? ` · Design ${design.id}` : ''}</span><button type="button" className="tb" onClick={onClose}>Close</button></div>
      <div data-sec="checks">
        <h2 className="dt-h">All checks{design ? ` · Design ${design.id}` : ''}</h2>
        {design ? <>
          <p className="dt-legend">{(['pass', 'fail', 'manual', 'off'] as const).map((k) => <span key={k} className={`st-${k}`}>{STATUS[k].icon} {STATUS[k].word}</span>)}</p>
          <ChecksList checks={design.checks} />
        </> : <p className="small">No design for this plot, so no checks to list.</p>}
      </div>
      <div data-sec="switches">
        {output && output.designs.length > 0 && input && <ShapeSteps input={input} regime={output.designs[0].regime} />}
      </div>
      <div data-sec="method"><MethodAndLimits output={output} design={design} /></div>
      <div data-sec="more" className="section">
        <h2>Worked examples</h2>
        <div className="dt-ex">{PRESETS.map((p) => <button key={p.id} type="button" className="tb" onClick={() => onExample(p)}>{pretty(p.title)}</button>)}</div>
        <h2 style={{ marginTop: 16 }}>Help and sharing</h2>
        <div className="dt-ex"><HowToUse /></div>
        <CopyLink />
        <CopySummary underReview={underReview} />
      </div>
    </aside>
  )
}
