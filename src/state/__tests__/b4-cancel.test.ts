// B.4 (ruling 4 Dec): a newer plot or answer cancels the older work. The worker runs one job at a time,
// so a newer request sent while it is busy (with the result, or with the limit after it) would wait
// behind the old job; the client ends that worker and posts the newer request to a fresh one.
import { describe, expect, it } from 'vitest'
import { createEngineClient, type WorkerLike, type EngineInput, type EngineOutput } from '../engineClient'

function fake(name: string, log: string[]) {
  const w: WorkerLike & { reply: (id: number, pending?: boolean) => void; limit: (id: number) => void } = {
    onmessage: null,
    postMessage(m: { requestId: number }) { log.push(`${name} got ${m.requestId}`) },
    terminate() { log.push(`${name} ended`) },
    reply(id, pending = false) { w.onmessage?.({ data: { type: 'result', requestId: id, output: { requestId: id, limitPending: pending } as unknown as EngineOutput } } as MessageEvent) },
    limit(id) { w.onmessage?.({ data: { type: 'limit', requestId: id, limit: null, binding: null } } as MessageEvent) },
  }
  return w
}
const input = {} as EngineInput

describe('B.4: a newer request cancels the older work', () => {
  it('a request sent while the worker is still computing ends that worker and goes to a new one', () => {
    const log: string[] = []
    const workers = [fake('w1', log)]
    const client = createEngineClient(workers[0], () => {}, () => {}, () => {}, () => { const w = fake(`w${workers.length + 1}`, log); workers.push(w); return w })
    client.compute(input)
    client.compute(input)
    expect(log).toEqual(['w1 got 1', 'w1 ended', 'w2 got 2'])
  })
  it('a request sent while the limit is still being worked out also restarts the worker', () => {
    const log: string[] = []
    const workers = [fake('w1', log)]
    const client = createEngineClient(workers[0], () => {}, () => {}, () => {}, () => { const w = fake(`w${workers.length + 1}`, log); workers.push(w); return w })
    client.compute(input)
    workers[0].reply(1, true) // the result is in; the limit is still being worked out
    client.compute(input)
    expect(log).toEqual(['w1 got 1', 'w1 ended', 'w2 got 2'])
  })
  it('an idle worker is reused', () => {
    const log: string[] = []
    const w1 = fake('w1', log)
    const client = createEngineClient(w1, () => {}, () => {}, () => {}, () => fake('w2', log))
    client.compute(input)
    w1.reply(1, true)
    w1.limit(1)
    client.compute(input)
    expect(log).toEqual(['w1 got 1', 'w1 got 2'])
  })
})
