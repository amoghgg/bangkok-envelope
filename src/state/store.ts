// Single state store (docs/LLD.md section 6) and the worker wiring.
import { create } from 'zustand'
import { createEngineClient, type EngineInput, type EngineOutput, type EngineRoad, type RuleId, type Use } from './engineClient'
import { toLocal, type LngLat } from './localFrame'
import { zonesForPolygon } from '../data/zoning'
import { frontGroup, groupVertices } from './frontage'
import { nearestStationDistance } from '../data/stations'
import { parameterDefaults } from '../rules/schema'
import { paramsOf } from '../engine/formulas'

/** Metres from the plot to the nearest bundled station (CP2556 ข้อ 37), or null if unknown. */
function stationFor(ring: LngLat[] | null): number | null {
  if (!ring) return null
  const d = nearestStationDistance(ring, parameterDefaults.stationDistanceTo as 'nearestPlatform' | 'stationPoint')
  return Number.isFinite(d) ? d : null
}

/** LLD section 6: the engine's Road plus where the width came from. */
export interface Road extends EngineRoad {
  widthSource: 'estimated' | 'user'
}

export type Zone = EngineInput['zone']

// ย.10 (docs/RULES.md lines 9-11): FAR, OSR and planted share from rules.json.
// Placeholder until Agent 8's bundled zoning slice decides the zone.
// Review P1: the numbers are read from rules.json (getters), never typed here.
export const ZONE_Y10: Zone = {
  id: 'ย.10',
  get far() { return paramsOf('Z10-FAR').far as number },
  get osr() { return paramsOf('Z10-OSR').osrOfGfa as number },
  get plantedShare() { return paramsOf('Z10-PLANTED').plantedShareOfOsr as number },
}

/** Which zone the plot is in, or why it cannot be assessed. */
export function zoneFor(ring: LngLat[] | null): { zone: Zone | null; note: string | null } {
  if (!ring) return { zone: ZONE_Y10, note: null }
  const zones = zonesForPolygon(ring)
  if (zones.length === 0)
    return { zone: null, note: 'This plot is outside the demo area. Zoning is bundled only for Sukhumvit between Asok and Thonglor. Use "Go to demo area".' }
  if (zones.length > 1)
    return { zone: null, note: `This plot crosses a zone boundary (${zones.join(' and ')}). Draw it inside one zone.` }
  if (zones[0] !== ZONE_Y10.id)
    return { zone: null, note: `This plot is in zone ${zones[0]}. The tool assesses zone ย.10 only; its FAR and use rules differ. Move the plot into ย.10 (the sois east of Asok, for example Soi 39), or use "Go to demo area".` }
  return { zone: ZONE_Y10, note: null }
}

export interface AppState {
  /** GeoJSON polygon (closed once, as GeoJSON requires), counter-clockwise. */
  plot: GeoJSON.Polygon | null
  /** Same ring, open (no repeated closing point). Edge i = ring[i] -> ring[i+1]. */
  plotRing: LngLat[] | null
  frontEdge: number | null
  /** Near-collinear edges grouped with the clicked one (ring order). */
  frontEdges: number[]
  /** User-confirmed right-of-way width of the fronting road; null until confirmed. */
  frontWidth: number | null
  /** Decision 1: other plot edges the user marked as public roads; width null until confirmed. */
  sideRoads: { edge: number; width: number | null }[]
  /** Decision 1: edges the map tiles show a road near (set by the map). */
  mapRoadEdges: number[]
  /** Edges the user confirmed have no public road, despite the map. */
  clearedEdges: number[]
  roads: Road[]
  zone: Zone | null
  /** Why the plot cannot be assessed (outside the demo area, two zones, wrong zone). */
  zoneNote: string | null
  use: Use
  floorHeight: number
  overrun: number
  active: Partial<Record<RuleId, boolean>>
  /** Input.nearestStationM / units (types.ts ADDED fields); null = unknown, engine marks manual. */
  nearestStationM: number | null
  units: number | null
  /** Condo average flat size, m2 (block 3); null = not given, parking and EIA stay manual. */
  avgFlatSize: number | null
  output: EngineOutput | null
  shownDesign: 'A' | 'B' | 'none'
  status: 'idle' | 'computing' | 'error'
  /** One sentence shown when the drawn plot is rejected or the engine errors. */
  message: string | null

