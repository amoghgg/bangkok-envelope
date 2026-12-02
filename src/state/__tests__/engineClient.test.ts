import { describe, expect, it } from 'vitest'
import { createEngineClient, type WorkerLike } from '../engineClient'
import type { EngineInput, EngineOutput } from '../engineClient'

function fakeWorker() {
  const sent: { requestId: number }[] = []
  const w: WorkerLike & { sent: typeof sent; reply: (id: number) => void } = {
    onmessage: null,
    sent,
    postMessage(msg: { requestId: number }) {
      sent.push(msg)
    },
    terminate() {},
    reply(id: number) {
      const output = { requestId: id } as unknown as EngineOutput
      w.onmessage?.({ data: { type: 'result', requestId: id, output } } as MessageEvent)
    },
  }
  return w
}

const input = {} as EngineInput

describe('engine client', () => {
  it('numbers requests and delivers only the latest result', () => {
    const w = fakeWorker()
    const got: number[] = []
    const client = createEngineClient(w, (out) => got.push(out.requestId))
    const a = client.compute(input)
    const b = client.compute(input)
    expect(b).toBe(a + 1)
    w.reply(a) // stale: dropped
    w.reply(b)
    expect(got).toEqual([b])
  })
  it('drops a result that arrives after a newer request was sent', () => {
    const w = fakeWorker()
    const got: number[] = []
    const client = createEngineClient(w, (out) => got.push(out.requestId))
    const a = client.compute(input)
    w.reply(a)
    const b = client.compute(input)
    w.reply(a)
    w.reply(b)
    expect(got).toEqual([a, b])
  })
})
