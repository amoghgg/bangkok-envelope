// Amogh (4 Dec, 21:40): "everytime somebody tries to refresh, throw them an error that all progress will be lost. do
// the same with back buttons." With a plot on the page, a refresh or closing the tab gets the browser's own "leave
// this page?" question (browsers do not let a page write that text), and Back asks in the page first.
import { useEffect, useState } from 'react'
import { useStore } from '../state/store'

let leaving = false

export function LeaveGuard() {
  const has = useStore((s) => !!s.plotRing)
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!has) return
    const unload = (e: BeforeUnloadEvent) => { if (leaving) return; e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', unload)
    // Back: one extra entry, so Back stays on the page and asks.
    if (!history.state?.guard) history.pushState({ ...(history.state ?? {}), guard: true }, '')
    const pop = () => { if (useStore.getState().plotRing) { history.pushState({ guard: true }, ''); setAsking(true) } }
    window.addEventListener('popstate', pop)
    return () => { window.removeEventListener('beforeunload', unload); window.removeEventListener('popstate', pop) }
  }, [has])
  if (!asking) return null
  const leave = () => { leaving = true; setAsking(false); history.go(-2) }
  return (
    <div id="leave" role="alertdialog" aria-modal="true" aria-labelledby="leave-t">
      <div className="glass leave-card">
        <h2 id="leave-t">Leave this page?</h2>
        <p>All progress will be lost: the plot, the road and the designs.</p>
        <div className="actions">
          <button type="button" className="go2" autoFocus onClick={() => setAsking(false)}><span>Stay</span></button>
          <button type="button" className="tb" onClick={leave}>Leave</button>
        </div>
      </div>
    </div>
  )
}
