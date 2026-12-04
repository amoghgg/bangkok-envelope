// Single state store (docs/LLD.md section 6) and the worker wiring.
import { create } from 'zustand'
import { createEngineClient, type EngineInput, type EngineOutput, type EngineRoad, type RuleId, type Use } from './engineClient'
import { toLocal, type LngLat } from './localFrame'
import { zonesForPolygon } from '../data/zoning'
import { frontGroup, groupVertices } from './frontage'
import { nearestStationDistance } from '../data/stations'
import { parameterDefaults } from '../rules/schema'
import { paramsOf } from '../engine/formulas'
import { sideName } from './sides'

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
    return { zone: null, note: 'This plot is outside the area this tool covers. It works for one zone: ย.10, along Sukhumvit between Asok and Thong Lo.' }
  if (zones.length > 1)
    return { zone: null, note: `This plot crosses a zone boundary (${zones.join(' and ')}). Draw it inside one zone.` }
  if (zones[0] !== ZONE_Y10.id)
    return { zone: null, note: `This plot is in zone ${zones[0]}. The tool assesses zone ย.10 only; its FAR and use rules differ. Move the plot into ย.10 (the sois east of Asok, for example Soi 39), or use "Go to the covered area".` }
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
  /** Decision 1: other plot edges the user marked as public roads; width null until confirmed.
   *  S3: `at` is the side's two corners when marked; the mark is dropped if the side moves over 1 m. */
  sideRoads: { edge: number; width: number | null; at?: [LngLat, LngLat] }[]
  /** Decision 1: edges the map tiles show a road near (set by the map). */
  mapRoadEdges: number[]
  /** S3: the mapped road's name along each flagged edge ('' when unnamed). */
  mapRoadNames: Record<number, string>
  /** Edges the user confirmed have no public road, despite the map. */
  clearedEdges: number[]
  /** S3: what each "not a public road" answer was said of: the mapped road and the side's corners. */
  clearedFor: Record<number, { road: string | null; at: [LngLat, LngLat] }>
  /** S3: the road the through-the-plot confirmation was given for. */
  roadThroughConfirmedFor: string | null
  /** V1: the plot's corners when the road-through confirmation was given. */
  roadThroughAt: LngLat[] | null
  /** V2: the front side's corners and the mapped road at it when the width was entered. */
  frontWidthFor: { at: [LngLat, LngLat]; road: string | null } | null
  /** V2: the front side moved over 1 m, or its mapped road changed, since the width was entered: the
   *  number is kept but must be confirmed; nothing is computed until it is. */
  widthToConfirm: boolean
  confirmFrontWidth(): void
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

  /** S2: bumped on every new plot, so plot-bound UI state (the width box, the rule switches) resets too. */
  plotSeq: number
  /** S2: 'new' (drawn, cleared, an example) starts clean; 'edit' (a drag) keeps answers whose side moved 1 m or less. */
  setPlot(ring: LngLat[] | null, kind?: 'new' | 'edit'): void
  setFrontEdge(i: number | null): void
  setFrontWidth(w: number | null): void
  addRoadEdge(i: number): void
  setRoadWidth(i: number, w: number | null): void
  removeRoadEdge(i: number): void
  setMapRoadEdges(edges: number[], names?: Record<number, string>): void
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
  /** S9 ruling: a mapped road's centreline runs up to 4 m inside the drawn boundary (set by the map). */
  roadJustInside: boolean
  setRoadJustInside(v: boolean): void
  /** Group A3: why the designs are hidden ("the height line" switched off, or the replay), null when shown. */
  designsHidden: string | null
  setDesignsHidden(why: string | null): void
  /** Moment 1: the allowed space of one shape step, shown instead of the result's while set. */
  stepMesh: { positions: Float32Array; indices: Uint32Array } | null
  setStepMesh(m: { positions: Float32Array; indices: Uint32Array } | null): void
  /** The i views from above (4 Dec, 18:45): the allowed space as flat outlines on the ground, not a 3D volume. */
  flatSpace: boolean
  setFlatSpace(v: boolean): void
  /** Moment 1: bumped when a preset loads, so the steps replay. */
  replaySeq: number
  /** Design step 4: Design A's floors are stacking; the scene leaves out the overrun and labels meanwhile. */
  stacking: boolean
  setStacking(on: boolean): void
  /** Design step 5: floor markers on the shown design (a click on the building). */
  floorMarks: boolean
  /** bangkok3.html: the floor picked from the level buttons (-1: none); drawn green. */
  hiFloor: number
  setHiFloor(i: number): void
  /** bangkok3.html: the plan map or the satellite photograph. */
  satellite: boolean
  setSatellite(on: boolean): void
  setFloorMarks(on: boolean): void
  requestReplay(): void
  setFloorHeight(h: number): void
  setOverrun(h: number): void
  setShownDesign(d: 'A' | 'B' | 'none'): void
  setMessage(m: string | null): void
  /** Pillar 3 (undo, redo, the link): put back a snapshot of the user's inputs, deriving the roads again.
   *  Not a new plot: the answers in the snapshot are kept. */
  restoreInputs(i: Pick<AppState, 'plotRing' | 'frontEdge' | 'frontWidth' | 'frontWidthFor' | 'widthToConfirm' | 'sideRoads' | 'clearedEdges' | 'clearedFor' |
    'roadThroughConfirmed' | 'roadThroughConfirmedFor' | 'roadThroughAt' | 'use' | 'avgFlatSize' | 'floorHeight' | 'overrun'>): void
  /** Bumped on every restore, so inputs that keep their own text show the restored values. */
  restoreSeq: number
}

