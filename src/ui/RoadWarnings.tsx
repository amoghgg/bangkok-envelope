// Decision 1: edges the map shows a road along that the user has neither marked
// as a road nor cleared. Each blocks a height-check pass until answered.
export function RoadWarnings({ edges, onMark, onClear, name }: { edges: number[]; onMark: (e: number) => void; onClear: (e: number) => void; name?: (e: number) => string }) {
  if (edges.length === 0) return null
  const side = name ?? ((e: number) => `edge ${e + 1}`)
  return (
    <>
      {edges.map((e) => (
        <div key={e} className="warn note" role="alert">
          <span className="ic" aria-hidden>!</span>
          <div>
            The map shows a road along {side(e)} (dashed amber). The height check needs review until you mark it as a road or confirm it is not a public road.
            <div className="actions">
              <button type="button" className="btn small" onClick={() => onMark(e)}>Mark as road</button>
              <button type="button" className="btn small" onClick={() => onClear(e)}>Not a public road</button>
            </div>
          </div>
        </div>
      ))}
    </>
  )
}