  setPlot(ring: LngLat[] | null): void
  setFrontEdge(i: number | null): void
  setFrontWidth(w: number | null): void
  addRoadEdge(i: number): void
  setRoadWidth(i: number, w: number | null): void
  removeRoadEdge(i: number): void
  setMapRoadEdges(edges: number[]): void
  clearRoadEdge(i: number): void
  /** What the next edge click does: choose the front, or mark another road edge. */
  pickMode: 'front' | 'road'
  setPickMode(m: 'front' | 'road'): void
  setUse(u: Use): void
  setAvgFlatSize(m2: number | null): void
  /** Draw the allowed-space solid. */
  showEnvelope: boolean
  setShowEnvelope(v: boolean): void
  /** Pillar 1c: the name of a mapped public road running through the plot ('' when unnamed). */
  roadThrough: string | null
  roadThroughConfirmed: boolean
  /** The sentence shown while a road through the plot blocks the result; null otherwise. */
  roadThroughNote: string | null
  setRoadThrough(name: string | null): void
  confirmRoadThroughNotPublic(): void
  /** Pillar 1c: the map was too far out to see small roads when the plot was checked. */
  roadCheckPending: boolean
  setRoadCheckPending(v: boolean): void
  /** Group A3: why the designs are hidden ("the height line" switched off, or the replay), null when shown. */
  designsHidden: string | null
  setDesignsHidden(why: string | null): void
  /** Moment 1: the allowed space of one shape step, shown instead of the result's while set. */
  stepMesh: { positions: Float32Array; indices: Uint32Array } | null
  setStepMesh(m: { positions: Float32Array; indices: Uint32Array } | null): void
  /** Moment 1: bumped when a preset loads, so the steps replay. */
  replaySeq: number
  requestReplay(): void
  setFloorHeight(h: number): void
  setOverrun(h: number): void
  setShownDesign(d: 'A' | 'B' | 'none'): void
  setMessage(m: string | null): void
}

function groupFor(ring: LngLat[] | null, edge: number | null): number[] {
  if (!ring || edge === null) return []
  return frontGroup(toLocal(ring).ring, edge)
}

/** A road along the edge group `group`: centreline half the width outside the group's chord. */
function roadAlong(m: [number, number][], group: number[], width: number, fronting: boolean): Road {
  // The chord (first vertex to last) is the road's near boundary; the engine
  // wants the CENTRELINE (types.ts Road.line), so move it out by half the width.
  const vs = groupVertices(group, m.length)
  const p = m[vs[0]]
  const q = m[vs[vs.length - 1]]
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
  let nx = -(q[1] - p[1]) / len
  let ny = (q[0] - p[0]) / len
  const cx = m.reduce((s, r) => s + r[0], 0) / m.length
  const cy = m.reduce((s, r) => s + r[1], 0) / m.length
  if ((cx - p[0]) * nx + (cy - p[1]) * ny > 0) { nx = -nx; ny = -ny } // point away from the plot
  const a: [number, number] = [p[0] + (nx * width) / 2, p[1] + (ny * width) / 2]
  const b: [number, number] = [q[0] + (nx * width) / 2, q[1] + (ny * width) / 2]
  return { line: [a, b], width, widthSource: 'user', fronting, edges: group }
}

function deriveRoads(ring: LngLat[] | null, edge: number | null, width: number | null, side: AppState['sideRoads'] = []): Road[] {
  if (!ring || edge === null || width === null) return []
  const { ring: m } = toLocal(ring)
  const out = [roadAlong(m, frontGroup(m, edge), width, true)]
  // Decision 1: each other marked edge with a confirmed width is a road too (never fronting).
  for (const r of side) if (r.width !== null && r.width > 0) out.push(roadAlong(m, [r.edge], r.width, false))
  return out
}

