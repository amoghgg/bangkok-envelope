// Group C7 (3 Dec): a side just marked as a road asks for its width where the warning was.
// Until a width is given the height check needs review (the store keeps it pending).
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

export function PendingRoads({ pending, onWidth }: { pending: { edge: number; label: string }[]; onWidth: (edge: number, w: number | null) => void }) {
  return (
    <>
      {pending.map(({ edge, label }, i) => (
        <div key={edge} className="warn note" role="status">
          <span className="ic" aria-hidden>!</span>
          <div>
            <label htmlFor={`pending-rw-${edge}`}>{cap(label)} is marked as a road. Enter its right-of-way width; the height check needs review until you do.</label>
            <div className="actions">
              <span className="input"><input id={`pending-rw-${edge}`} type="number" min={0} step={0.1} placeholder="width" autoFocus={i === 0}
                onKeyDown={(e) => { if (e.key === 'Enter') { const v = Number((e.target as HTMLInputElement).value); onWidth(edge, v > 0 ? v : null) } }}
                onBlur={(e) => { const v = Number(e.target.value); if (e.target.value !== '' && v > 0) onWidth(edge, v) }} /><span className="unit">m</span></span>
            </div>
          </div>
        </div>
      ))}
    </>
  )
}