const throughNote = (name: string) =>
  `${name || 'A mapped road'} runs through this plot. A building plot cannot include a public road: draw the plot on one side of it. If it is not a public road (a private driveway, say), confirm that to compute.`

/**
 * S2: every piece of state that belongs to one plot, at its starting value. A new plot (drawn, cleared
 * or an example) takes all of these; nothing from the previous plot carries over. Kept across plots:
 * showEnvelope (a view setting) and replaySeq (a counter). Zone and station distance are recomputed.
 */
const PLOT_STATE = () => ({
  frontEdge: null, frontEdges: [] as number[], frontWidth: null,
  sideRoads: [] as AppState['sideRoads'], mapRoadEdges: [] as number[], mapRoadNames: {}, clearedEdges: [] as number[], clearedFor: {},
  roads: [] as Road[],
  roadThrough: null, roadThroughConfirmed: false, roadThroughConfirmedFor: null, roadThroughNote: null, roadCheckPending: false, roadJustInside: false,
  roadThroughAt: null, frontWidthFor: null, widthToConfirm: false,
  use: 'condo' as Use, avgFlatSize: null, units: null,
  floorHeight: parameterDefaults.floorHeight as number, overrun: parameterDefaults.overrun as number,
  active: {},
  output: null, shownDesign: 'none' as const, status: 'idle' as const, message: null,
  pickMode: 'front' as const, stepMesh: null, designsHidden: null,
})

const cornersOf = (ring: LngLat[] | null, i: number): [LngLat, LngLat] =>
  ring ? [ring[i], ring[(i + 1) % ring.length]] : [[0, 0], [0, 0]]

/** V1 (verdict-3): side `i` of `ring` ends more than 1 m from where it was (`at`), at either corner. */
function sideAway(at: [LngLat, LngLat] | undefined, ring: LngLat[], i: number): boolean {
  if (!at) return true
  const now = cornersOf(ring, i)
  const m = toLocal([at[0], at[1], now[0], now[1]]).ring as [number, number][]
  return Math.hypot(m[0][0] - m[2][0], m[0][1] - m[2][1]) > 1 || Math.hypot(m[1][0] - m[3][0], m[1][1] - m[3][1]) > 1
}
/** V1: any corner of `ring` more than 1 m from the same corner of `at`. */
function plotAway(at: LngLat[] | null, ring: LngLat[]): boolean {
  if (!at || at.length !== ring.length) return true
  const m = toLocal([...at, ...ring]).ring as [number, number][]
  return at.some((_, k) => Math.hypot(m[k][0] - m[at.length + k][0], m[k][1] - m[at.length + k][1]) > 1)
}


