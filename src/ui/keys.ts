// Pillar 3: one Esc for the whole page. Each open thing registers a handler with a priority; Esc runs
// the highest-priority one that says it acted (an open panel, then a drawing in progress, then the strip).
type Handler = { prio: number; fn: () => boolean }
const handlers = new Set<Handler>()
let listening = false

function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented) return
  for (const h of [...handlers].sort((a, b) => b.prio - a.prio)) {
    if (h.fn()) { e.preventDefault(); return }
  }
}

export const ESC = { panel: 30, drawing: 20, strip: 10 } as const

export function onEscape(prio: number, fn: () => boolean): () => void {
  if (!listening && typeof window !== 'undefined') { window.addEventListener('keydown', onKey); listening = true }
  const h = { prio, fn }
  handlers.add(h)
  return () => { handlers.delete(h) }
}

/** True when the key press is meant for a text field, so page shortcuts leave it alone. */
export function inTextField(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null
  if (!el || !el.tagName) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}
