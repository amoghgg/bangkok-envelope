// Worker client with a request counter (docs/LLD.md section 5).
//
// Types come from Agent 1's contract, src/engine/types.ts.
import type { Input } from '../engine/types'
import type { EngineResult } from '../engine/engine'
export type { Pt, Ring, Use, RuleId, Regime, DesignClass, Check, Design, AppliedRule, Road as EngineRoad } from '../engine/types'

export type EngineInput = Input
/** What the worker sends: Output plus the engine's extras (rejected, disqualified, assumptionDrops). */
export type EngineOutput = EngineResult

export type ToWorker = { type: 'compute'; requestId: number; input: EngineInput }
export type FromWorker =
  | { type: 'result'; requestId: number; output: EngineOutput }
  | { type: 'error'; requestId: number; message: string }
  /** Ruling V3/V4: the limit, sent after the result for the same request. */
  | { type: 'limit'; requestId: number; limit: EngineOutput['limit']; binding: EngineOutput['capacity']['binding'] | null }

/** The slice of Worker the client uses; lets tests pass a fake. */
export interface WorkerLike {
  onmessage: ((ev: MessageEvent) => void) | null
  postMessage(msg: unknown): void
  terminate(): void
}

export interface EngineClient {
  /** Posts a compute; returns its requestId. */
  compute(input: EngineInput): number
  latest(): number
  dispose(): void
}

export function createEngineClient(
  worker: WorkerLike,
  onResult: (output: EngineOutput) => void,
  onError: (message: string, requestId: number) => void = () => {},
  onLimit: (requestId: number, limit: EngineOutput['limit'], binding: EngineOutput['capacity']['binding'] | null) => void = () => {},
  /** B.4: makes a fresh worker. Given, a request sent while the worker is busy ends it and starts anew. */
  restart?: () => WorkerLike,
): EngineClient {
  let counter = 0
  // Busy from a compute until its result (when no limit follows), its limit, or its error.
  let busy = false
  const listen = (w: WorkerLike) => {
    w.onmessage = (ev: MessageEvent) => {
      const msg = ev.data as FromWorker
      if (!msg || msg.requestId !== counter) return // stale: a newer request was sent
      if (msg.type === 'result') { if (!msg.output.limitPending) busy = false; onResult({ ...msg.output, requestId: msg.requestId }) }
      else if (msg.type === 'error') { busy = false; onError(msg.message, msg.requestId) }
      else if (msg.type === 'limit') { busy = false; onLimit(msg.requestId, msg.limit, msg.binding) }
    }
  }
  listen(worker)
  return {
    compute(input) {
      counter += 1
      if (busy && restart) {
        worker.onmessage = null
        worker.terminate()
        worker = restart()
        listen(worker)
      }
      busy = true
      const m: ToWorker = { type: 'compute', requestId: counter, input }
      worker.postMessage(m)
      return counter
    },
    latest: () => counter,
    dispose: () => worker.terminate(),
  }
}
