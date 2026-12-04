// Pillar 3, item 1: undo and redo of the user's inputs. The history holds snapshots of what the user
// gave (plot, front side, widths, use, sizes, marked roads and answers), never engine output: a restored
// snapshot is computed again like any other input.
import { useStore, type AppState } from './store'
import type { LngLat } from './localFrame'

/** Changes to the same inputs closer together than this are one step (typing "12", dragging a corner). */
export const MERGE_MS = 800

/** Design step 2: a press on the plot until its release is one gesture; all its changes are one step. */
let gestureId = 0
let gestureOn = false
/** Design step 3: a change the app makes on its own (the map's road side picked by default) is not a user step. */
let quiet = false
export function quietly(fn: () => void) { quiet = true; try { fn() } finally { quiet = false } }
export const isQuiet = () => quiet
let gestureEndAt = -Infinity
export function setGesture(on: boolean) { if (on && !gestureOn) gestureId++; if (!on && gestureOn) gestureEndAt = Date.now(); gestureOn = on }

export class History<T> {
  past: T[] = []
  future: T[] = []
  private lastKeys = ''
  private lastAt = -Infinity
  private lastGesture = 0
  present: T
  private limit: number
  constructor(present: T, limit = 100) { this.present = present; this.limit = limit }

  get canUndo() { return this.past.length > 0 }
  get canRedo() { return this.future.length > 0 }

  /** A new present. `keys` names what changed; the same keys again within MERGE_MS amend the last step. */
  commit(next: T, keys: string, now: number, gesture = 0) {
    const sameGesture = gesture !== 0 && gesture === this.lastGesture
    if (this.past.length && keys === this.lastKeys && (sameGesture || now - this.lastAt < MERGE_MS)) this.present = next
    else {
      this.past.push(this.present)
      if (this.past.length > this.limit) this.past.shift()
      this.present = next
    }
    this.future = []
    this.lastKeys = keys
    this.lastAt = now
    this.lastGesture = gesture
  }
  /** Replace the present without making a step (a change the map made, not the user). */
  amend(next: T) { this.present = next }
  undo(): T | null {
    if (!this.past.length) return null
    this.future.unshift(this.present)
    this.present = this.past.pop()!
    this.lastKeys = ''
    return this.present
  }
  redo(): T | null {
    if (!this.future.length) return null
    this.past.push(this.present)
    this.present = this.future.shift()!
    this.lastKeys = ''
    return this.present
  }
  /** Step back and forget the present (no redo): Esc while a new plot is being drawn. */
  back(): T | null {
    if (!this.past.length) return null
    this.present = this.past.pop()!
    this.lastKeys = ''
    return this.present
  }
}

// V1 and V2 (3 Dec): each answer is held with the corners stored when it was given (clearedFor[e].at,
// sideRoads[].at, roadThroughAt, frontWidthFor), so a restored answer is compared with where it was given.
export type Inputs = Pick<AppState,
  'plotRing' | 'frontEdge' | 'frontWidth' | 'frontWidthFor' | 'widthToConfirm' | 'sideRoads' | 'clearedEdges' | 'clearedFor' |
  'roadThroughConfirmed' | 'roadThroughConfirmedFor' | 'roadThroughAt' | 'use' | 'avgFlatSize' | 'floorHeight' | 'overrun'>

const KEYS: (keyof Inputs)[] = ['plotRing', 'frontEdge', 'frontWidth', 'frontWidthFor', 'widthToConfirm', 'sideRoads', 'clearedEdges', 'clearedFor',
  'roadThroughConfirmed', 'roadThroughConfirmedFor', 'roadThroughAt', 'use', 'avgFlatSize', 'floorHeight', 'overrun']

export function pickInputs(s: AppState): Inputs {
  return Object.fromEntries(KEYS.map((k) => [k, s[k]])) as unknown as Inputs
}
/** Inputs whose value changed (by reference: the store replaces what it changes). */
export function changedKeys(a: Inputs, b: Inputs): string[] {
  return KEYS.filter((k) => a[k] !== b[k])
}

export interface Restored { plotChanged: boolean; ring: LngLat[] | null }

export interface HistoryControl {
  undo(): Restored | null
  redo(): Restored | null
  back(): Restored | null
  canUndo(): boolean
  canRedo(): boolean
  /** Called after every step, undo or redo (for the buttons). */
  onChange(fn: () => void): () => void
  dispose(): void
}

/** Records the store's inputs, one step per user action (all calls in one tick are one step). */
export function connectHistory(): HistoryControl {
  const h = new History<Inputs>(pickInputs(useStore.getState()))
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((f) => f())
  let pending = false
  let restoring = false
  // A new plot (drawn, cleared, an example) is always a step of its own, never merged with the last.
  let plotSeq = useStore.getState().plotSeq

  const unsub = useStore.subscribe((s, p) => {
    if (restoring) return
    const now = pickInputs(s)
    if (!changedKeys(h.present, now).length) return
    // The map's own updates (roads found near the plot) can drop a stale answer: not a user step.
    const fromMap = (s.mapRoadEdges !== p.mapRoadEdges || s.roadThrough !== p.roadThrough) && s.plotRing === p.plotRing
    // Design step 3: a change the app makes on its own (the road side picked by default) joins the present step.
    if ((fromMap || quiet) && !pending) { h.amend(now); return }
    if (pending) return
    pending = true
    queueMicrotask(() => {
      pending = false
      const st = useStore.getState()
      const next = pickInputs(st)
      const keys = changedKeys(h.present, next)
      if (!keys.length) return
      const fresh = st.plotSeq !== plotSeq ? `#new${st.plotSeq}` : ''
      plotSeq = st.plotSeq
      h.commit(next, keys.join() + fresh, Date.now(), gestureOn || Date.now() - gestureEndAt < MERGE_MS ? gestureId : 0)
      notify()
    })
  })

  const apply = (snap: Inputs | null): Restored | null => {
    if (!snap) return null
    const plotChanged = snap.plotRing !== useStore.getState().plotRing
    restoring = true
    try { useStore.getState().restoreInputs(snap) } finally { restoring = false }
    notify()
    return { plotChanged, ring: snap.plotRing }
  }

  return {
    undo: () => apply(h.undo()),
    redo: () => apply(h.redo()),
    back: () => apply(h.back()),
    canUndo: () => h.canUndo,
    canRedo: () => h.canRedo,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    dispose() { unsub(); listeners.clear() },
  }
}
