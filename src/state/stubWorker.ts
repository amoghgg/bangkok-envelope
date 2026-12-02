/// <reference lib="webworker" />
// STUB ENGINE WORKER. Agent 5 replaces this with src/engine/worker.ts
// (then set ENGINE_IS_STUB = false and change the Worker URL in
// src/state/store.ts connectEngine()).
//
// It deliberately returns NO designs, NO checks and NO footprint. An earlier
// version echoed fixtures/output.caseA.json re-anchored at the drawn plot:
// that drew a building that ignored the plot's shape and listed green passes
// for rules that were never evaluated (AI-MISSES 36).
import type { FromWorker, ToWorker, EngineOutput } from './engineClient'
import { toLocal, type LngLat } from './localFrame'

const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data
  if (msg?.type !== 'compute') return
  try {
    const open = msg.input.plot.coordinates[0].slice(0, -1) as LngLat[]
    const output: EngineOutput = {
      rules: [],
      footprint: null,
      mesh: null,
      capacity: { byEnvelope: 0, byFar: 0, byClass: null, binding: 'envelope' },
      designs: [],
      origin: toLocal(open).origin,
      error: null,
      requestId: msg.requestId,
    }
    const reply: FromWorker = { type: 'result', requestId: msg.requestId, output }
    ctx.postMessage(reply)
  } catch (e) {
    const reply: FromWorker = { type: 'error', requestId: msg.requestId, message: String(e) }
    ctx.postMessage(reply)
  }
}