/** S3: the answers the result relies on, in words, with the side named by direction and the road by name. */
export function confirmationsInForce(s: AppState): string[] {
  if (!s.plotRing) return []
  const out: string[] = []
  for (const e of s.clearedEdges) {
    if (!s.mapRoadEdges.includes(e)) continue
    const road = s.clearedFor[e]?.road
    out.push(`${cap(sideName(s.plotRing, e))}: ${road ? `${road} (on the map)` : 'the mapped road'} is not a public road (your answer)`)
  }
  for (const r of s.sideRoads) {
    out.push(`${cap(sideName(s.plotRing, r.edge))}: marked as a road, ${r.width === null ? 'width not given yet' : `${r.width.toFixed(1)} m`} (your answer)`)
  }
  if (s.roadThrough !== null && s.roadThroughConfirmed) out.push(`${s.roadThrough || 'The mapped road'} through the plot is not a public road (your answer)`)
  return out
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

/** C8: a side as shown on screen: by direction, with the mapped road's name when the map has one. */
export function sideLabel(s: Pick<AppState, 'plotRing' | 'mapRoadNames'>, edge: number): string {
  if (!s.plotRing) return 'this side'
  const name = s.mapRoadNames[edge]
  return `${sideName(s.plotRing, edge)}${name ? `, on ${name}` : ''}`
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
  mapRoadNames: {},
  clearedEdges: [],
  clearedFor: {},
  roadThroughConfirmedFor: null,
  roadThroughAt: null,
  frontWidthFor: null,
  widthToConfirm: false,
  plotSeq: 0,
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

  setPlot(ring, kind = 'edit') {
    const prev = get().plotRing
    const z = zoneFor(ring)
    // S2: only a drag of the same plot is an edit; anything else is a new plot and starts clean.
    const isNew = kind === 'new' || !ring || !prev || prev.length !== ring.length
    if (isNew) {
      set({
        ...PLOT_STATE(),
        plotSeq: get().plotSeq + 1,
        nearestStationM: stationFor(ring),
        zone: z.zone,
        zoneNote: z.note,
        plotRing: ring,
        plot: ring ? { type: 'Polygon', coordinates: [[...ring, ring[0]]] } : null,
      })
      return
    }
    // V1 (verdict-3): each answer is compared with where its side was when it was given, not with the
    // previous frame, so a slow drag (one small step per pointer move) cannot carry it anywhere.
    const s = get()
    const r = ring!
    const sideRoads = s.sideRoads.filter((x) => !sideAway(x.at, r, x.edge))
    const clearedEdges = s.clearedEdges.filter((e) => !sideAway(s.clearedFor[e]?.at, r, e))
    const clearedFor = Object.fromEntries(Object.entries(s.clearedFor).filter(([e]) => clearedEdges.includes(Number(e))))
    const through = s.roadThroughConfirmed && plotAway(s.roadThroughAt, r)
      ? { roadThroughConfirmed: false, roadThroughConfirmedFor: null, roadThroughAt: null, roadThroughNote: s.roadThrough === null ? null : throughNote(s.roadThrough) }
      : {}
    // V2: the front width holds for the road it was entered for; a front side over 1 m from there asks again.
    const ask = s.frontWidth !== null && s.frontEdge !== null && !s.widthToConfirm && sideAway(s.frontWidthFor?.at, r, s.frontEdge)
    const widthToConfirm = s.widthToConfirm || ask
    set({
      stepMesh: null,
      nearestStationM: stationFor(ring),
      zone: z.zone,
      zoneNote: z.note,
      plotRing: ring,
      plot: { type: 'Polygon', coordinates: [[...ring!, ring![0]]] },
      frontEdges: groupFor(ring, s.frontEdge),
      sideRoads,
      clearedEdges,
      clearedFor,
      ...through,
      widthToConfirm,
      roads: deriveRoads(ring, s.frontEdge, s.frontWidth, sideRoads),
      output: z.zone && !widthToConfirm ? s.output : null,
    })
  },
  setFrontEdge(i) {
    const s = get()
    const fe = groupFor(s.plotRing, i)
    const side = s.sideRoads.filter((r) => !fe.includes(r.edge))
    // V2: a width entered for another side is asked again.
    const moved = s.frontWidth !== null && s.frontEdge !== null && s.frontEdge !== i && !fe.includes(s.frontEdge)
    set({ frontEdge: i, frontEdges: fe, sideRoads: side, roads: deriveRoads(s.plotRing, i, s.frontWidth, side), ...(moved ? { widthToConfirm: true, output: null } : {}) })
  },
  setFrontWidth(w) {
    const s = get()
    // V2: the width is tied to the front side's corners and the mapped road there.
    const frontWidthFor = w !== null && s.frontEdge !== null && s.plotRing ? { at: cornersOf(s.plotRing, s.frontEdge), road: s.mapRoadNames[s.frontEdge] ?? null } : null
    set({ frontWidth: w, frontWidthFor, widthToConfirm: false, roads: deriveRoads(s.plotRing, s.frontEdge, w, s.sideRoads) })
  },
  confirmFrontWidth() {
    const s = get()
    if (s.frontWidth === null) return
    s.setFrontWidth(s.frontWidth)
  },
  addRoadEdge(i) {
    const s = get()
    if (s.frontEdges.includes(i) || s.sideRoads.some((r) => r.edge === i)) return
    const side = [...s.sideRoads, { edge: i, width: null, at: cornersOf(s.plotRing, i) }]
    const { [i]: _drop, ...clearedFor } = s.clearedFor; void _drop
    set({ sideRoads: side, clearedEdges: s.clearedEdges.filter((e) => e !== i), clearedFor, roads: deriveRoads(s.plotRing, s.frontEdge, s.frontWidth, side) })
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
  setMapRoadEdges(mapRoadEdges, names = {}) {
    // S3: a "not a public road" answer holds for the road it was said of; another mapped road there clears it.
    const s = get()
    const stale = s.clearedEdges.filter((e) => {
      const said = s.clearedFor[e]?.road
      return said != null && names[e] !== undefined && names[e] !== said
    })
    const clearedEdges = s.clearedEdges.filter((e) => !stale.includes(e))
    const clearedFor = Object.fromEntries(Object.entries(s.clearedFor).filter(([e]) => !stale.includes(Number(e))))
    // V2: the width was entered for the mapped road at the front; a different road there asks again.
    // A name that becomes known only now is taken as the road the width was entered for.
    const fe = s.frontEdge, was = s.frontWidthFor
    const now = fe !== null ? names[fe] : undefined
    const roadChanged = !!was && was.road !== null && now !== undefined && now !== '' && now !== was.road
    const adopt = !!was && was.road === null && now ? { frontWidthFor: { ...was, road: now } } : {}
    set({ mapRoadEdges, mapRoadNames: names, ...(stale.length ? { clearedEdges, clearedFor } : {}), ...adopt, ...(roadChanged && !s.widthToConfirm ? { widthToConfirm: true, output: null } : {}) })
  },
  pickMode: 'front',
  setPickMode: (pickMode) => set({ pickMode }),
  clearRoadEdge(i) {
    const s = get()
    if (!s.clearedEdges.includes(i)) set({
      clearedEdges: [...s.clearedEdges, i],
      clearedFor: { ...s.clearedFor, [i]: { road: s.mapRoadNames[i] ?? null, at: cornersOf(s.plotRing, i) } },
    })
  },
  setUse: (use) => set({ use }),
  setAvgFlatSize: (m2) => set({ avgFlatSize: m2 !== null && Number.isFinite(m2) && m2 > 0 ? m2 : null }),
  showEnvelope: true,
  setShowEnvelope: (showEnvelope) => set({ showEnvelope }),
  stepMesh: null,
  setStepMesh: (stepMesh) => set({ stepMesh }),
  flatSpace: false,
  setFlatSpace: (flatSpace) => set({ flatSpace }),
  designsHidden: null,
  setDesignsHidden: (designsHidden) => set({ designsHidden }),
  roadThrough: null,
  roadThroughConfirmed: false,
  roadThroughNote: null,
  setRoadThrough(name) {
    // S3: the confirmation holds for the road it was given for only.
    const s = get()
    const confirmed = s.roadThroughConfirmed && name !== null && name === s.roadThroughConfirmedFor
    set({
      roadThrough: name,
      roadThroughConfirmed: confirmed,
      roadThroughConfirmedFor: confirmed ? s.roadThroughConfirmedFor : null,
      roadThroughNote: name === null || confirmed ? null : throughNote(name),
    })
  },
  confirmRoadThroughNotPublic: () => set({ roadThroughConfirmed: true, roadThroughConfirmedFor: get().roadThrough, roadThroughAt: get().plotRing, roadThroughNote: null }),
  roadCheckPending: false,
  roadJustInside: false,
  setRoadJustInside: (roadJustInside) => set({ roadJustInside }),
  setRoadCheckPending: (roadCheckPending) => set({ roadCheckPending }),
  replaySeq: 0,
  stacking: false,
  setStacking: (stacking) => set({ stacking }),
  floorMarks: false,
  setFloorMarks: (floorMarks) => set({ floorMarks }),
  hiFloor: -1,
  setHiFloor: (hiFloor) => set({ hiFloor }),
  satellite: false,
  setSatellite: (satellite) => set({ satellite }),
  requestReplay: () => set({ replaySeq: get().replaySeq + 1 }),
  setFloorHeight: (floorHeight) => set({ floorHeight }),
  setOverrun: (overrun) => set({ overrun }),
  setShownDesign: (shownDesign) => set({ shownDesign }),
  setMessage: (message) => set({ message }),
  restoreSeq: 0,
  restoreInputs(i) {
    const s = get()
    const ring = i.plotRing
    // A different plot: what the map found near the old one no longer applies; the map checks again.
    const plotState = i.plotRing === s.plotRing ? {} : (() => {
      const z = zoneFor(ring)
      return {
        plot: ring ? { type: 'Polygon' as const, coordinates: [[...ring, ring[0]]] } : null,
        zone: z.zone, zoneNote: z.note, nearestStationM: stationFor(ring),
        mapRoadEdges: [] as number[], mapRoadNames: {}, roadThrough: null, roadCheckPending: false, roadJustInside: false,
        output: null, stepMesh: null, message: null,
      }
    })()
    // V1 and V2 (3 Dec): a restored answer keeps the corners stored when it was given and goes through the
    // same comparison as a drag: an answer whose side is over 1 m from there is not restored, and a front
    // side over 1 m from where its width was entered asks for the width again.
    const sideRoads = ring ? i.sideRoads.filter((x) => !sideAway(x.at, ring, x.edge)) : []
    const clearedEdges = ring ? i.clearedEdges.filter((e) => !sideAway(i.clearedFor[e]?.at, ring, e)) : []
    const clearedFor = Object.fromEntries(Object.entries(i.clearedFor).filter(([e]) => clearedEdges.includes(Number(e))))
    const keepThrough = i.roadThroughConfirmed && !!ring && !plotAway(i.roadThroughAt, ring)
    const widthToConfirm = i.widthToConfirm ||
      (!!ring && i.frontWidth !== null && i.frontEdge !== null && sideAway(i.frontWidthFor?.at, ring, i.frontEdge))
    const through = 'roadThrough' in plotState ? null : s.roadThrough
    const confirmed = keepThrough && through !== null && through === i.roadThroughConfirmedFor
    set({
      ...plotState,
      ...i,
      sideRoads, clearedEdges, clearedFor, widthToConfirm,
      roadThroughConfirmed: keepThrough,
      roadThroughConfirmedFor: keepThrough ? i.roadThroughConfirmedFor : null,
      roadThroughAt: keepThrough ? i.roadThroughAt : null,
      ...(widthToConfirm ? { output: null } : {}),
      frontEdges: groupFor(ring, i.frontEdge),
      roads: deriveRoads(ring, i.frontEdge, i.frontWidth, sideRoads),
      roadThroughNote: through === null || confirmed ? null : throughNote(through),
      restoreSeq: s.restoreSeq + 1,
    })
  },
}))

