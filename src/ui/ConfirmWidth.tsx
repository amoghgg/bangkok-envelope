// Ruling V2 (3 Dec): the front width is tied to the road it was entered for. After the front side moves
// over 1 m (or the mapped road there changes) the number is kept but asked again; nothing is computed
// until it is answered.
import { metreText } from './text'

export function ConfirmWidth({ width, side, onYes, onChange }: { width: number; side: string; onYes: () => void; onChange: () => void }) {
  return (
    <div className="warn alert" role="alert">
      <span className="ic" aria-hidden>!</span>
      <div>
        Is the road along {side} still {metreText(String(width))} m wide? The plot moved since the width was entered; nothing is computed until you answer.
        <div className="actions">
          <button type="button" className="btn small" onClick={onYes}>Yes</button>
          <button type="button" className="btn small" onClick={onChange}>Change</button>
        </div>
      </div>
    </div>
  )
}
