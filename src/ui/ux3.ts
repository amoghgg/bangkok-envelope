// Amogh (4 Dec, 21:40): small rules behind the warnings, the fresh start on a refresh and the JPG's wrapping.

/** One warning at a time (they stacked on top of each other): the zone first, then a road through the plot, then a
 *  system problem. A closed warning stays closed for that same message. */
export function warningToShow(w: { zone: string | null; road: string | null; alert: string | null }, closed: Set<string>): { key: string; kind: 'zone' | 'road' | 'alert' } | null {
  for (const kind of ['zone', 'road', 'alert'] as const) {
    const m = w[kind]
    if (m && !closed.has(`${kind}:${m}`)) return { key: `${kind}:${m}`, kind }
  }
  return null
}

/** How this page was opened: 'reload' after a refresh. */
export function navType(): string {
  try { return (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? 'navigate' } catch { return 'navigate' }
}

/** A refresh starts clean, at the draw guide: no saved plot, no opening. */
export function startsFresh(type: string): boolean {
  return type === 'reload'
}

/** Breaks a value into lines of at most n characters, on spaces (a single longer word stays whole). */
export function wrapValue(v: string, n: number): string[] {
  const out: string[] = []
  let line = ''
  for (const w of v.split(' ')) {
    if (line && (line + ' ' + w).length > n) { out.push(line); line = w } else line = line ? `${line} ${w}` : w
  }
  if (line) out.push(line)
  return out
}