/** Builds the engine input, or null while something required is missing. */
export function buildInput(s: AppState): EngineInput | null {
  if (!s.plot || !s.zone || s.roads.length === 0) return null
  // Pillar 1c: a public road through the plot blocks the result until the user says it is not public.
  if (s.roadThrough !== null && !s.roadThroughConfirmed) return null
  // V2: a width that must be confirmed computes nothing until it is.
  if (s.widthToConfirm) return null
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
    roadJustInside: s.roadJustInside,
    clearedEdges: s.clearedEdges.filter((e) => s.mapRoadEdges.includes(e) && !s.frontEdges.includes(e) && !s.sideRoads.some((r) => r.edge === e)),
  }
}

/**
 * Decision 1: edges that may face a public road the result does not account for:
 * edges marked as roads without a confirmed width, and edges the map shows a road
 * near that are neither the frontage, nor marked, nor cleared by the user.
 */
export function unmarkedRoadEdges(s: AppState): number[] {
  // B5: nothing is flagged until the frontage is chosen; then only the other sides.
  if (s.frontEdge === null) return []
  const pending = s.sideRoads.filter((r) => r.width === null).map((r) => r.edge)
  const fromMap = s.mapRoadEdges.filter((e) => !s.frontEdges.includes(e) && !s.sideRoads.some((r) => r.edge === e) && !s.clearedEdges.includes(e))
  return [...new Set([...pending, ...fromMap])]
}

