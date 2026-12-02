/// <reference lib="webworker" />
// Engine worker (docs/LLD.md §5): { type: 'compute', requestId, input } in,
// { type: 'result', requestId, output } out. Mesh arrays go as transferables.
// The main thread drops any result whose requestId is not the latest sent.
import { compute } from './engine'
import type { FromWorker, ToWorker } from '../state/engineClient'

const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data
  if (msg?.type !== 'compute') return
  try {
    const output = { ...compute(msg.input), requestId: msg.requestId }
    const reply: FromWorker = { type: 'result', requestId: msg.requestId, output }
    const transfer = output.mesh ? [output.mesh.positions.buffer, output.mesh.indices.buffer] : []
    ctx.postMessage(reply, transfer)
  } catch (e) {
    const reply: FromWorker = { type: 'error', requestId: msg.requestId, message: e instanceof Error ? e.message : String(e) }
    ctx.postMessage(reply)
  }
}