export const useStore = create<AppState>()((set, get) => ({
  plot: null,
  plotRing: null,
  frontEdge: null,
  frontEdges: [],
  frontWidth: null,
  sideRoads: [],
  mapRoadEdges: [],
  clearedEdges: [],
  roads: [],
  zone: ZONE_Y10,
  zoneNote: null,
  use: 'condo',
  // Defaults from rules.json parameters; both are inputs in the panel.
  floorHeight: parameterDefaults.floorHeight as number,
  overrun: parameterDefaults.overrun as number,
  active: {},
  nearestStationM: null,
  units: null,
  avgFlatSize: null,
  output: null,
  shownDesign: 'none',
  status: 'idle',
  message: null,

  setPlot(ring) {
    const prev = get().plotRing
    // Keep the chosen front edge only if the vertex count is unchanged (a drag).
    const keepEdge = ring && prev && prev.length === ring.length ? get().frontEdge : null
    const z = zoneFor(ring)
    const newPlot = !ring || !prev || prev.length !== ring.length
    set({
      stepMesh: null,
      ...(newPlot ? { roadThrough: null, roadThroughConfirmed: false, roadThroughNote: null, roadCheckPending: false } : {}),
      nearestStationM: stationFor(ring),
      zone: z.zone,
      zoneNote: z.note,
      plotRing: ring,
      plot: ring ? { type: 'Polygon', coordinates: [[...ring, ring[0]]] } : null,
      frontEdge: keepEdge,
      frontEdges: groupFor(ring, keepEdge),
      // A drag keeps the marked roads; a new plot starts clean.
      sideRoads: newPlot ? [] : get().sideRoads,
      mapRoadEdges: newPlot ? [] : get().mapRoadEdges,
      clearedEdges: newPlot ? [] : get().clearedEdges,
      roads: deriveRoads(ring, keepEdge, get().frontWidth, newPlot ? [] : get().sideRoads),
      // A new plot (not a drag) clears the old result: the red box stays until
      // the engine returns one for this plot.
      output: ring && z.zone && !newPlot ? get().output : null,
      shownDesign: ring ? get().shownDesign : 'none',
    })
  },
  setFrontEdge(i) {
    const fe = groupFor(get().plotRing, i)
    const side = get().sideRoads.filter((r) => !fe.includes(r.edge))
    set({ frontEdge: i, frontEdges: fe, sideRoads: side, roads: deriveRoads(get().plotRing, i, get().frontWidth, side) })
  },
  setFrontWidth(w) {
    set({ frontWidth: w, roads: deriveRoads(get().plotRing, get().frontEdge, w, get().sideRoads) })
  },
  addRoadEdge(i) {
    const s = get()
    if (s.frontEdges.includes(i) || s.sideRoads.some((r) => r.edge === i)) return
    const side = [...s.sideRoads, { edge: i, width: null }]
    set({ sideRoads: side, clearedEdges: s.clearedEdges.filter((e) => e !== i), roads: deriveRoads(s.plotRing, s.frontEdge, s.frontWidth, side) })
  },
  setRoadWidth(i, w) {
    const s = get()
    const side = s.sideRoads.map((r) => (r.edge === i ? { ...r, width: w !== null && Number.isFinite(w) && w > 0 ? w : null } : r))
    set({ sideRoads: side, roads: deriveRoads(s.plotRing, s.frontEdge, s.frontWidth, side) })
  },
  removeRoadEdge(i) {
    const s = get()
    const side = s.sideRoads.filter((r) => r.edge !== i)
    set({ sideRoads: side, roads: deriveRoads(s.plotRing, s.frontEdge, s.frontWidth, side) })
  },
  setMapRoadEdges: (mapRoadEdges) => set({ mapRoadEdges }),
  pickMode: 'front',
  setPickMode: (pickMode) => set({ pickMode }),
  clearRoadEdge(i) {
    const s = get()
    if (!s.clearedEdges.includes(i)) set({ clearedEdges: [...s.clearedEdges, i] })
  },
  setUse: (use) => set({ use }),
  setAvgFlatSize: (m2) => set({ avgFlatSize: m2 !== null && Number.isFinite(m2) && m2 > 0 ? m2 : null }),
  showEnvelope: true,
  setShowEnvelope: (showEnvelope) => set({ showEnvelope }),
  stepMesh: null,
  setStepMesh: (stepMesh) => set({ stepMesh }),
  designsHidden: null,
  setDesignsHidden: (designsHidden) => set({ designsHidden }),
  roadThrough: null,
  roadThroughConfirmed: false,
  roadThroughNote: null,
  setRoadThrough: (name) => set({
    roadThrough: name,
    roadThroughNote: name === null || get().roadThroughConfirmed ? null
      : `${name || 'A mapped road'} runs through this plot. A building plot cannot include a public road: draw the plot on one side of it. If it is not a public road (a private driveway, say), confirm that to compute.`,
  }),
  confirmRoadThroughNotPublic: () => set({ roadThroughConfirmed: true, roadThroughNote: null }),
  roadCheckPending: false,
  setRoadCheckPending: (roadCheckPending) => set({ roadCheckPending }),
  replaySeq: 0,
  requestReplay: () => set({ replaySeq: get().replaySeq + 1 }),
  setFloorHeight: (floorHeight) => set({ floorHeight }),
  setOverrun: (overrun) => set({ overrun }),
  setShownDesign: (shownDesign) => set({ shownDesign }),
  setMessage: (message) => set({ message }),
}))