/**
 * Starts the worker and posts at most one compute per animation frame
 * whenever an engine input changes. Returns a disposer.
 */
export function connectEngine(): () => void {
  const makeWorker = () => new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' })
  const worker = makeWorker()
  const client = createEngineClient(
    worker,
    (output) => {
      const s = useStore.getState()
      // V2: a result that arrives after the inputs stopped being computable (a width to confirm, a road
      // through the plot) is dropped, so it can never show for inputs the user has not confirmed.
      if (!buildInput(s)) return
      const shown = s.shownDesign !== 'none' && output.designs.some((d) => d.id === s.shownDesign)
        ? s.shownDesign
        : (output.designs[0]?.id ?? 'none')
      useStore.setState({ output, status: 'idle', shownDesign: shown })
    },
    (message) => useStore.setState({ status: 'error', message: `The engine failed: ${message}` }),
    // Ruling V3/V4: the limit arrives after the result; it fills in the sentence and the capacity line.
    (requestId, limit, binding) => {
      const out = useStore.getState().output
      if (!out || out.requestId !== requestId) return
      useStore.setState({ output: { ...out, limit, limitPending: false, capacity: binding ? { ...out.capacity, binding } : out.capacity } })
    },
    // B.4: a newer plot or answer while the worker is busy ends that worker; the request goes to a new one.
    makeWorker,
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
        s.sideRoads !== p.sideRoads || s.mapRoadEdges !== p.mapRoadEdges || s.clearedEdges !== p.clearedEdges ||
        s.roadThrough !== p.roadThrough || s.roadThroughConfirmed !== p.roadThroughConfirmed ||
        s.roadCheckPending !== p.roadCheckPending || s.roadJustInside !== p.roadJustInside || s.widthToConfirm !== p.widthToConfirm) {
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
