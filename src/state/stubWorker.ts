/// <reference lib="webworker" />
// STUB ENGINE WORKER. Agent 5 replaces this with src/engine/worker.ts
// (then change the Worker URL in src/state/store.ts connectEngine()).
// Same protocol as docs/LLD.md section 5. Returns fixtures/output.caseA.json
// if it exists, re-anchored at the drawn plot's origin (its rings are local
// metres, so only `origin` changes); otherwise a trivial Output: one floor =
// the plot polygon, 0 to 3 m.
import type { EngineInput, EngineOutput, FromWorker, OutputJson, ToWorker } from './engineClient'
import { toLocal, type LngLat } from './localFrame'
import { signedArea } from './geom'

// Eager glob: resolves to {} when the fixture file is absent, so the build
// does not depend on Agent 1 having written it yet.
const fixtures = import.meta.glob('../../fixtures/output.caseA.json', { eager: true, import: 'default' }) as Record<string, OutputJson>
const caseA: OutputJson | undefined = Object.values(fixtures)[0]

function fromFixture(f: OutputJson, origin: LngLat): Omit<EngineOutput, 'requestId'> {
  const c = structuredClone(f)
  return {
    ...c,
    origin,
    mesh: c.mesh ? { positions: new Float32Array(c.mesh.positions), indices: new Uint32Array(c.mesh.indices) } : null,
  }
}

function trivial(input: EngineInput): Omit<EngineOutput, 'requestId'> {
  const open = input.plot.coordinates[0].slice(0, -1) as LngLat[]
  const { ring, origin } = toLocal(open)
  const area = Math.abs(signedArea(ring))
  return {
    rules: [],
    footprint: ring,
    mesh: null,
    capacity: { byEnvelope: area, byFar: input.zone.far * area, byClass: null, binding: 'envelope' },
    designs: [
      {
        id: 'A',
        goal: 'STUB: the plot extruded 3 m. Not a design; no rules evaluated.',
        floors: [{ ring, z0: 0, z1: 3 }],
        regime: 'small',
        cls: { highRise: false, extraLarge: false },
        gfa: area,
        height: 3,
        openGround: 0,
        plantedGround: 0,
        parking: { spaces: 0, area: 0 },
        checks: [],
      },
    ],
    origin,
    error: null,
  }
}

const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data
  if (msg?.type !== 'compute') return
  try {
    const open = msg.input.plot.coordinates[0].slice(0, -1) as LngLat[]
    const body = caseA ? fromFixture(caseA, toLocal(open).origin) : trivial(msg.input)
    const output: EngineOutput = { ...body, requestId: msg.requestId }
    const reply: FromWorker = { type: 'result', requestId: msg.requestId, output }
    const transfer = output.mesh ? [output.mesh.positions.buffer, output.mesh.indices.buffer] : []
    ctx.postMessage(reply, transfer)
  } catch (e) {
    const reply: FromWorker = { type: 'error', requestId: msg.requestId, message: String(e) }
    ctx.postMessage(reply)
  }
}
