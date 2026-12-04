// Pillar 3, item 3: the first-run strip's steps and whether it is still to be shown (localStorage).
export const FIRST_RUN_STEPS = [
  'Pick an example or draw your plot',
  'Click the side on the road and enter its width',
  'Read the limit and the two designs',
] as const

const KEY = 'envelope.firstRunDismissed'
type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void }

/** Shown until dismissed. Storage that throws (blocked, private mode) counts as a first visit. */
export function firstRunShown(s: Store | null): boolean {
  try { return s?.getItem(KEY) !== '1' } catch { return true }
}
export function dismissFirstRun(s: Store | null): void {
  try { s?.setItem(KEY, '1') } catch { /* not remembered; hidden for this visit only */ }
}
export function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}
