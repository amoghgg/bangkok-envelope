// Decision 1: edges the map shows a road along that the user has neither marked
// as a road nor cleared. Each blocks a height-check pass until answered.
export function RoadWarnings({ edges, onMark, onClear }: { edges: number[]; onMark: (e: number) => void; onClear: (e: number) => void }) {
  if (edges.length === 0) return null
  return (
    <div role="alert" style={{ color: '#8a5a00', marginTop: 6 }}>
      {edges.map((e) => (
        <p key={e} style={{ margin: '0 0 4px' }}>
          The map shows a road along edge {e + 1} (dashed amber). The height check needs review until you mark it as a road or confirm it is not a public road.{' '}
          <button type="button" onClick={() => onMark(e)}>Mark as road</button>{' '}
          <button type="button" onClick={() => onClear(e)}>Not a public road</button>
        </p>
      ))}
    </div>
  )
}
