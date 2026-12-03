/// <reference lib="webworker" />
// Engine worker (docs/LLD.md §5): { type: 'compute', requestId, input } in,
// { type: 'result', requestId, output } out. Mesh arrays go as transferables.
// The main thread drops any result whose requestId is not the latest sent.
import { compute, computeLimit } from './engine'
import type { FromWorker, ToWorker } from '../state/engineClient'

const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data
  if (msg?.type !== 'compute') return
  try {
    // Ruling V3/V4: the result first, then the limit (each rule relaxed alone), so the screen is never
    // blocked by the extra searches. A newer request makes the main thread drop the late limit.
    const later = !msg.input.meshOnly
    const output = { ...compute({ ...msg.input, limits: later ? 'later' : 'now' }), requestId: msg.requestId }
    const reply: FromWorker = { type: 'result', requestId: msg.requestId, output }
    const transfer = output.mesh ? [output.mesh.positions.buffer, output.mesh.indices.buffer] : []
    const pending = output.limitPending
    ctx.postMessage(reply, transfer)
    if (pending) {
      const { limit, binding } = computeLimit(msg.input)
      const lim: FromWorker = { type: 'limit', requestId: msg.requestId, limit, binding }
      ctx.postMessage(lim)
    }
  } catch (e) {
    const reply: FromWorker = { type: 'error', requestId: msg.requestId, message: e instanceof Error ? e.message : String(e) }
    ctx.postMessage(reply)
  }
}