/** Builds the engine input, or null while something required is missing. */
export function buildInput(s: AppState): EngineInput | null {
  if (!s.plot || !s.zone || s.roads.length === 0) return null
  // Pillar 1c: a public road through the plot blocks the result until the user says it is not public.
  if (s.roadThrough !== null && !s.roadThroughConfirmed) return null
  return {
    plot: s.plot,
    roads: s.roads.map(({ line, width, fronting, edges }) => ({ line, width, fronting, ...(edges ? { edges } : {}) })),
    zone: s.zone,
    use: s.use,
    floorHeight: s.floorHeight,
    overrun: s.overrun,
    active: s.active,
    nearestStationM: s.nearestStationM,
    units: null,
    // Average flat size is a condo input (block 3, 3 Dec); other uses send none.
    avgFlatSize: s.use === 'condo' ? s.avgFlatSize : null,
    unmarkedRoadNear: unmarkedRoadEdges(s).length > 0,
    // Ruling 3: edges the map shows a road along that the user confirmed are not public roads.
    roadThroughConfirmed: s.roadThrough !== null && s.roadThroughConfirmed,
    roadCheckPending: s.roadCheckPending,
    clearedEdges: s.clearedEdges.filter((e) => s.mapRoadEdges.includes(e) && !s.frontEdges.includes(e) && !s.sideRoads.some((r) => r.edge === e)),
  }
}

/**
 * Decision 1: edges that may face a public road the result does not account for:
 * edges marked as roads without a confirmed width, and edges the map shows a road
 * near that are neither the frontage, nor marked, nor cleared by the user.
 */
export function unmarkedRoadEdges(s: AppState): number[] {
  const pending = s.sideRoads.filter((r) => r.width === null).map((r) => r.edge)
  const fromMap = s.mapRoadEdges.filter((e) => !s.frontEdges.includes(e) && !s.sideRoads.some((r) => r.edge === e) && !s.clearedEdges.includes(e))
  return [...new Set([...pending, ...fromMap])]
}

/**
 * Starts the worker and posts at most one compute per animation frame
 * whenever an engine input changes. Returns a disposer.
 */
export function connectEngine(): () => void {
  const worker = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' })
  const client = createEngineClient(
    worker,
    (output) => {
      const s = useStore.getState()
      const shown = s.shownDesign !== 'none' && output.designs.some((d) => d.id === s.shownDesign)
        ? s.shownDesign
        : (output.designs[0]?.id ?? 'none')
      useStore.setState({ output, status: 'idle', shownDesign: shown })
    },
    (message) => useStore.setState({ status: 'error', message: `The engine failed: ${message}` }),
  )

  let frame = 0
  const schedule = () => {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      const input = buildInput(useStore.getState())
      if (!input) {
        useStore.setState({ output: null, status: 'idle', shownDesign: 'none' })
        return
      }
      useStore.setState({ status: 'computing' })
      client.compute(input)
    })
  }

  const unsub = useStore.subscribe((s, p) => {
    if (s.plot !== p.plot || s.roads !== p.roads || s.zone !== p.zone || s.use !== p.use ||
        s.floorHeight !== p.floorHeight || s.overrun !== p.overrun || s.active !== p.active ||
        s.nearestStationM !== p.nearestStationM || s.avgFlatSize !== p.avgFlatSize ||
        s.sideRoads !== p.sideRoads || s.mapRoadEdges !== p.mapRoadEdges || s.clearedEdges !== p.clearedEdges) {
      schedule()
    }
  })
  schedule()
  return () => {
    unsub()
    if (frame) cancelAnimationFrame(frame)
    client.dispose()
  }
}
