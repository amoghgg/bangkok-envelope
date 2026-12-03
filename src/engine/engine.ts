// The engine: docs/LLD.md §4 (classify, footprint, height field, search,
// checks, compute) and docs/GEOMETRY.md. Pure: no map, no UI, no DOM.
import { ledger, parameterDefaults } from '../rules/schema';
import { selectRules } from '../rules/select';
import {
  classify,
  cl41Setback,
  cmp,
  designHeight,
  eiaFlag,
  openGroundRule,
  paramsOf,
  fireRoadTreatment,

  r33Road,
  regimeOf,
  ruleOf,
  splitParking,
  useCondition,
  type Status,
} from './formulas';
import {
  area,
  areaProfile,
  fireRingArea,
  boundsUV,
  buildableFootprint,
  ccw,
  centroid,
  frameFor,
  frontEdgesOf,
  halfPlaneV,
  intersect,
  intersectStrict,
  clipRoadToPlot,
  deckWithCore,
  ClipError,
  intersectAll,
  minWidth,
  largestSquare,
  minDistToEdges,
  rectUV,
  vOf,
  type Frame, footprintPieces,
} from './geometry';
import { toLocal, type LngLat } from './project';
import { frontageLength } from './frontage';
import earcut from 'earcut';
import { areaText, floorsWords, heightText, rowValues } from './display';
import type {
  AppliedRule,
  Check,
  Design,
  DesignClass,
  EngineError,
  Input,
  LimitEffect,
  LimitResult,
  Output,
  Pt,
  Regime,
  Ring,
  Road,
  RuleId,
  Use,
} from './types';

// Legal readings, all from rules.json parameters (never constants here).
const PRM = {
  underClassAreaMax: () => parameterDefaults.underClassAreaMax as number,
  parkingCountsInClassArea: () => parameterDefaults.parkingCountsInClassArea as boolean,
  overrunPosition: () => parameterDefaults.overrunPosition as 'wholeTopFloor' | 'setBackCore',
  fireRoadGround: () => parameterDefaults.fireRoadGround as 'ringRoundBuilding' | 'widthTimesFrontage' | 'none',
  smallAssumeOver15m: () => parameterDefaults.smallClassSetbacksAssumeOver15m as boolean,
  highRiseMin: () => paramsOf('R-CLASS-HIGH').highRiseMinHeight as number,
};

export interface Options {
  use: Use;
  units: number | null;
  avgFlatSize?: number | null;
  /** Decision 1: the map shows a road near an edge the user has not marked or cleared. */
  unmarkedRoadNear?: boolean;
  /** Ruling 3: edges the user confirmed are not public roads. */
  clearedEdges?: number[];
  roadThroughConfirmed?: boolean;
  roadCheckPending?: boolean;
  /** S9 ruling: a mapped road's centreline runs up to 4 m inside the drawn boundary. */
  roadJustInside?: boolean;
  /** Moment 1: return only the allowed space for `meshRegime` (no design search). In this
   *  mode the height line (R-55-cl44) and the class cap (R-33-road) can be switched off. */
  meshOnly?: boolean;
  meshRegime?: Regime;
  nearestStationM: number | null;
  zone?: Input['zone'];
  floorHeight?: number;
  overrun?: number;
  active?: Partial<Record<RuleId, boolean>>;
  /** Ruling V3/V4: design assumptions switched off for a relaxation run. */
  assumptionsOff?: string[];
  /** Ruling V3/V4: 'later' leaves the limit out (the worker sends it after the result). Default 'now'. */
  limits?: 'now' | 'later';
}

export interface RegimeSite {
  regime: Regime;
  footprint: Ring;
  area: number;
  dFront: number;
  dOther: number;
  bounds: { u0: number; u1: number; v0: number; v1: number };
}

/** Everything about the site that does not depend on a design. */
export interface Site {
  /** Pillar 1c: the front and other-boundary distances per class. */
  dist: Record<Regime, { f: number; o: number }>;
  ring: Ring;
  plotArea: number;
  roads: Road[];
  frames: Frame[];
  /** The roads whose 2:1 line caps height (R-55-cl44). */
  heightFrames: Frame[];
  front: Frame;
  frontRoad: Road;
  frontEdges: number[];
  otherEdges: number[];
  frontage: number;
  use: Use;
  units: number | null;
  avgFlatSize: number | null;
  unmarkedRoadNear: boolean;
  clearedEdges: number[];
  roadThroughConfirmed: boolean;
  roadCheckPending: boolean;
  roadJustInside: boolean;
  nearestStationM: number | null;
  zone: Input['zone'];
  assumptionsOff: string[];
  fh: number;
  ov: number;
  ovCounts: boolean;
  active: Partial<Record<RuleId, boolean>>;
  on(id: RuleId): boolean;
  regimes: Regime[];
  largeSkippedBy: RuleId | null;
  regime: Partial<Record<Regime, RegimeSite>>;
  capacity: Output['capacity'];
  heightAtV(v: number): number;
  heightOf(floors: number): number;
  floorsAtV(v: number): number;
  faceForFloors(floors: number): number;
  /** Distance back from the road boundary where the height line reaches h. */
  faceForHeight(h: number): number;
  /** Height checked against the line for n floors (parameter overrunPosition). */
  lineHeightOf(n: number): number;
  limitAt(p: [number, number]): number;
  /** Canonical frame -> the caller's frame (review M1). */
  toWorld(p: Pt): Pt;
  /** The caller's frame -> canonical (1 mm grid). */
  toCanon(p: Pt): Pt;
}

/** Review P1: ย.10 FAR, OSR and planted share read from rules.json at each call. */
export function zoneFromRules(): Input['zone'] {
  return {
    id: 'ย.10',
    far: paramsOf('Z10-FAR').far as number,
    osr: paramsOf('Z10-OSR').osrOfGfa as number,
    plantedShare: paramsOf('Z10-PLANTED').plantedShareOfOsr as number,
  };
}

/** 1 mm grid for the canonical frame (review M1). */
const snap = (v: number) => Math.round(v * 1000) / 1000 + 0;

/**
 * Review M1: every calculation runs in a canonical frame, with the fronting
 * road along +x and the plot on its +y side, snapped to 1 mm. The same plot
 * drawn at any bearing then gives the same numbers. Site.toWorld maps
 * geometry back for the caller.
 */
function canonical(ringIn: Ring, roadsIn: Road[]) {
  const w = ccw(ringIn);
  // ccw() reverses a clockwise ring: edge i (vertex i -> i+1) becomes edge n-2-i.
  const nv = ringIn.length;
  const reversed = w !== ringIn;
  const mapEdge = (i: number) => (reversed ? (((nv - 2 - i) % nv) + nv) % nv : i);
  const fi = Math.max(0, roadsIn.findIndex((r) => r.fronting));
  const f0 = frameFor(roadsIn[fi], centroid(w));
  const t = f0.t, n = f0.n;
  const toC = (p: Pt): Pt => [snap(p[0] * t[0] + p[1] * t[1]), snap(p[0] * n[0] + p[1] * n[1])];
  const toWorld = (p: Pt): Pt => [p[0] * t[0] + p[1] * n[0], p[0] * t[1] + p[1] * n[1]];
  return {
    toC,
    // S15 (review 2): the plot's area as drawn (rotation keeps area; the 1 mm snap does not).
    drawnArea: area(w),
    ring: ccw(w.map(toC)),
    roads: roadsIn.map((r0) => clipRoadToPlot(r0, w)).map((r) => ({
      ...r,
      line: [toC(r.line[0]), toC(r.line[1])] as [Pt, Pt],
      ...(r.edges ? { edges: r.edges.map(mapEdge) } : {}),
    })),
    toWorld,
  };
}

export function analyse(ringIn: Ring, roadsIn: Road[], o: Options): Site {
  const cf = canonical(ringIn, roadsIn);
  const ring = cf.ring;
  const roads = cf.roads;
  // S15 (review 2): FAR and the plot shares use the area as drawn; snapping to 1 mm inflated it by up to 0.06 m2.
  const plotArea = cf.drawnArea;
  const active = o.active ?? {};
  const on = (id: RuleId) => active[id] !== false;
  // The zone's numbers always come from rules.json; the input names the zone only.
  const zone = { ...zoneFromRules(), id: o.zone?.id ?? 'ย.10' };
  const fh = o.floorHeight ?? (parameterDefaults.floorHeight as number);
  const ov = o.overrun ?? (parameterDefaults.overrun as number);
  const ovCounts = parameterDefaults.overrunCounts as boolean;
  const c = centroid(ring);
  const frames = roads.map((r) => frameFor(r, c));
  const fi = Math.max(0, roads.findIndex((r) => r.fronting));
  const front = frames[fi];
  const frontRoad = roads[fi];
  // Decision 3: the edges the user grouped (road.edges) when given; frontage is
  // the chord between the group's ends, by the function the store uses too.
  const frontEdges = frontRoad.edges ?? frontEdgesOf(ring, front);
  const otherEdges = ring.map((_, i) => i).filter((i) => !frontEdges.includes(i));
  const frontage = frontageLength(ring, frontEdges);
  const w = frontRoad.width;
  const ratio = paramsOf('R-55-cl44').ratio as number;

  const road = r33Road(w, frontage, 0);
  const regimes: Regime[] = on('R-33-road') ? road.regimes : ['small', 'large'];
  const largeSkippedBy: RuleId | null = regimes.includes('large') ? null : 'R-33-road';

  // Setback distances per regime. Small designs are taken as over 15 m and
  // over 2 storeys (the tall cl41 band and BMA 55's 2 m), which is the case
  // for every design the search makes above 5 floors; conservative below that.
  const s41 = on('R-55-cl41') ? cl41Setback(w, 3, 10).fromBoundary : 0;
  const b55 = on('BMA-55') ? (paramsOf('BMA-55').distance as number) : 0;
  const side = on('R-SMALL-SIDE') ? (paramsOf('R-SMALL-SIDE').distance as number) : 0;
  const cl4 = on('R-33-cl4') ? (paramsOf('R-33-cl4').distance as number) : 0;
  // smallClassSetbacksAssumeOver15m: small designs get BMA 55's 2 m as well.
  const b55s = PRM.smallAssumeOver15m() ? b55 : 0;
  const dist: Record<Regime, { f: number; o: number }> = {
    small: { f: Math.max(s41, b55s), o: Math.max(side, b55s) },
    large: { f: Math.max(s41, b55, cl4), o: Math.max(b55, cl4) },
  };
  const regime: Site['regime'] = {};
  for (const r of ['small', 'large'] as Regime[]) {
    const { f, o: d } = dist[r];
    let fp = buildableFootprint(ring, ring.map((_, i) => (frontEdges.includes(i) ? f : d)));
    if (fp) fp = intersectStrict(fp, halfPlaneV(front, f));
    if (fp && area(fp) >= 36) regime[r] = { regime: r, footprint: fp, area: area(fp), dFront: f, dOther: d, bounds: boundsUV(front, fp) };
  }

  // R-55-cl44 conservativeMinOverAllNearbyRoads: the lowest line over every road (decision 1), or the fronting road's only.
  const heightFrames = paramsOf('R-55-cl44').conservativeMinOverAllNearbyRoads === false ? [front] : frames;
  const limitAt = (p: [number, number]) => Math.min(...heightFrames.map((fr) => ratio * (vOf(fr, p) + fr.width)));
  const heightAtV = (v: number) => ratio * (v + w);
  const heightOf = (n: number) => designHeight(n, fh, ov, ovCounts);
  const floorsAtV = (v: number) => Math.max(0, Math.floor((heightAtV(v) - (ovCounts ? ov : 0)) / fh + 1e-9));
  const faceForFloors = (n: number) => heightOf(n) / ratio - w;
  const faceForHeight = (h: number) => h / ratio - w;
  const lineHeightOf = (n: number) => (parameterDefaults.overrunPosition === 'wholeTopFloor' ? heightOf(n) : n * fh);

  const site: Site = {
    dist, ring, plotArea, roads, frames, heightFrames, front, frontRoad, frontEdges, otherEdges, frontage,
    use: o.use, units: o.units, avgFlatSize: o.avgFlatSize ?? null, unmarkedRoadNear: o.unmarkedRoadNear ?? false, clearedEdges: o.clearedEdges ?? [], roadThroughConfirmed: o.roadThroughConfirmed ?? false, roadCheckPending: o.roadCheckPending ?? false, roadJustInside: o.roadJustInside ?? false, nearestStationM: o.nearestStationM, zone, assumptionsOff: o.assumptionsOff ?? [], fh, ov, ovCounts, active, on,
    regimes, largeSkippedBy, regime,
    capacity: { byEnvelope: 0, byFar: 0, byClass: null, binding: 'FAR' },
    heightAtV, heightOf, floorsAtV, faceForFloors, faceForHeight, lineHeightOf, limitAt, toWorld: cf.toWorld, toCanon: cf.toC,
  };
  site.capacity = capacityOf(site);
  return site;
}

/**
 * Z10-PLANTED limit. parameters.plantedShareBasis: 'halfOfOsrRequirement' (decision 4:
 * half of the OSR requirement, i.e. share x osr x floor area) or 'actualOpenSpace'
 * (share x the open ground the design actually has).
 */
function plantedRequired(z: Input['zone'], gfa: number, openGround: number): number {
  const b = parameterDefaults.plantedShareBasis;
  if (b !== 'halfOfOsrRequirement' && b !== 'actualOpenSpace') throw new Error(`rules.json plantedShareBasis: unknown value ${String(b)}`);
  return b === 'actualOpenSpace' ? z.plantedShare * openGround : z.plantedShare * z.osr * gfa;
}

/** Required open ground for a design of largest floor A and total floor area G. */
function openRequired(s: Site, regime: Regime, A: number, G: number, depth = 0): { open: number; planted: number; fire: number } {
  let open = 0;
  if (s.on('Z10-OSR')) open = Math.max(open, s.zone.osr * G);
  if (s.on('R-55-cl33')) open = Math.max(open, openGroundRule('R-55-cl33', s.use, s.plotArea, A, 0).limit);
  if (s.on('BMA-52-1') && ruleOf('BMA-52-1').when.use.includes(s.use)) open = Math.max(open, openGroundRule('BMA-52-1', s.use, s.plotArea, A, 0).limit);
  if (regime === 'large' && s.on('R-33-cl6')) open = Math.max(open, openGroundRule('R-33-cl6', s.use, s.plotArea, A, 0).limit);
  const planted = s.on('Z10-PLANTED') ? plantedRequired(s.zone, G, open) : 0;
  return { open, planted, fire: fireRoadEstimate(s, regime, A, depth) };
}

function fireWidth(s: Site, regime: Regime): number {
  if (regime !== 'large' || !s.on('R-33-cl3') || parameterDefaults.plantedMayOverlapFireRoad) return 0;
  return paramsOf('R-33-cl3').minWidth as number;
}

/** Exact fire-road ground for a ground plate; null when it cannot be modelled. */
function fireRoadArea(s: Site, regime: Regime, ground: Ring): number | null {
  const w = fireWidth(s, regime);
  if (w === 0) return 0;
  switch (PRM.fireRoadGround()) {
    case 'none': return 0;
    case 'widthTimesFrontage': return w * s.frontage;
    case 'ringRoundBuilding': return fireRingArea(ground, s.ring, s.front, w);
  }
}

/** Cheap estimate for ranking only: a plate of area A and depth D taken as a rectangle. */
function fireRoadEstimate(s: Site, regime: Regime, A: number, D: number): number {
  const w = fireWidth(s, regime);
  if (w === 0 || A <= 0) return 0;
  const mode = PRM.fireRoadGround();
  if (mode === 'none') return 0;
  if (mode === 'widthTimesFrontage') return w * s.frontage;
  const width = D > 0 ? A / D : Math.sqrt(A);
  return 2 * w * (width + Math.max(D, 0)) + 4 * w * w;
}

function capacityOf(s: Site): Output['capacity'] {
  const byFar = s.on('Z10-FAR') ? s.zone.far * s.plotArea : Infinity;
  // Review M2: road, class and use caps on total floor area; the lowest one is reported.
  const caps: { v: number; by: 'class' | 'road' | 'use' }[] = [];
  if (!s.regimes.includes('large')) caps.push({ v: PRM.underClassAreaMax(), by: 'class' });
  else if (s.on('R-33-road')) {
    const p = paramsOf('R-33-road');
    if (s.frontRoad.width < (p.minRoadOverLargeArea as number) - 1e-6) caps.push({ v: p.largeAreaOver as number, by: 'road' });
  }
  if (s.use === 'office' && s.on('Z10-USE-OFFICE')) {
    const p = paramsOf('Z10-USE-OFFICE');
    const roadOk = s.frontRoad.width >= (p.minRoad as number) - 1e-6;
    const stationOk = s.nearestStationM !== null && s.nearestStationM <= (p.stationWithin as number) + 1e-6;
    if (!roadOk && !stationOk && s.nearestStationM !== null) caps.push({ v: p.areaOver as number, by: 'use' });
  }
  const cap = caps.length ? caps.reduce((a, b) => (b.v < a.v ? b : a)) : null;
  const byClass = cap ? cap.v : null;
  let byEnvelope = 0;
  for (const r of s.regimes) {
    const rs = s.regime[r];
    if (!rs) continue;
    // Most ground the open-ground rules leave (they cap every floor plate too).
    const maxCover = s.plotArea - openRequired(s, r, 0, 0).open;
    let total = 0;
    // S5 / S10 (review 2): each floor's plate is the footprint clipped exactly (not sampled) by the
    // height line of EVERY road given (decision 1), so a second road lowers this figure too.
    for (let k = 1; k < 400; k++) {
      const h = s.heightOf(k);
      if (r === 'small' && h >= PRM.highRiseMin()) break;
      const lh = s.lineHeightOf(k);
      const plate = intersect(rs.footprint, ...s.heightFrames.map((fr) => halfPlaneV(fr, lh / (paramsOf('R-55-cl44').ratio as number) - fr.width)));
      const a = plate ? area(plate) : 0;
      if (a <= 1e-6) break;
      total += Math.min(a, maxCover);
    }
    byEnvelope = Math.max(byEnvelope, total);
  }
  const lim = Math.min(byEnvelope, byFar, byClass ?? Infinity);
  const binding: Output['capacity']['binding'] = cap && lim === byClass ? cap.by : lim === byFar ? 'FAR' : 'envelope';
  return { byEnvelope, byFar, byClass, binding };
}

// ---------------------------------------------------------------- measuring

export interface Measure {
  regime: Regime;
  cls: DesignClass;
  gfa: number;
  height: number;
  storeys: number;
  ground: number;
  largestFloor: number;
  openGround: number;
  planted: number;
  frontDist: number;
  otherDist: number;
  topSquare: number;
  /** Decision 2: deck beside the lift core; 'not-set' while liftCoreArea is absent from rules.json. */
  deckCore: 'fits' | 'no-room' | 'unknown' | 'not-set' | 'n/a';
  heightLine: { measured: number; limit: number };
  /** Total floor area for the 10,000 m2 class line (parameter parkingCountsInClassArea). */
  classArea: number;
  /** False when the fire-road ground could not be modelled: planted ground is then unknown. */
  plantedKnown: boolean;
  /** Calculations that failed for this design (decision 7): the search disqualifies it. */
  failures: string[];
  parking: { flats: number; spaces: number; area: number; required: number; provided: number; status: Status; units: number | null; large: boolean };
}

/** `asCls`: S12 (review 2) a stated block is measured in its stated class throughout (fire ring included). */
function measureFloors(s: Site, floors: Design['floors'], asCls?: ReturnType<typeof classify>): Measure {
  const areas = floors.map((f) => area(f.ring));
  const gfa = areas.reduce((a, b) => a + b, 0);
  const storeys = floors.length;
  const height = s.heightOf(storeys);
  const parking = splitParking(gfa, s.use, s.units, s.avgFlatSize);
  const classArea = PRM.parkingCountsInClassArea() ? gfa : parking.flats;
  const cls = asCls ?? classify(height, classArea);
  const regime = regimeOf(cls);
  const ground = areas[0];
  const largestFloor = Math.max(...areas);
  const openGround = s.plotArea - ground;
  const fire = fireRoadArea(s, regime, floors[0].ring);
  const planted = openGround - (fire ?? 0);
  let frontDist = Infinity, otherDist = Infinity;
  let worst = { measured: 0, limit: Infinity, margin: Infinity };
  floors.forEach((f, k) => {
    for (const p of f.ring) frontDist = Math.min(frontDist, vOf(s.front, p));
    otherDist = Math.min(otherDist, minDistToEdges(f.ring, s.ring, s.otherEdges));
    // overrunPosition = wholeTopFloor: the overrun stands over the whole top plate.
    const top = k === floors.length - 1 && PRM.overrunPosition() === 'wholeTopFloor' ? height : f.z1;
    const limit = Math.min(...f.ring.map((p) => s.limitAt(p)));
    if (limit - top < worst.margin) worst = { measured: top, limit, margin: limit - top };
  });
  const topRing = floors[floors.length - 1].ring;
  const topSquare = roofApplies(cls) ? largestSquare(s.front, topRing, 60, paramsOf('R-33-roof').minSide as number) : 0;
  const deckCore = roofApplies(cls) ? deckCoreOf(s.front, topRing, topSquare) : 'n/a';
  return {
    regime, cls, gfa, height, storeys, ground, largestFloor, openGround, planted, frontDist, otherDist, topSquare, deckCore,
    heightLine: { measured: worst.measured, limit: worst.limit },
    classArea, plantedKnown: fire !== null, parking,
    failures: fire === null ? ['fire-road ground could not be modelled (polygon clipping failed)'] : [],
  };
}

/** R-33-roof params.appliesTo: which class needs the roof deck ('highRise', 'extraLarge' or 'large' for either). */
function roofApplies(cls: DesignClass): boolean {
  const a = paramsOf('R-33-roof').appliesTo;
  return a === 'extraLarge' ? cls.extraLarge : a === 'large' ? cls.highRise || cls.extraLarge : cls.highRise;
}

/** Decision 2: the lift-core footprint, a DESIGN ASSUMPTION parameter; null until Amogh adds it. */
export function liftCoreArea(): number | null {
  return typeof parameterDefaults.liftCoreArea === 'number' ? (parameterDefaults.liftCoreArea as number) : null;
}

function deckCoreOf(f: Frame, top: Ring, square: number): Measure['deckCore'] {
  const deck = paramsOf('R-33-roof').minSide as number;
  if (square < deck - 1e-6) return 'no-room';
  const core = liftCoreArea();
  if (core === null) return 'not-set';
  try {
    return deckWithCore(f, top, deck, core);
  } catch (e) {
    if (e instanceof ClipError) return 'unknown';
    throw e;
  }
}

/** For the golden cases: a block on the regime footprint with stated totals. */
export function measureBlock(s: Site, d: { floors: number; gfa: number; height: number; topPlate?: number[]; plate?: Ring }): Measure {
  const cls = classify(d.height, d.gfa);
  const regime = regimeOf(cls);
  const rs = (s.regime[regime] ?? s.regime.small)!;
  // A stated plate (case coordinates) is used as given; otherwise the block fills the footprint.
  const ring = d.plate ? ccw(d.plate.map(s.toCanon)) : rs.footprint;
  const floors = Array.from({ length: d.floors }, (_, k) => ({ ring, z0: k * s.fh, z1: (k + 1) * s.fh }));
  const m = measureFloors(s, floors, cls);
  return {
    ...m, cls, regime, gfa: d.gfa, height: d.height, classArea: d.gfa,
    topSquare: d.topPlate ? Math.min(d.topPlate[0], d.topPlate[1]) : m.topSquare,
    deckCore: d.topPlate && roofApplies(cls) ? deckCoreOf(s.front, [[0, 0], [d.topPlate[0], 0], [d.topPlate[0], d.topPlate[1]], [0, d.topPlate[1]]] as Ring, Math.min(d.topPlate[0], d.topPlate[1])) : m.deckCore,
    parking: splitParking(d.gfa, s.use, s.units, s.avgFlatSize),
  };
}

/** R-55-cl41's working for this road width, from its bands in rules.json. */
function cl41Formula(w: number): string {
  const p = paramsOf('R-55-cl41') as { tallBands: { roadUnder?: number; roadTo?: number; fromCentreline?: number; fromBoundaryShareOfWidth?: number; fromBoundary?: number }[] };
  const [b1, b2, b3] = p.tallBands;
  if (w < b1.roadUnder!) return `${fmt(b1.fromCentreline!, 0)} - ${fmt(w, 1)} / 2`;
  if (w <= b2.roadTo!) return `${fmt(w, 1)} x ${fmt(b2.fromBoundaryShareOfWidth! * 100, 0)}%`;
  return `${fmt(b3.fromBoundary!, 0)} m`;
}

/** Pillar 1e: legal figures in labels come from rules.json, never typed in. */
const LAW = {
  hi: () => fmt(paramsOf('R-CLASS-HIGH').highRiseMinHeight as number, 0),
  xl: () => fmt(paramsOf('R-CLASS-XL').extraLargeMinArea as number, 0),
  minRoad: () => fmt(paramsOf('R-33-road').minRoad as number, 0),
  minFrontage: () => fmt(paramsOf('R-33-road').minFrontage as number, 0),
};

// ------------------------------------------------------------------- checks

/** A number as typed in rules.json: up to 2 decimals, no padding. */
const num = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 2 });
const fmt = (x: number, dp = 0) => x.toLocaleString('en-GB', { maximumFractionDigits: dp, minimumFractionDigits: dp });

/** One row per rule that applies to this design's regime and use. */
export function runChecks(s: Site, m: Measure): Check[] {
  const { active, off } = selectRules(s.zone.id, m.regime, s.use, s.active);
  const out: Check[] = [];
  const w = s.frontRoad.width;
  const row = (id: RuleId, label: string, status: Status, measured: number | null, limit: number | null, unit: string, compare: Check['compare']) =>
    out.push({ ruleId: id, label, status, measured, limit, unit, compare, source: ruleOf(id).source });
  const test = (id: RuleId, label: string, measured: number, limit: number, unit: string, compare: Check['compare']) =>
    row(id, label, cmp(measured, limit, compare), measured, limit, unit, compare);

  for (const r of off) row(r.id, `${r.name} (switched off)`, 'off', null, null, '', '<=');
  for (const r of active) {
    const id = r.id as RuleId;
    switch (id) {
      case 'Z10-FAR':
        // parameters.parkingCountsInFAR: false leaves the in-building parking out of the FAR figure.
        if (parameterDefaults.parkingCountsInFAR === false) test(id, `Floor area without parking within FAR ${num(s.zone.far)}`, m.gfa - m.parking.area, s.zone.far * s.plotArea, 'm2', '<=');
        else test(id, `Floor area within FAR ${num(s.zone.far)}`, m.gfa, s.zone.far * s.plotArea, 'm2', '<=');
        break;
      case 'Z10-OSR':
        test(id, `Open space at least ${num(s.zone.osr * 100)}% of floor area`, m.openGround, s.zone.osr * m.gfa, 'm2', '>=');
        break;
      case 'Z10-PLANTED':
      {
        const actual = parameterDefaults.plantedShareBasis === 'actualOpenSpace';
        const lim = plantedRequired(s.zone, m.gfa, m.openGround);
        const txt = `Planted ground at least ${num(s.zone.plantedShare * 100)}% of the ${actual ? 'actual open ground' : `required open space (${num(s.zone.osr * 100)}% of floor area)`}`;
        if (!m.plantedKnown) row(id, `${txt} (fire-road ground could not be modelled)`, 'manual', null, lim, 'm2', '>=');
        else test(id, txt, m.planted, lim, 'm2', '>=');
      }
        break;
      case 'Z10-USE-OFFICE':
      case 'Z10-USE-HOTEL': {
        const u = useCondition(s.use, { gfa: m.gfa, units: s.units, roadWidth: w, nearestStationM: s.nearestStationM });
        const up = paramsOf(id);
        const what = s.use === 'office' ? `Office over ${fmt(up.areaOver as number)} m2` : `Hotel over ${fmt(up.roomsOver as number)} rooms`;
        const needs = `needs a ${fmt(up.minRoad as number)} m road or a station within ${fmt(up.stationWithin as number)} m`;
        if (u.triggered === false) {
          if (s.use === 'office') row(id, `${what} ${needs}: not over ${fmt(up.areaOver as number)} m2`, 'pass', m.gfa, up.areaOver as number, 'm2', '<=');
          else row(id, `${what} ${needs}: not over ${fmt(up.roomsOver as number)} rooms`, 'pass', s.units, up.roomsOver as number, 'rooms', '<=');
        } else {
          const stn = s.nearestStationM === null ? 'station distance unknown' : `nearest station ${fmt(s.nearestStationM)} m`;
          row(id, `${what} needs a ${fmt(u.minRoad, 0)} m road or a station within ${fmt(u.station, 0)} m (${stn})`, u.status, w, u.minRoad, 'm', '>=');
        }
        break;
      }
      case 'R-CLASS-HIGH':
        if (m.regime === 'small') test(id, `Under ${LAW.hi()} m (not high-rise), to the highest part`, m.height, paramsOf(id).highRiseMinHeight as number, 'm', '<');
        break;
      case 'R-CLASS-XL':
        if (m.regime === 'small') test(id, `Under ${LAW.xl()} m2 (not extra-large)`, m.classArea, paramsOf(id).extraLargeMinArea as number, 'm2', '<');
        break;
      case 'R-33-road': {
        const rr = r33Road(w, s.frontage, m.gfa);
        test(id, `Road right-of-way at least ${rr.minRoad} m`, w, rr.minRoad, 'm', '>=');
        test(id, `Frontage on that road at least ${fmt(rr.minFrontage, 0)} m`, s.frontage, rr.minFrontage, 'm', '>=');
        break;
      }
      case 'R-33-onward':
        row(id, paramsOf(id).sameWidthClass ? 'The road connects onward to a road at least as wide (check on site)' : 'The road connects onward to a public road (check on site)', 'manual', null, null, '', '>=');
        break;
      case 'R-33-strip':
        row(id, `A strip at least ${fmt(paramsOf(id).minStripWidth as number, 1)} m wide runs from the road to the building (check the access layout)`, 'manual', null, paramsOf(id).minStripWidth as number, 'm', '>=');
        break;
      case 'R-33-cl3':
        row(id, `A ${fmt(paramsOf(id).minWidth as number, 1)} m fire road reaches the building: ${fireRoadTreatment().text}`, 'manual', null, paramsOf(id).minWidth as number, 'm', '>=');
        break;
      case 'R-33-2021':
      {
        const q = paramsOf(id) as Record<string, number>;
        row(id, `Fire-engine pad ${num(q.padWidth)} x ${num(q.padLength)} m and ambulance bay ${num(q.ambulanceWidth)} x ${num(q.ambulanceLength)} m within ${num(q.ambulanceMaxWalkToFireLift)} m of the fire lift`, 'manual', null, null, '', '>=');
      }
        break;
      case 'R-33-cl4':
      {
        const q = paramsOf(id);
        const side = q.includesRoadSide ? 'every boundary, road side included' : 'the side and rear boundaries';
        const base = q.includesBasement ? ' (above ground; the rule includes basements, the tool models none)' : '';
        test(id, `${num(q.distance as number)} m from ${side}${base}`, q.includesRoadSide ? Math.min(m.frontDist, m.otherDist) : m.otherDist, q.distance as number, 'm', '>=');
      }
        break;
      case 'R-33-cl6': {
        const g = openGroundRule(id, s.use, s.plotArea, m.largestFloor, m.openGround);
        test(id, `Open ground at least ${fmt(g.share * 100)}% of the plot (large building)`, m.openGround, g.limit, 'm2', '>=');
        break;
      }
      case 'R-33-roof':
        if (roofApplies(m.cls)) {
          const min = paramsOf(id).minSide as number;
          const deckText = `Clear roof deck at least ${fmt(min, 0)} x ${fmt(min, 0)} m (side of the largest square)`;
          const core = liftCoreArea();
          const coreText = core === null ? 'the assumed' : `${fmt(core)} m2`;
          // Decision 2: the deck must fit beside a lift core (a DESIGN ASSUMPTION, not law).
          if (m.topSquare < min - 1e-6) test(id, deckText, m.topSquare, min, 'm', '>=');
          else if (m.deckCore === 'not-set') row(id, `${deckText}; needs review: the lift core is not checked until the DESIGN ASSUMPTION liftCoreArea is added to rules.json`, 'manual', m.topSquare, min, 'm', '>=');
          else if (m.deckCore === 'fits') {
            row(id, `${deckText}, beside a lift core of ${coreText} (design assumption, not law)`, 'pass', m.topSquare, min, 'm', '>=');
            out[out.length - 1].assumes = `a ${coreText} lift core`;
          }
          else if (m.deckCore === 'no-room') row(id, `${deckText}; no room for it beside a lift core of ${coreText} (design assumption, not law)`, 'fail', m.topSquare, min, 'm', '>=');
          else row(id, `${deckText}; needs review: no placement beside a lift core of ${coreText} (design assumption) was found`, 'manual', m.topSquare, min, 'm', '>=');
        }
        break;
      case 'R-55-cl41': {
        const sb = cl41Setback(w, m.storeys, m.height);
        test(id, `Road setback from the boundary (road ${fmt(w, 1)} m)`, m.frontDist, sb.fromBoundary, 'm', '>=');
        break;
      }
      case 'R-55-cl44': {
        // Decision 1: the line is the lowest over every road given (limitAt). Several
        // roads, or a road on the map the user has not marked, leave a pass for review.
        const roadsText = s.roads.length > 1 ? `the lowest over ${s.roads.length} roads` : 'the road';
        const base = `Height within 2 x distance to the far side of ${roadsText}`;
        const why = [
          s.roads.length > 1 && 'needs review: clauses 45 and 46 may allow more (corner or two-road plot, computed conservatively)',
          s.unmarkedRoadNear && 'needs review: the map shows a road along a side not marked as a road; mark it or confirm it is not a public road',
          s.roadCheckPending && 'needs review: nearby roads not checked: zoom in to street level so the map can show small sois',
          s.roadJustInside && 'needs review: the map shows a road just inside your boundary; check the boundary',
        ].filter(Boolean).join('; ');
        // Ruling 3: a map road the user said is not public is recorded on the row.
        const confirmed = s.clearedEdges.length
          ? `; ${s.clearedEdges.length === 1 ? 'a mapped road along the plot' : `${s.clearedEdges.length} mapped roads along the plot`} confirmed by user as not a public road (named under your answers)`
          : '';
        const throughText = s.roadThroughConfirmed ? '; the road through the plot confirmed by user as not a public road' : '';
        if (PRM.overrunPosition() !== 'wholeTopFloor') row(id, `${base} (overrun position not modelled: top slab checked)${confirmed}${throughText}`, 'manual', m.heightLine.measured, m.heightLine.limit, 'm', '<=');
        else if (why && cmp(m.heightLine.measured, m.heightLine.limit, '<=') === 'pass') row(id, `${base}; ${why}${confirmed}${throughText}`, 'manual', m.heightLine.measured, m.heightLine.limit, 'm', '<=');
        else test(id, (why ? `${base}; ${why}` : base) + confirmed + throughText, m.heightLine.measured, m.heightLine.limit, 'm', '<=');
        break;
      }
      case 'R-55-cl33': {
        const g = openGroundRule(id, s.use, s.plotArea, m.largestFloor, m.openGround);
        test(id, `Open ground at least ${fmt(g.share * 100)}% of the largest floor`, m.openGround, g.limit, 'm2', '>=');
        break;
      }
      case 'BMA-52-1': {
        const g = openGroundRule(id, s.use, s.plotArea, m.largestFloor, m.openGround);
        test(id, 'Open ground at least 30% of the plot (Bangkok, residential)', m.openGround, g.limit, 'm2', '>=');
        break;
      }
      case 'BMA-55': {
        const lim = m.height > (paramsOf(id).heightOver as number) ? (paramsOf(id).distance as number) : 0;
        const all = paramsOf(id).allRound !== false;
        test(id, `Over ${num(paramsOf(id).heightOver as number)} m: ${num(paramsOf(id).distance as number)} m from ${all ? 'every boundary' : 'the side and rear boundaries'}`, all ? Math.min(m.frontDist, m.otherDist) : m.otherDist, lim, 'm', '>=');
        break;
      }
      case 'R-SMALL-SIDE':
        test(id, `${fmt(paramsOf(id).distance as number, 0)} m from side and rear boundaries (assumed)`, m.otherDist, paramsOf(id).distance as number, 'm', '>=');
        break;
      case 'PARK-BMA': {
        // Review F1: spaces PROVIDED inside the design against spaces REQUIRED; can fail.
        const pk = m.parking;
        const flats = s.use === 'condo' && pk.units !== null && s.avgFlatSize ? `, ${pk.units} flats of about ${fmt(s.avgFlatSize)} m2` : '';
        // S6 ruling: the per-flat rate, stated as the help text states it.
        const perFlat = s.use === 'condo' ? `; 1 space per flat of ${fmt(((paramsOf(id).perUse as Record<string, { minUnitArea: number } | null>).condo?.minUnitArea) ?? 60)} m2 or more (smaller flats add none; an assumed reading)` : '';
        const over = paramsOf(id).largeBuildingOver as number;
        const per = paramsOf(id).largeBuildingAreaPerSpace as number;
        const line = pk.large
          ? `; over ${fmt(over)} m2 of total floor area (assumed reading): at least 1 space per ${fmt(per)} m2 of non-parking floor area`
          : `; not over ${fmt(over)} m2 of total floor area (assumed reading)`;
        const unknownRate = (paramsOf(id).perUse as Record<string, unknown>)[s.use] === null ? `; ${paramsOf(id).perUseUnknown as string}` : '';
        // Ruling (3 Dec): every square metre that is not parking counts, so the split can leave 1 spare space.
        const spare = pk.provided > pk.required ? `, ${pk.provided - pk.required} spare space${pk.provided - pk.required === 1 ? '' : 's'} (no exact split: one space fewer would leave it short)` : '';
        const label = `Parking inside the building: ${pk.provided} spaces provided, ${pk.required} required${spare} (${fmt(pk.area)} m2, counted in floor area${flats})${perFlat}${line}${unknownRate}`;
        const minUnit = ((paramsOf(id).perUse as Record<string, { minUnitArea: number } | null>).condo?.minUnitArea) ?? 0;
        if (s.use === 'condo' && s.units !== null && !s.avgFlatSize && pk.flats < s.units * minUnit) {
          // Every flat entered is counted at minUnitArea or more (condoPerUnitParking note): they must fit.
          row(id, `${label}; the ${s.units} flats entered need ${fmt(s.units * minUnit)} m2 of flats at ${minUnit} m2 or more, this design has ${fmt(pk.flats)} m2`, 'fail', pk.flats, s.units * minUnit, 'm2', '>=');
        } else if (pk.status === 'manual') row(id, `${label}; the per-unit part needs the unit count`, 'manual', pk.provided, pk.required, 'spaces', '>=');
        else test(id, label, pk.provided, pk.required, 'spaces', '>=');
        break;
      }
      case 'EIA-FLAG': {
        const e = eiaFlag(m.parking.units, m.gfa);
        const ep = paramsOf(id);
        const what = e.flag ? `EIA report required (${fmt(ep.areaAtLeast as number, 0)} m2 or ${fmt(ep.unitsAtLeast as number, 0)} units or more)`
          : m.parking.units === null ? 'EIA report: needs the unit count'
          : `No EIA report needed (under ${fmt(ep.areaAtLeast as number, 0)} m2 and ${m.parking.units} units, under ${fmt(ep.unitsAtLeast as number, 0)})`;
        row(id, what, e.status, m.gfa, paramsOf(id).areaAtLeast as number, 'm2', '<');
        break;
      }
    }
  }
  return out;
}

// ------------------------------------------------------------------- search

interface Candidate {
  regime: Regime;
  floors: Design['floors'];
  m: Measure;
  checks: Check[];
  kind: string;
}

const WIDTHS = [1, 0.75, 0.55];
const DEPTHS = [1, 0.8, 0.6];

/**
 * The search's resolution. The default is what the engine uses; a finer one is used only by the
 * review script scripts/finer-search.test.ts to check Design A against a denser search.
 * widths: plate width as a fraction of the footprint's span along the road (centred);
 * depths: plate depth as a fraction of the deepest plate that fits; podiumFloors: podium heights tried (ascending);
 * towerWidths: tower width fractions over a full-width podium; prune: evaluate only the near-best
 * estimates (24 best, 10 least ground, 12 lowest near the best) instead of every candidate.
 */
export interface SearchResolution {
  widths: number[]; depths: number[]; podiumFloors: number[] | 'all'; towerWidths: number[]; prune: boolean;
  /** Review only (finer-search-ext): with prune off, evaluate in falling estimate order and stop once the
   *  estimate is below bestFirst x the best survivor's exact floor area (branch and bound). */
  bestFirst?: number;
  /** Search fix (ruling 4 Dec): a plate that fails only open-ground / area rules, while the next smaller
   *  step of the same plate passes, is solved for the plate that just fits (bisection of that scale). */
  refine?: boolean;
  /** Ruling (4 Dec): TIE_PREFERENCE orders near-equal designs (off = the old order: lower building first). */
  tiePreference?: boolean;
}
const LEGACY_PODIUMS = [2, 3, 4, 5, 6];
/** The search before the 4 Dec fix: podiums of 2 to 6 floors, whole steps only. Kept for comparison. */
export const LEGACY_RESOLUTION: SearchResolution = {
  widths: WIDTHS, depths: DEPTHS, podiumFloors: LEGACY_PODIUMS, towerWidths: [1, WIDTHS[2]], prune: true,
};
/** Ruling (4 Dec): every podium height below the building height; plates that just fit an area rule. */
export const DEFAULT_RESOLUTION: SearchResolution = {
  widths: WIDTHS, depths: DEPTHS, podiumFloors: 'all', towerWidths: [1, WIDTHS[2]], prune: true, refine: true, tiePreference: true,
};
let searchDefault: SearchResolution = DEFAULT_RESOLUTION;
/** Review scripts only: the resolution computeLocal's searches use (returns the previous one). */
export function setSearchResolution(r: SearchResolution): SearchResolution {
  const prev = searchDefault;
  searchDefault = r;
  return prev;
}
/** The rules a plate can fail by its size alone (open ground and planted ground): the refine step's trigger. */
const AREA_RULES: ReadonlySet<string> = new Set(['Z10-OSR', 'Z10-PLANTED', 'R-33-cl6', 'R-55-cl33', 'BMA-52-1']);
/** Bisection steps when solving for the plate that just fits (a step of 0.2 resolved to 0.2 / 2^7). */
const REFINE_STEPS = 7;

function bandPlate(s: Site, fp: Ring, f: number, v0: number, v1: number): Ring | null {
  const b = boundsUV(s.front, fp);
  const half = ((b.u1 - b.u0) * f) / 2;
  const uc = (b.u0 + b.u1) / 2;
  return intersect(fp, rectUV(s.front, uc - half - 1e-6, uc + half + 1e-6, v0, v1));
}

function stack(s: Site, plates: { ring: Ring; n: number }[]): Design['floors'] {
  const floors: Design['floors'] = [];
  for (const p of plates) for (let k = 0; k < p.n; k++) floors.push({ ring: p.ring, z0: floors.length * s.fh, z1: (floors.length + 1) * s.fh });
  return floors;
}

/** Largest depth D in [0, maxD] with ok(D), assuming ok is monotone (true then false). */
function maxDepth(maxD: number, ok: (d: number) => boolean): number {
  if (ok(maxD)) return maxD;
  let lo = 0, hi = maxD;
  for (let k = 0; k < 20; k++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Decision 5 (3 Dec): DESIGN ASSUMPTIONS, NOT LAW. Read from rules.json
 * parameters minFloorPlate (m2) and maxSlenderness (height / narrowest plate
 * width). Absent = no limit (null).
 */
export function designAssumptions(): { minFloorPlate: number | null; maxSlenderness: number | null } {
  const n = (k: string) => (typeof parameterDefaults[k] === 'number' ? (parameterDefaults[k] as number) : null);
  return { minFloorPlate: n('minFloorPlate'), maxSlenderness: n('maxSlenderness') };
}

/** Smallest plate area and narrowest plate width over a design's floors. */
export function plateStats(floors: Design['floors']): { smallest: number; narrowest: number } {
  return {
    smallest: Math.min(...floors.map((f) => area(f.ring))),
    narrowest: Math.min(...floors.map((f) => minWidth(f.ring))),
  };
}

/** Which design assumptions a candidate breaks (both can be true). */
function breaksAssumptions(floors: Design['floors'], height: number, off: string[] = []): { minFloorPlate: boolean; maxSlenderness: boolean } {
  const d = designAssumptions();
  const a = { minFloorPlate: off.includes('minFloorPlate') ? null : d.minFloorPlate, maxSlenderness: off.includes('maxSlenderness') ? null : d.maxSlenderness };
  if (a.minFloorPlate === null && a.maxSlenderness === null) return { minFloorPlate: false, maxSlenderness: false };
  const p = plateStats(floors);
  return {
    minFloorPlate: a.minFloorPlate !== null && p.smallest < a.minFloorPlate - 1e-6,
    maxSlenderness: a.maxSlenderness !== null && height > a.maxSlenderness * p.narrowest + 1e-9,
  };
}

/** Candidates the search evaluated and set aside, per design assumption (block 4). */
export interface AssumptionDrops { minFloorPlate: number; maxSlenderness: number }

/** The search's floor-area target (not a legal test): at most the cap, on the exact area. */
export const withinTarget = (gfa: number, cap: number) => gfa <= cap;

/**
 * Cut a sliver off the back (road-far side) of the top floor until the total
 * floor area meets the target. Only removes area inside the plate, so the
 * design stays inside its footprint; every check is re-run on the result.
 */
function trimToTarget(s: Site, floors: Design['floors'], target: number): Design['floors'] | null {
  const fl = floors.map((f) => ({ ...f }));
  const total = () => fl.reduce((a, f) => a + area(f.ring), 0);
  for (let i = 0; i < 8 && !withinTarget(total(), target); i++) {
    const top = fl[fl.length - 1];
    const b = boundsUV(s.front, top.ring);
    const cut = b.v1 - ((total() - target) / Math.max(b.u1 - b.u0, 1)) * 1.02 - 1e-4;
    const r = intersect(top.ring, rectUV(s.front, -1e4, 1e4, -1e4, cut));
    if (!r || area(r) < 36) return null;
    fl[fl.length - 1] = { ...top, ring: r };
  }
  return withinTarget(total(), target) ? fl : null;
}

/** A candidate dropped because a calculation failed or threw (decision 7). */
export interface Disqualified { regime: Regime; floors: number; gfa: number; reason: string }

export interface SearchStats { evaluated: number; maxOverEstimate: number }
export function search(s: Site, regime: Regime, res: SearchResolution = searchDefault): { survivors: Candidate[]; rejected: Candidate[]; disqualified: Disqualified[]; drops: AssumptionDrops; stats?: SearchStats } {
  const rs = s.regime[regime];
  if (!rs) return { survivors: [], rejected: [], disqualified: [], drops: { minFloorPlate: 0, maxSlenderness: 0 } };
  const fp = rs.footprint;
  const { u0, u1, v0, v1 } = rs.bounds;
  const w = s.frontRoad.width;
  const far = s.on('Z10-FAR') ? s.zone.far * s.plotArea : Infinity;
  // Floor-area ceilings the site already decides (they only get harder with
  // more area): the class line, the ย.10 office condition, MR33's 30,000 m2 line.
  let cap = regime === 'small' ? Math.min(far, PRM.underClassAreaMax()) : far;
  const uncapped = cap;
  if (s.on('Z10-USE-OFFICE') && s.use === 'office') {
    const u = useCondition('office', { gfa: Infinity, units: null, roadWidth: w, nearestStationM: s.nearestStationM });
    if (u.status === 'fail') cap = Math.min(cap, paramsOf('Z10-USE-OFFICE').areaOver as number);
  }
  if (regime === 'large' && s.on('R-33-road') && w < (paramsOf('R-33-road').minRoadOverLargeArea as number)) {
    cap = Math.min(cap, paramsOf('R-33-road').largeAreaOver as number);
  }
  const profileFor = new Map<number, ReturnType<typeof areaProfile>>();
  for (const f of [...res.widths, 1, ...res.towerWidths]) if (!profileFor.has(f)) {
    const half = ((u1 - u0) * f) / 2, uc = (u0 + u1) / 2;
    profileFor.set(f, areaProfile(s.front, fp, uc - half, uc + half));
  }
  let limitG = cap;
  const fits = (A: number, G: number, D = 0) => {
    const r = openRequired(s, regime, A, G, D);
    // 0.05 m2 under the cap: exact clipping can land a hair over a profile estimate.
    return G <= limitG - 0.05 && s.plotArea - A >= r.open && s.plotArea - A - r.fire >= r.planted;
  };
  // Candidates are generated as cheap estimates (area profiles); only the
  // best ones are clipped exactly and checked.
  // refine: the next smaller step of this plate (lo) and a candidate at any scale t between it and this one (hi).
  interface Refiner { lo: number; hi: number; at(t: number): Raw }
  interface Raw { kind: string; estG: number; estGround: number; n: number; build(): Design['floors'] | null; refine?: Refiner[]; legacy?: boolean }
  const raw: Raw[] = [];
  const faceFor = (h: number) => Math.max(v0, s.faceForHeight(h));

  const capped: Raw[] = [];
  for (const pass of cap < uncapped ? [uncapped, cap] : [cap]) {
  limitG = pass;
  raw.length = 0;
  for (let n = 1; n < 200; n++) {
    const H = s.heightOf(n);
    if (regime === 'small' && H >= PRM.highRiseMin()) break;
    const vf = faceFor(s.lineHeightOf(n));
    if (vf >= v1 - 1) break;
    // Straight blocks: every floor the same plate.
    res.widths.forEach((f, wi) => {
      const prof = profileFor.get(f)!;
      const D = maxDepth(v1 - vf, (d) => fits(prof.between(vf, vf + d), n * prof.between(vf, vf + d), d));
      // A block of width fraction fw and depth dd (m) from the height-line face.
      const block = (kind: string, fw: number, dd: number, estG: number, estGround: number): Raw => ({
        kind, estG, estGround, n,
        build: () => {
          const plate = bandPlate(s, fp, fw, vf, vf + dd);
          return plate ? stack(s, [{ ring: plate, n }]) : null;
        },
      });
      res.depths.forEach((k, ki) => {
        if (D * k <= 3) return;
        const A = prof.between(vf, vf + D * k);
        const c = block(`block ${n}F w${f} d${k}`, f, D * k, n * A, A);
        c.legacy = true;
        if (res.refine) {
          c.refine = [];
          const kLo = res.depths[ki + 1], fLo = res.widths[wi + 1];
          // Depth: between the next smaller depth step and this one, same width.
          if (kLo !== undefined && D * kLo > 3) c.refine.push({ lo: kLo, hi: k, at: (t) => block(`block ${n}F w${f} d${+t.toFixed(4)}`, f, D * t, c.estG, A) });
          // Width: between the next smaller width step and this one, same depth.
          if (fLo !== undefined) c.refine.push({ lo: fLo, hi: f, at: (t) => block(`block ${n}F w${+t.toFixed(4)} d${k}`, t, D * k, c.estG, A) });
        }
        raw.push(c);
      });
    });
    // Podium + tower: a lower podium nearer the road, the tower set back.
    for (const p of res.podiumFloors === 'all' ? Array.from({ length: n - 1 }, (_, i) => i + 1) : res.podiumFloors) {
      if (p >= n) break;
      const vp = faceFor(p * s.fh);
      const towerFloors = n - p;
      res.towerWidths.forEach((f, fi) => {
        const pf = profileFor.get(1)!, tf = profileFor.get(f)!;
        const Dp = maxDepth(v1 - vp, (d) => {
          const Ap = pf.between(vp, vp + d);
          return fits(Ap, p * Ap + towerFloors * tf.between(Math.max(vf, vp), vp + d), d);
        });
        if (Dp <= 3) return;
        const Ap = pf.between(vp, vp + Dp);
        const At = tf.between(Math.max(vf, vp), vp + Dp);
        if (At < 36) return;
        // A full-width podium dd (m) deep from its face, the tower of width fraction tw on it.
        const two = (kind: string, tw: number, dd: number, estG: number): Raw => ({
          kind, estG, estGround: Ap, n,
          build: () => {
            const podium = bandPlate(s, fp, 1, vp, vp + dd);
            const tower = podium ? bandPlate(s, podium, tw, vf, vp + dd) : null;
            return podium && tower && area(tower) >= 36 ? stack(s, [{ ring: podium, n: p }, { ring: tower, n: towerFloors }]) : null;
          },
        });
        const c = two(`podium ${p}F + tower ${towerFloors}F w${f}`, f, Dp, p * Ap + towerFloors * At);
        // A candidate the search before the 4 Dec fix also generated (podiums of 2 to 6 floors).
        c.legacy = LEGACY_PODIUMS.includes(p);
        if (res.refine) {
          c.refine = [];
          // Depth of podium and tower together: between the next smaller depth step and the deepest.
          const kLo = res.depths[1], fLo = res.towerWidths[fi + 1];
          if (kLo !== undefined && Dp * kLo > 3) c.refine.push({ lo: kLo, hi: 1, at: (t) => two(`podium ${p}F d${+t.toFixed(4)} + tower ${towerFloors}F w${f}`, f, Dp * t, c.estG) });
          // Tower width: between the next smaller tower width and this one.
          if (fLo !== undefined) c.refine.push({ lo: fLo, hi: f, at: (t) => two(`podium ${p}F + tower ${towerFloors}F w${+t.toFixed(4)}`, t, Dp, c.estG) });
        }
        raw.push(c);
      });
    }
  }

  // The largest over the cap; with the old search's candidates first, so its choice is kept (never worse).
  const overCap = (xs: Raw[]) => xs.filter((c) => c.estG > cap + 1).sort((a, b) => b.estG - a.estG || a.n - b.n).slice(0, 1);
  if (pass > cap) for (const c of [...overCap(raw.filter((x) => x.legacy)), ...overCap(raw)]) if (!capped.includes(c)) capped.push(c);
  }

  const survivors: Candidate[] = [];
  const rejected: Candidate[] = [];
  const disqualified: Disqualified[] = [];
  const drops: AssumptionDrops = { minFloorPlate: 0, maxSlenderness: 0 };
  const done = new Map<Raw, Candidate | null>();
  // Refine (ruling 4 Dec): for every candidate measured, its floor area and whether it meets the area rules
  // (no AREA_RULES failure, and not pushed into the extra-large class by its area alone).
  const areaFit = new Map<Raw, { gfa: number; ok: boolean }>();
  const evaluate = (c: Raw): Candidate | null => {
    if (done.has(c)) return done.get(c)!;
    done.set(c, null);
    let floors: Design['floors'] | null, m: Measure, checks: Check[];
    try {
      floors = c.build();
      if (!floors) return null;
      m = measureFloors(s, floors);
      if (m.regime !== regime) {
        if (regime === 'small' && m.cls.extraLarge && !m.cls.highRise) areaFit.set(c, { gfa: m.gfa, ok: false });
        return null; // class must match the regime it was built for
      }
      // Block 2: the exact area must meet the target the candidate was built for.
      // Exact clipping can land a little over the estimate: trim the top floor.
      const target = capped.includes(c) ? uncapped : cap;
      if (!withinTarget(m.gfa, target)) {
        floors = trimToTarget(s, floors, target);
        if (!floors) return null;
        m = measureFloors(s, floors);
        if (m.regime !== regime || !withinTarget(m.gfa, target)) return null;
      }
      checks = runChecks(s, m);
      areaFit.set(c, { gfa: m.gfa, ok: !checks.some((k) => k.status === 'fail' && AREA_RULES.has(k.ruleId)) });
    } catch (err) {
      // Decision 7: a calculation that throws disqualifies the candidate; never a silent 'manual'.
      disqualified.push({ regime, floors: c.n, gfa: c.estG, reason: `calculation threw: ${err instanceof Error ? err.message : String(err)}` });
      return null;
    }
    if (m.failures.length) {
      disqualified.push({ regime, floors: m.storeys, gfa: m.gfa, reason: m.failures.join('; ') });
      return null;
    }
    // Design assumptions (not law): such a design is simply not generated.
    const br = breaksAssumptions(floors, m.height, s.assumptionsOff);
    if (br.minFloorPlate) drops.minFloorPlate++;
    if (br.maxSlenderness) drops.maxSlenderness++;
    if (br.minFloorPlate || br.maxSlenderness) return null;
    const cand = { regime, floors, m, checks, kind: c.kind };
    (checks.some((k) => k.status === 'fail') ? rejected : survivors).push(cand);
    done.set(c, cand);
    return cand;
  };
  // Drop candidates whose estimated class belongs to the other regime.
  const matches = (c: Raw) => regimeOf(classify(s.heightOf(c.n), c.estG)) === regime;
  for (let i = raw.length - 1; i >= 0; i--) if (!matches(raw[i])) raw.splice(i, 1);
  // The largest design over a site-decided ceiling: evaluated only so the
  // panel can say which rule rules it out.
  for (const c of capped) evaluate(c);
  const byG = [...raw].sort((a, b) => b.estG - a.estG || a.n - b.n);
  if (!res.prune && res.bestFirst !== undefined) {
    const stats: SearchStats = { evaluated: 0, maxOverEstimate: 0 };
    let best = 0, nS = 0, nR = 0;
    for (const c of byG) {
      if (best > 0 && c.estG < res.bestFirst * best) break;
      evaluate(c);
      stats.evaluated++;
      const got = survivors.length > nS ? survivors[survivors.length - 1] : rejected.length > nR ? rejected[rejected.length - 1] : null;
      nS = survivors.length; nR = rejected.length;
      if (got && c.estG > 0) stats.maxOverEstimate = Math.max(stats.maxOverEstimate, got.m.gfa / c.estG);
      if (got && got === survivors[survivors.length - 1]) best = Math.max(best, got.m.gfa);
    }
    return { survivors, rejected, disqualified, drops, stats };
  }
  if (!res.prune) {
    for (const c of byG) evaluate(c);
    return { survivors, rejected, disqualified, drops };
  }
  // asBefore: exactly the old rule (stop going down once anything has passed); otherwise stop once
  // something in this list has passed.
  const prune = (list: Raw[], asBefore: boolean) => {
    const top = list[0]?.estG ?? 0;
    const byPlanted = list.filter((c) => c.estG >= 0.85 * top).sort((a, b) => a.estGround - b.estGround);
    for (const c of list.slice(0, 24)) evaluate(c);
    for (const c of byPlanted.slice(0, 10)) evaluate(c);
    // Nothing in this list passed among the best estimates: keep going down the list.
    const passed = (xs: Raw[]) => xs.some((c) => { const x = done.get(c); return !!x && survivors.includes(x); });
    let any = passed(list.slice(0, 24)) || passed(byPlanted.slice(0, 10));
    for (let i = 24; (asBefore ? survivors.length === 0 : !any) && i < list.length; i += 24) {
      const chunk = list.slice(i, i + 24);
      for (const c of chunk) evaluate(c);
      any = passed(chunk);
    }
    // Among the near-equal best, also try the lowest buildings (pick() prefers them).
    const bestS = Math.max(0, ...survivors.map((c) => c.m.gfa));
    for (const c of list.filter((x) => x.estG >= 0.97 * bestS && x.estG <= 1.01 * bestS).sort((a, b) => a.n - b.n).slice(0, 12)) evaluate(c);
  };
  // Search fix (4 Dec): the old search's own candidates are evaluated exactly as before, then the
  // whole list; so every design the old search evaluated is still evaluated (never worse).
  if (res.podiumFloors === 'all') prune(byG.filter((c) => c.legacy), true);
  prune(byG, res.podiumFloors !== 'all');
  if (res.refine) refine();
  return { survivors, rejected, disqualified, drops };

  /**
   * Ruling (4 Dec): a plate larger than the best legal design that fails only open-ground / area rules,
   * while the next smaller step of the same plate passes, is solved for the plate that just fits: the
   * scale between the two steps is bisected (every point measured and checked exactly). The three
   * largest such plates are refined, each along each of its scales.
   */
  function refine() {
    const best = () => Math.max(0, ...survivors.map((c) => c.m.gfa));
    // Fails the area rules only: every failing check is an area rule, or its area alone made it extra-large.
    const areaOnly = (c: Raw) => {
      const x = done.get(c);
      return x ? x.checks.every((k) => k.status !== 'fail' || AREA_RULES.has(k.ruleId)) : true;
    };
    const fitsArea = (r: Raw) => { evaluate(r); return areaFit.get(r)?.ok === true; };
    const near = [...areaFit].filter(([c, f]) => c.refine?.length && !f.ok && f.gfa > best() && areaOnly(c))
      .sort((a, b) => b[1].gfa - a[1].gfa).slice(0, 3);
    for (const [c, f] of near) for (const rf of c.refine!) {
      if (f.gfa <= best()) break;
      // The next smaller step must meet the area rules; the plate that just fits lies between the two.
      if (!fitsArea(rf.at(rf.lo))) continue;
      let lo = rf.lo, hi = rf.hi;
      for (let i = 0; i < REFINE_STEPS; i++) {
        const mid = (lo + hi) / 2;
        if (fitsArea(rf.at(mid))) lo = mid;
        else hi = mid;
      }
    }
  }
}

/**
 * Group A (3 Dec): what stops Design A from being larger. Two larger variants of A are measured and
 * checked exactly as candidates are: every floor plate 5% larger (scaled about its centre), and one
 * more floor on top. The rules they fail are the limit; design assumptions they break are named too.
 */
export interface LimitFinding { ruleIds: RuleId[]; labels: string[]; assumptions: string[]; variants: { name: string; gfa: number; fails: RuleId[] }[] }
export function limitsOf(s: Site, A: Candidate): LimitFinding {
  const scale = (r: Ring, k: number): Ring => {
    const c: Pt = [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
    return r.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k] as Pt);
  };
  const fp = s.regime[A.regime]?.footprint ?? null;
  // A larger plate grows sideways and away from the road only, inside the buildable ground: it can
  // neither cross a setback nor move nearer the road (so the height line is no worse).
  const back = (r: Ring) => rectUV(s.front, -1e5, 1e5, boundsUV(s.front, r).v0, 1e5);
  const grow = (r: Ring): Ring => {
    const big = scale(r, Math.sqrt(1.05));
    if (!fp) return big;
    return intersect(big, fp, back(r)) ?? r;
  };
  // No room inside the setbacks: 5% larger, still no nearer the road, so it names the boundary
  // distances and open ground it breaks, not the road setback or height line it never reached.
  const growOut = (r: Ring): Ring => intersect(scale(r, Math.sqrt(1.05)), back(r)) ?? r;
  const top = A.floors[A.floors.length - 1];
  const grown = A.floors.map((f) => ({ ...f, ring: grow(f.ring) }));
  const room = grown.reduce((a, f) => a + area(f.ring), 0) / A.floors.reduce((a, f) => a + area(f.ring), 0) - 1;
  const variants: { name: string; floors: Design['floors'] }[] = [
    room >= 0.01
      ? { name: 'every floor plate larger (up to 5%), inside the setbacks and no nearer the road', floors: grown }
      // No room to grow inside the buildable ground: the setbacks and height line are the limit; the
      // unclipped 5% plate shows which of them it breaks.
      : { name: 'every floor plate larger (up to 5%), no nearer the road', floors: A.floors.map((f) => ({ ...f, ring: growOut(f.ring) })) },
    { name: 'one more floor', floors: [...A.floors, { ring: top.ring, z0: top.z1, z1: top.z1 + (top.z1 - top.z0) }] },
  ];
  const nearFar = s.on('Z10-FAR') && A.m.gfa >= 0.99 * s.zone.far * s.plotArea;
  const ids = new Set<RuleId>(), labels = new Map<RuleId, string>(), assumptions = new Set<string>();
  const out: LimitFinding['variants'] = [];
  for (const v of variants) {
    try {
      const m = measureFloors(s, v.floors);
      let fails = runChecks(s, m).filter((k) => k.status === 'fail');
      // A variant that tips into a class this road does not allow fails because of the class line;
      // the large-building rules it then also fails follow from that, so only the class is named.
      if (m.regime !== A.regime && fails.some((k) => k.ruleId === 'R-33-road')) fails = fails.filter((k) => k.ruleId === 'R-33-road');
      // Ruling: FAR is never named unless A reaches it within 1%.
      if (!nearFar) fails = fails.filter((k) => k.ruleId !== 'Z10-FAR');
      for (const k of fails) { ids.add(k.ruleId); if (!labels.has(k.ruleId)) labels.set(k.ruleId, k.label); }
      const br = breaksAssumptions(v.floors, m.height);
      if (br.minFloorPlate) assumptions.add('minFloorPlate');
      if (br.maxSlenderness) assumptions.add('maxSlenderness');
      out.push({ name: v.name, gfa: m.gfa, fails: fails.map((k) => k.ruleId) });
    } catch {
      out.push({ name: v.name, gfa: NaN, fails: [] });
    }
  }
  return { ruleIds: [...ids], labels: [...ids].map((i) => labels.get(i)!), assumptions: [...assumptions], variants: out };
}

/** Ruling V3/V4: Design A's floor area for these inputs (analysis and search only: no B, mesh or limit). */
function largestA(ring: Ring, roads: Road[], o: Options): number {
  try {
    const s = analyse(ring, roads, o);
    if (!s.regime.small) return 0;
    const surv: Candidate[] = [];
    for (const r of s.regimes) surv.push(...search(s, r).survivors);
    return pick(surv, searchDefault.tiePreference === true)[0]?.m.gfa ?? 0;
  } catch {
    return NaN;
  }
}

/** The fronting road widened to `w2`, its near edge kept where it is (the centreline moves outward). */
function widened(ring: Ring, r: Road, w2: number): Road {
  const [a, b] = r.line as [Pt, Pt];
  const c: Pt = [ring.reduce((x, p) => x + p[0], 0) / ring.length, ring.reduce((y, p) => y + p[1], 0) / ring.length];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let n: Pt = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  if ((a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
  const d = (w2 - r.width) / 2;
  return { ...r, width: w2, line: [[a[0] + n[0] * d, a[1] + n[1] * d], [b[0] + n[0] * d, b[1] + n[1] * d]] as never };
}

/**
 * Ruling V3/V4 (3 Dec): what limits the plot, by test. Each candidate is relaxed alone (the fronting road
 * widened to the next legal threshold; each other road removed; the use rule; the class line; open
 * ground; planted ground and the fire ring; the height line; FAR; the road setback; the boundary
 * distances; the roof deck; each design assumption) and the search run again. A rule limits the plot if
 * Design A then grows by more than 1%. Named most effect first. When none does, the pair with the
 * largest joint effect among the leading candidates is named as "several rules together".
 */
export function limitByRelaxation(ring: Ring, roads: Road[], o: Options, s: Site, A: Candidate): LimitResult {
  const base = A.m.gfa;
  const on = (ids: RuleId[]) => ids.filter((id) => s.on(id));
  const off = (ids: RuleId[]): Options => ({ ...o, limits: 'now', active: { ...(o.active ?? {}), ...Object.fromEntries(ids.map((id) => [id, false])) } });
  type Try = { key: string; ruleIds: RuleId[]; label: string; run: () => number; opts?: Options; roads?: Road[] };
  const tries: Try[] = [];
  const front = roads.find((r) => r.fronting) ?? roads[0];
  const fw = front.width;
  const rr = paramsOf('R-33-road'), uo = paramsOf('Z10-USE-OFFICE');
  const thresholds: { w: number; id: RuleId }[] = [
    ...(s.on('R-33-road') ? [{ w: rr.minRoad as number, id: 'R-33-road' as RuleId }, { w: rr.minRoadOverLargeArea as number, id: 'R-33-road' as RuleId }] : []),
    ...(s.use === 'office' && s.on('Z10-USE-OFFICE') ? [{ w: uo.minRoad as number, id: 'Z10-USE-OFFICE' as RuleId }] : []),
  ].filter((t) => t.w > fw + 1e-9).sort((a, b) => a.w - b.w);
  if (thresholds.length) {
    const t = thresholds[0];
    const rs = roads.map((r) => (r === front ? widened(ring, r, t.w) : r));
    tries.push({ key: `road-${t.w}`, ruleIds: [t.id], label: `The ${fw} m road (a ${t.w} m road would allow more)`, run: () => largestA(ring, rs, { ...o, limits: 'now' }) });
  }
  roads.forEach((r, i) => {
    if (r === front) return;
    const rs = roads.filter((_, j) => j !== i);
    tries.push({ key: `other-road-${i}`, ruleIds: ['ROAD-OTHER' as RuleId], label: `The height line of the ${r.width} m road along another side`, run: () => largestA(ring, rs, { ...o, limits: 'now' }) });
  });
  const group = (key: string, ids: RuleId[]) => { const x = on(ids); if (x.length) tries.push({ key, ruleIds: x, label: '', run: () => largestA(ring, roads, off(x)) }); };
  group('use', ['Z10-USE-OFFICE']);
  group('class', ['R-33-road']);
  group('open', ['Z10-OSR', 'R-33-cl6', 'R-55-cl33', 'BMA-52-1']);
  group('planted', ['Z10-PLANTED', 'R-33-cl3']);
  group('height', ['R-55-cl44']);
  group('far', ['Z10-FAR']);
  group('road-setback', ['R-55-cl41']);
  group('boundary', ['R-33-cl4', 'R-SMALL-SIDE', 'BMA-55']);
  group('roof', ['R-33-roof']);
  const da = designAssumptions();
  for (const k of ['minFloorPlate', 'maxSlenderness'] as const) {
    if (da[k] !== null) tries.push({ key: `assume-${k}`, ruleIds: [], label: k, run: () => largestA(ring, roads, { ...o, limits: 'now', assumptionsOff: [...(o.assumptionsOff ?? []), k] }) });
  }
  const effects: LimitEffect[] = tries.map((t) => {
    const g = t.run();
    return { key: t.key, ruleIds: t.ruleIds, label: t.label, gfa: g, gain: Number.isFinite(g) && base > 0 ? g / base - 1 : 0 };
  }).sort((a, b) => b.gain - a.gain);
  const labelOf = (id: RuleId, e: LimitEffect) => e.label || (A.checks.find((k) => k.ruleId === id)?.label ?? id);
  const collect = (list: LimitEffect[]) => {
    const ids: RuleId[] = [], labels: string[] = [], assumptions: string[] = [];
    for (const e of list) {
      if (e.key.startsWith('assume-')) { assumptions.push(e.label); continue; }
      // The class line and the road widened are one limit (the road): name it once.
      for (const id of e.ruleIds) if (!ids.includes(id)) { ids.push(id); labels.push(labelOf(id, e)); }
    }
    return { ids, labels, assumptions };
  };
  // The road widened and the class line are one limit (the road): named once, as the road.
  const named = (list: LimitEffect[]) => {
    const k = list.map((e) => e.key)
    return k.some((x) => x.startsWith('road-')) ? k.filter((x) => x !== 'class') : k
  };
  const found = effects.filter((e) => e.gain > 0.01);
  if (found.length) {
    const c = collect(found);
    return { ruleIds: c.ids, labels: c.labels, assumptions: c.assumptions, together: false, keys: named(found), effects, variants: [] };
  }
  // Several rules together: the pair, among the leading candidates, whose joint relaxation helps most.
  const lead = effects.filter((e) => !e.key.startsWith('other-road') && !e.key.startsWith('road-') && !e.key.startsWith('assume-')).slice(0, 6);
  let best: { pair: [LimitEffect, LimitEffect]; g: number } | null = null;
  for (let i = 0; i < lead.length; i++) for (let j = i + 1; j < lead.length; j++) {
    const g = largestA(ring, roads, off([...lead[i].ruleIds, ...lead[j].ruleIds]));
    if (Number.isFinite(g) && (!best || g > best.g + 1e-6)) best = { pair: [lead[i], lead[j]], g };
  }
  const two = best && best.g > base * 1.01 ? best.pair : (effects.slice(0, 2) as [LimitEffect, LimitEffect]);
  const c = collect(two);
  return { ruleIds: c.ids, labels: c.labels, assumptions: c.assumptions, together: true, keys: named(two), effects, variants: [] };
}

/** The capacity with its binding read from the limit when first asked for. */
function lazyBinding(s: Site, getLimit: () => LimitResult | null): Output['capacity'] {
  const base = s.capacity;
  const c = { byEnvelope: base.byEnvelope, byFar: base.byFar, byClass: base.byClass } as Output['capacity'];
  Object.defineProperty(c, 'binding', { get: () => { const L = getLimit(); return L ? bindingOf(s, L) : base.binding; }, enumerable: true, configurable: true });
  return c;
}

/** S5 / V3: what binds, for the capacity line, from the limit found by test. */
function bindingOf(s: Site, limit: LimitResult): Output['capacity']['binding'] {
  const ids = limit.ruleIds as string[];
  if (ids[0] === 'Z10-FAR') return 'FAR';
  if (ids[0] === 'Z10-USE-OFFICE') return 'use';
  if (ids[0] === 'R-33-road') return s.regimes.includes('large') ? 'road' : 'class';
  return 'envelope';
}

/** Ruling V3/V4: the limit for a result the worker already sent (same inputs, same frame). */
export function computeLimit(input: Input): { limit: LimitResult | null; binding: Output['capacity']['binding'] | null } {
  const open = input.plot.coordinates[0].slice(0, -1) as LngLat[];
  const { ring } = toLocal(open);
  return computeLimitLocal(ring, input.roads, optionsOf(input, 'now'));
}

/** computeLimit on a plot already in local metres (review scripts time it on the random plots). */
export function computeLimitLocal(ring: Ring, roads: Road[], o: Options): { limit: LimitResult | null; binding: Output['capacity']['binding'] | null } {
  o = { ...o, limits: 'now' };
  const s = analyse(ring, roads, o);
  if (!s.regime.small) return { limit: null, binding: null };
  const surv: Candidate[] = [];
  for (const r of s.regimes) surv.push(...search(s, r).survivors);
  const A = pick(surv, searchDefault.tiePreference === true)[0];
  if (!A) return { limit: null, binding: null };
  const limit = limitByRelaxation(ring, roads, o, s, A);
  return { limit, binding: bindingOf(s, limit) };
}

/** A: most floor area. B: most planted ground within 10% of A, preferring the other regime. */
/** Ruling (3 Dec): how B differs meaningfully from A, in words; [] when it does not. Thresholds are
 *  the rules.json parameters bMinFloorsDiff, bMinPlantedDiff, bMinPlateDiff (design assumptions). */
export function bDifference(A: Candidate, B: Candidate): string[] {
  const n = (k: string) => parameterDefaults[k] as number;
  const out: string[] = [];
  const df = B.m.storeys - A.m.storeys;
  if (Math.abs(df) >= n('bMinFloorsDiff')) out.push(`${Math.abs(df)} ${df > 0 ? 'more' : 'fewer'} floors`);
  const rel = (b: number, a: number) => (a > 0 ? (b - a) / a : b > 0 ? Infinity : 0);
  const pct = (r: number) => (Number.isFinite(r) ? `${Math.round(Math.abs(r) * 100)}%` : 'some');
  // S13 (review 2): measured against the larger of A's planted ground and the planted ground A must have
  // (Z10: half the open space, so 2% of A's floor area; storeys x largest floor when no area is given), so
  // half a square metre is never "10% more". A legal A already has at least that much, so the base only
  // changes when the planted-ground rule is off.
  const areaA = A.m.gfa ?? (A.m.storeys ?? 0) * (A.m.largestFloor ?? 0);
  const need = areaA * (paramsOf('Z10-OSR').osrOfGfa as number) * (paramsOf('Z10-PLANTED').plantedShareOfOsr as number);
  const base = Math.max(A.m.planted, Number.isFinite(need) ? need : 0);
  const dp = base > 0 ? (B.m.planted - A.m.planted) / base : 0;
  if (Math.abs(dp) >= n('bMinPlantedDiff') - 1e-9) out.push(`${pct(dp)} ${dp > 0 ? 'more' : 'less'} planted ground`);
  const dl = rel(B.m.largestFloor, A.m.largestFloor);
  if (Math.abs(dl) >= n('bMinPlateDiff') - 1e-9) out.push(`a ${pct(dl)} ${dl > 0 ? 'larger' : 'smaller'} floor plate`);
  return out;
}

/**
 * Ruling (4 Dec, gate f): how near-equal designs are ordered. DESIGN ASSUMPTION, NOT LAW (a choice of
 * this tool, in no regulation). Not in rules.json, which this change may not edit.
 */
export const TIE_PREFERENCE = {
  id: 'tiePreference',
  name: 'Among designs within 1 m2 of the most floor area: a single block before a design with a set-back top, then the lower building',
  tolerance: 1,
  source: 'Amogh, ruling of 4 Dec (search fix, gate f). Not in any regulation.',
  status: 'DESIGN ASSUMPTION, NOT LAW',
} as const;
/** A design whose upper floors are set back from a lower part (podium and tower), not one block. */
const setBackTop = (c: Candidate) => typeof c.kind === 'string' && c.kind.startsWith('podium');

export function pick(all: Candidate[], tiePreference = true): Candidate[] {
  if (all.length === 0) return [];
  // A is chosen from all; B only from the candidates that differ meaningfully from A (ruling 3 Dec).
  // Ruling (3 Dec): the true maximum floor area. Ties within 1 m2: TIE_PREFERENCE (ruling 4 Dec):
  // a single block first, then the lower building.
  const best = (xs: Candidate[]) => {
    const top = Math.max(...xs.map((c) => c.m.gfa));
    return xs.filter((c) => c.m.gfa >= top - TIE_PREFERENCE.tolerance)
      .sort((a, b) => (tiePreference ? Number(setBackTop(a)) - Number(setBackTop(b)) : 0) || a.m.height - b.m.height || b.m.gfa - a.m.gfa)[0];
  };
  const A = best(all);
  const pool = all.filter((c) => c !== A && bDifference(A, c).length > 0);
  return pickB(A, pool, best);
}

function pickB(A: Candidate, all: Candidate[], best: (xs: Candidate[]) => Candidate): Candidate[] {
  const near = all.filter((c) => c !== A && c.m.gfa >= 0.9 * A.m.gfa && Math.abs(c.m.gfa - A.m.gfa) > 1);
  const other = all.filter((c) => c.regime !== A.regime);
  const mostPlanted = (xs: Candidate[]) => [...xs].sort((a, b) => b.m.planted - a.m.planted || b.m.gfa - a.m.gfa)[0];
  let B: Candidate | undefined;
  const nearOther = near.filter((c) => c.regime !== A.regime);
  if (nearOther.length) B = mostPlanted(nearOther);
  else if (other.length) B = best(other);
  else if (near.length) B = mostPlanted(near);
  else B = mostPlanted(all.filter((c) => c !== A && Math.abs(c.m.gfa - A.m.gfa) > 1));
  return B ? [A, B] : [A];
}

/** Floors per tier for a design whose upper floors are set back from a lower part (podium and tower). */
function tiersOf(c: Candidate): number[] | undefined {
  const t = /^podium (\d+)F.* \+ tower (\d+)F/.exec(c.kind);
  const lo = c.floors[0]?.ring, hi = c.floors[c.floors.length - 1]?.ring;
  // A tower as large as its podium is one block.
  return t && lo && hi && area(hi) < area(lo) - 0.01 ? [Number(t[1]), Number(t[2])] : undefined;
}

function toDesign(c: Candidate, id: 'A' | 'B', goal: string, toWorld: (p: Pt) => Pt): Design {
  const tiers = tiersOf(c);
  return {
    ...(tiers ? { tiers } : {}),
    id, goal, floors: c.floors.map((f) => ({ ...f, ring: f.ring.map(toWorld) })), regime: c.regime, cls: c.m.cls, gfa: c.m.gfa, height: c.m.height,
    openGround: c.m.openGround, plantedGround: c.m.planted,
    parking: { spaces: c.m.parking.spaces, area: c.m.parking.area, provided: c.m.parking.provided, required: c.m.parking.required },
    flats: { area: c.m.parking.flats, count: c.m.parking.units }, checks: c.checks,
  };
}

function goalOf(c: Candidate, role: 'A' | 'B', A?: Candidate): string {
  const cls = c.m.cls.highRise ? 'high-rise' : c.m.cls.extraLarge ? 'extra-large' : `under ${LAW.hi()} m and under ${LAW.xl()} m2`;
  const base = `${areaText(c.m.gfa)} m2 in ${floorsWords({ floors: c.floors, tiers: tiersOf(c) })}, ${heightText(c.m.height, c.m.cls.highRise, PRM.highRiseMin())} m, ${cls}`;
  // Review M6: a design checked with any rule switched off says so.
  const off = [...new Set(c.checks.filter((k) => k.status === 'off').map((k) => k.ruleId))];
  const offText = off.length ? ` Checked with ${off.length} rule${off.length === 1 ? '' : 's'} switched off: ${off.join(', ')}.` : '';
  if (role === 'A') return `Most floor area: ${base}.${offText}`;
  if (A && c.regime !== A.regime) return `Best design in the other size class: ${base}.${offText}`;
  // A/B ruling: B may come from beyond the 10% band; say which.
  if (A && c.m.gfa >= 0.9 * A.m.gfa - 1e-6) return `Most planted ground within 10% of A's area: ${base}.${offText}`;
  return `Most planted ground among the designs that differ from A: ${base}.${offText}`;
}

// --------------------------------------------------------------------- mesh

/** A linear height function h(p) = a·p + b over the plan. */
interface Plane { a: [number, number]; b: number }

function planesOf(s: Site, regime: Regime, shapeSwitches = false): Plane[] {
  const ratio = paramsOf('R-55-cl44').ratio as number;
  if (shapeSwitches) {
    // Moment 1: each shape rule can be off. With no height rule left, the block is
    // drawn flat at the height the height line reaches at the back of the plot.
    const planes: Plane[] = s.on('R-55-cl44') ? s.heightFrames.map((f) => ({
      a: [ratio * f.n[0], ratio * f.n[1]] as [number, number],
      b: ratio * (f.width - (f.n[0] * f.o[0] + f.n[1] * f.o[1])),
    })) : [];
    if (regime === 'small' && s.on('R-33-road')) planes.push({ a: [0, 0], b: PRM.highRiseMin() });
    if (!planes.length) planes.push({ a: [0, 0], b: refHeight(s) });
    return planes;
  }
  const planes: Plane[] = s.heightFrames.map((f) => ({
    // ratio * (n·(p - o) + width)
    a: [ratio * f.n[0], ratio * f.n[1]],
    b: ratio * (f.width - (f.n[0] * f.o[0] + f.n[1] * f.o[1])),
  }));
  if (regime === 'small') planes.push({ a: [0, 0], b: PRM.highRiseMin() });
  return planes;
}

const hAt = (pl: Plane, p: [number, number]) => pl.a[0] * p[0] + pl.a[1] * p[1] + pl.b;

/** Moment 1: the reference height of the unconstrained block: the height line at the plot's furthest corner. */
function refHeight(s: Site): number {
  return Math.max(...s.ring.map((p) => s.limitAt(p)));
}

/** Half-plane { p : g(p) <= 0 } for g = c·p + d, as a big rectangle; null = everywhere / nowhere. */
function halfPlaneLE(c: [number, number], d: number): Ring | 'all' | 'none' {
  const L = Math.hypot(c[0], c[1]);
  if (L < 1e-12) return d <= 1e-9 ? 'all' : 'none';
  const u: [number, number] = [c[0] / L, c[1] / L];
  const t: [number, number] = [-u[1], u[0]];
  const p0: [number, number] = [(-d * u[0]) / L, (-d * u[1]) / L];
  const B = 1e4;
  const P = (s: number, k: number): [number, number] => [p0[0] + t[0] * s - u[0] * k, p0[1] + t[1] * s - u[1] * k];
  return [P(-B, 0), P(B, 0), P(B, B), P(-B, B)].reverse() as Ring;
}

/**
 * LLD envelopeMesh: the allowed space over a class's footprint. Top = the
 * minimum of the road planes (and the flat 23 m cap in the small class): one
 * exactly planar piece per plane, triangulated with earcut; walls down to z 0
 * with a vertex wherever the governing plane changes along an edge.
 * Positions are local metres (x east, y north, z up).
 */
export function envelopeMesh(s: Site, regime: Regime, shapeSwitches = false): { positions: Float32Array; indices: Uint32Array } | null {
  const rs = s.regime[regime];
  if (!rs) return null;
  const fp = rs.footprint;
  const planes = planesOf(s, regime, shapeSwitches);
  const pos: number[] = [];
  const idx: number[] = [];
  const top = (p: [number, number]) => Math.min(...planes.map((pl) => hAt(pl, p)));

  planes.forEach((pi, i) => {
    const cuts: Ring[] = [];
    let empty = false;
    planes.forEach((pj, j) => {
      if (i === j || empty) return;
      // piece_i: h_i <= h_j  <=>  (a_i - a_j)·p + (b_i - b_j) <= 0; ties go to the lower index.
      const hp = halfPlaneLE([pi.a[0] - pj.a[0], pi.a[1] - pj.a[1]], pi.b - pj.b - (j < i ? 1e-9 : 0));
      if (hp === 'none') empty = true;
      else if (hp !== 'all') cuts.push(hp);
    });
    if (empty) return;
    for (const piece of cuts.length ? intersectAll(fp, ...cuts) : [fp]) {
      const base = pos.length / 3;
      const flat: number[] = [];
      for (const p of piece) {
        flat.push(p[0], p[1]);
        pos.push(p[0], p[1], hAt(pi, p));
      }
      for (const k of earcut(flat)) idx.push(base + k);
    }
  });

  // Walls: each footprint edge, split where two planes cross along it.
  for (let e = 0; e < fp.length; e++) {
    const A = fp[e];
    const B = fp[(e + 1) % fp.length];
    const ts = new Set<number>([0, 1]);
    for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) {
      const gA = hAt(planes[i], A) - hAt(planes[j], A);
      const gB = hAt(planes[i], B) - hAt(planes[j], B);
      if (gA * gB < 0) ts.add(gA / (gA - gB));
    }
    const pts = [...ts].sort((x, y) => x - y).map((t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t] as [number, number]);
    for (let k = 0; k + 1 < pts.length; k++) {
      const p = pts[k], q = pts[k + 1];
      const b = pos.length / 3;
      pos.push(p[0], p[1], 0, q[0], q[1], 0, q[0], q[1], top(q), p[0], p[1], top(p));
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  // Back to the caller's frame (review M1).
  for (let i = 0; i < pos.length; i += 3) {
    const w = s.toWorld([pos[i], pos[i + 1]]);
    pos[i] = w[0];
    pos[i + 1] = w[1];
  }
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx) };
}

// ------------------------------------------------------------------ compute

export interface Rejected {
  regime: Regime;
  gfa: number;
  height: number;
  /** Spaces provided inside the design and spaces required (ruling 3). */
  parking: { provided: number; required: number };
  checks: Check[];
}

export type EngineResult = Output & {
  rejected: Rejected | null;
  /** Candidates dropped because a calculation failed or threw, with the reason (decision 7). */
  disqualified: Disqualified[];
  /** Candidates set aside by each design assumption (block 4). */
  assumptionDrops: AssumptionDrops;
};

function appliedRules(s: Site, rejected: Candidate | null): AppliedRule[] {
  const w = s.frontRoad.width;
  const ids = new Set<RuleId>();
  for (const r of ['small', 'large'] as Regime[]) {
    const sel = selectRules(s.zone.id, r, s.use, s.active);
    for (const x of [...sel.active, ...sel.off]) ids.add(x.id as RuleId);
  }
  const fails = new Map<RuleId, Check>();
  for (const k of rejected?.checks ?? []) if (k.status === 'fail' && !fails.has(k.ruleId)) fails.set(k.ruleId, k);
  const out: AppliedRule[] = [];
  for (const r of ledger.rules) {
    const id = r.id as RuleId;
    if (!ids.has(id)) continue;
    let value: number | null = null, unit = '', formula = '';
    let note: string | undefined;
    switch (id) {
      case 'Z10-FAR': value = s.zone.far * s.plotArea; unit = 'm2'; formula = `${s.zone.far} x ${areaText(s.plotArea)} m2`; break;
      case 'Z10-OSR': value = s.zone.osr * 100; unit = '% of floor area'; formula = 'open ground / floor area'; break;
      case 'Z10-PLANTED': value = s.zone.plantedShare * 100; unit = '% of required open space'; formula = 'permeable, planted'; break;
      case 'Z10-USE-OFFICE': case 'Z10-USE-HOTEL': value = paramsOf(id).minRoad as number; unit = 'm road'; formula = `road >= ${paramsOf(id).minRoad} m or station <= ${paramsOf(id).stationWithin} m`;
        note = s.nearestStationM === null ? 'Nearest station distance unknown.' : `Nearest station ${fmt(s.nearestStationM)} m from the plot.`; break;
      case 'R-CLASS-HIGH': value = PRM.highRiseMin(); unit = 'm'; formula = 'height to the highest part, overrun included'; break;
      case 'R-CLASS-XL': value = paramsOf(id).extraLargeMinArea as number; unit = 'm2'; formula = 'total floor area'; break;
      case 'R-33-road': value = paramsOf(id).minRoad as number; unit = 'm'; formula = `road ${fmt(w, 1)} m, frontage ${fmt(s.frontage, 1)} m`; break;
      case 'R-33-cl4': value = paramsOf(id).distance as number; unit = 'm'; formula = 'from every boundary'; break;
      case 'R-55-cl41': value = cl41Setback(w, 3, 10).fromBoundary; unit = 'm from the boundary'; formula = cl41Formula(w); break;
      case 'R-55-cl44': value = s.heightAtV(0); unit = 'm at the boundary'; formula = `2 x (road ${fmt(w, 1)} m + distance back)`; break;
      case 'R-SMALL-SIDE': value = paramsOf(id).distance as number; unit = 'm'; formula = 'side and rear (assumed)'; break;
      case 'BMA-55': value = paramsOf(id).distance as number; unit = 'm'; formula = `over ${fmt(paramsOf(id).heightOver as number, 0)} m, all round`; break;
      default: break;
    }
    if (r.when.regime.length === 1 && r.when.regime[0] === 'large' && !s.regimes.includes('large')) {
      note = `Not applicable here: road ${fmt(w, 1)} m${s.frontage < (paramsOf('R-33-road').minFrontage as number) ? `, frontage ${fmt(s.frontage, 1)} m` : ''} rules out buildings of ${LAW.hi()} m or ${LAW.xl()} m2 and more (MR33 ข้อ 2).`;
    }
    if (s.use === 'hotel' && id === 'Z10-USE-HOTEL') note = 'Hotels are out of scope for this tool: no hotel design is searched or offered.';
    const f = fails.get(id);
    if (f) {
      const fv = rowValues(f);
      const extra = `The largest design the search rejected (${areaText(rejected!.m.gfa)} m2, ${fmt(rejected!.m.height, 1)} m) fails this: ${f.label}: measured ${fv.measured} ${f.unit}, needs ${f.compare} ${fv.limit}.`;
      note = note ? `${note} ${extra}` : extra;
    }
    out.push({ ruleId: id, name: r.name, value, unit, formula, source: r.source, ruleStatus: r.status, active: s.on(id), note });
  }
  return out;
}

/** compute() on a plot already in local metres (tests, and compute below). */
export function computeLocal(ring: Ring, roads: Road[], o: Options): EngineResult {
  const empty = (error: EngineError, s?: Site): EngineResult => ({
    rules: s ? appliedRules(s, null) : [], footprint: null, mesh: null,
    capacity: s?.capacity ?? { byEnvelope: 0, byFar: 0, byClass: null, binding: 'envelope' },
    designs: [], requestId: 0, origin: [0, 0], error, rejected: null, disqualified: [], assumptionDrops: { minFloorPlate: 0, maxSlenderness: 0 },
  });
  if (roads.length === 0) return empty('road-not-found');
  // Review F1: impossible inputs are refused, not computed.
  const bad = (o.units != null && (!Number.isInteger(o.units) || o.units < 0))
    || (o.avgFlatSize != null && !(o.avgFlatSize > 0))
    || (o.floorHeight != null && !(o.floorHeight > 0))
    || (o.overrun != null && !(o.overrun >= 0))
    || roads.some((r) => !(r.width > 0));
  if (bad) return empty('invalid-input');
  // Ruling 3 Dec: an average flat size under minAvgFlatSize (design assumption) is refused.
  const minFlat = typeof parameterDefaults.minAvgFlatSize === 'number' ? (parameterDefaults.minAvgFlatSize as number) : null;
  if (o.avgFlatSize != null && minFlat !== null && o.avgFlatSize < minFlat) return empty('flat-size-too-small');
  // Decision 7: hotels are out of scope (rules.json Z10-USE-HOTEL note).
  if (o.use === 'hotel') return empty('use-out-of-scope');
  let s: Site;
  try {
    s = analyse(ring, roads, o);
  } catch (e) {
    // Review M1: a clipping failure is its own error, never "nothing buildable".
    if (e instanceof ClipError) return empty('clipping-failed');
    throw e;
  }
  // Decision 4 (3 Dec): hotels are out of scope. Their rules stay in rules.json.
  if (s.use === 'hotel') return empty('no-legal-design', s);
  if (o.meshOnly) {
    // Moment 1: one step of the rules cutting the space. No design search.
    const regime = o.meshRegime ?? 'small';
    const rs = s.regime[regime];
    const ratio = paramsOf('R-55-cl44').ratio as number;
    return {
      ...empty(rs ? (null as never) : 'no-footprint', s),
      error: rs ? null : 'no-footprint',
      mesh: rs ? envelopeMesh(s, regime, true) : null,
      shape: {
        regime,
        frontSetback: rs?.dFront ?? null,
        otherClearance: rs?.dOther ?? null,
        footprintArea: rs?.area ?? 0,
        heightAtFrontFace: s.on('R-55-cl44') && rs ? ratio * (s.frontRoad.width + rs.dFront) : null,
        classCap: regime === 'small' && s.on('R-33-road') ? PRM.highRiseMin() : null,
        refHeight: refHeight(s),
      },
    };
  }
  if (!s.regime.small) return { ...empty('no-footprint', s), footprintNote: noFootprintReason(s) };
  const survivors: Candidate[] = [];
  const rejected: Candidate[] = [];
  const disqualified: Disqualified[] = [];
  const assumptionDrops: AssumptionDrops = { minFloorPlate: 0, maxSlenderness: 0 };
  for (const r of s.regimes) {
    const x = search(s, r);
    survivors.push(...x.survivors);
    rejected.push(...x.rejected);
    disqualified.push(...x.disqualified);
    assumptionDrops.minFloorPlate += x.drops.minFloorPlate;
    assumptionDrops.maxSlenderness += x.drops.maxSlenderness;
  }
  if (disqualified.length) {
    console.warn(`engine: ${disqualified.length} candidate(s) disqualified:`, [...new Set(disqualified.map((d) => d.reason))].join(' | '));
  }
  const picked = pick(survivors, searchDefault.tiePreference === true);
  // Ruling V3/V4: what limits the plot, by test (each rule relaxed alone). The worker asks for it
  // 'later' and sends it after the result, so the screen is never blocked.
  const later = o.limits === 'later';
  // Computed on first read (the sentence, the capacity line): the extra searches are paid only by a
  // caller that uses them. The result is the same whenever it is read.
  let limitMemo: LimitResult | null | undefined;
  const getLimit = (): LimitResult | null => {
    if (limitMemo === undefined) limitMemo = picked.length && !later ? limitByRelaxation(ring, roads, o, s, picked[0]) : null;
    return limitMemo;
  };
  // S5 / S10 (review 2): "the allowed space" is the largest design the shape and open-ground rules allow
  // with the amount caps (FAR, the office use rule) switched off: a real search, not an estimate, so it
  // counts every road's height line, the fire ring, planted ground and the plate assumptions, and it is
  // never below Design A. Only when FAR or the office rule is on and could bind.
  if (picked.length && (s.on('Z10-FAR') || s.on('Z10-USE-OFFICE'))) {
    const s2 = analyse(ring, roads, { ...o, active: { ...(o.active ?? {}), 'Z10-FAR': false, 'Z10-USE-OFFICE': false } });
    let best = picked[0].m.gfa;
    if (s2.regime.small) for (const r of s2.regimes) for (const c of search(s2, r).survivors) best = Math.max(best, c.m.gfa);
    s.capacity = { ...s.capacity, byEnvelope: best };
  } else if (picked.length) {
    s.capacity = { ...s.capacity, byEnvelope: Math.max(s.capacity.byEnvelope, picked[0].m.gfa) };
  }
  const bestRejected = [...rejected].filter((c) => c.m.gfa > (picked[0]?.m.gfa ?? 0)).sort((a, b) => b.m.gfa - a.m.gfa)[0] ?? null;
  // Review M10: dropped candidates are named in the result, not only logged.
  const nd = disqualified.length;
  const droppedText = nd
    ? ` ${nd} candidate design${nd === 1 ? ' was' : 's were'} dropped because a calculation failed (${[...new Set(disqualified.map((d) => d.reason))].join('; ')}); a better design may exist.`
    : '';
  // Pillar 1c: a lone design says why there is no B.
  // Ruling (3 Dec): B needs a meaningful difference; its card says which one qualified it.
  const P = (k: string) => parameterDefaults[k] as number;
  const loneText = picked.length === 1
    ? ` Only one design is shown: no meaningfully different design passes the rules (a second design needs ${P('bMinFloorsDiff')} or more floors more or fewer, or ${Math.round(P('bMinPlantedDiff') * 100)}% or more difference in planted ground or floor plate area; a design assumption, not law).`
    : '';
  const whyB = picked.length === 2 ? ` Shown because it differs from A by ${bDifference(picked[0], picked[1]).join(', and ')}.` : '';
  const designs = picked.map((c, i) => toDesign(c, i === 0 ? 'A' : 'B', goalOf(c, i === 0 ? 'A' : 'B', picked[0]) + (i === 0 ? loneText : whyB) + droppedText, s.toWorld));
  const usedRegime = picked[0]?.regime ?? 'small';
  const pieces = footprintPieces(s.ring, s.ring.map((_, i) => (s.frontEdges.includes(i) ? s.dist[usedRegime].f : s.dist[usedRegime].o)));
  const footprintNote = pieces.count > 1
    ? `The setbacks split the buildable ground into ${pieces.count} pieces (${areaText(pieces.total)} m2 in all); designs use the largest (${areaText(s.regime[usedRegime]!.area)} m2).`
    : null;
  const result: EngineResult = {
    rules: appliedRules(s, bestRejected),
    footprint: s.regime.small.footprint.map(s.toWorld),
    // The allowed space of design A's class (the small class when nothing is offered).
    mesh: envelopeMesh(s, picked[0]?.regime ?? 'small'),
    capacity: lazyBinding(s, getLimit),
    designs,
    requestId: 0,
    origin: [0, 0],
    error: designs.length ? null : 'no-legal-design',
    rejected: bestRejected ? { regime: bestRejected.regime, gfa: bestRejected.m.gfa, height: bestRejected.m.height, parking: { provided: bestRejected.m.parking.provided, required: bestRejected.m.parking.required }, checks: bestRejected.checks } : null,
    disqualified,
    assumptionDrops,
    footprintNote,
    limit: null as LimitResult | null,
    limitPending: later && picked.length > 0,
  };
  Object.defineProperty(result, 'limit', { get: getLimit, enumerable: true, configurable: true });
  return result;
}

/** Pillar 1c: which setback leaves nothing buildable, in words, with the width or depth needed. */
function noFootprintReason(s: Site): string {
  const { f, o } = s.dist.small;
  const only = (front: number, other: number) => buildableFootprint(s.ring, s.ring.map((_, i) => (s.frontEdges.includes(i) ? front : other)));
  const n = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 1 });
  if (o > 0 && !only(0, o)) {
    // C11: the real minimum width: both side distances plus the narrowest strip that gives the smallest
    // footprint the tool models (36 m2) over the depth the road setback and the rear distance leave.
    const b = boundsUV(s.front, s.ring);
    const depth = b.v1 - b.v0 - f - o;
    if (depth <= 0) return `Nothing can be built: keeping ${n(o)} m from each side boundary and ${n(f)} m from the road leaves no ground. Draw a wider and deeper plot.`;
    const minW = Math.ceil((2 * o + 36 / depth) * 10 - 1e-9) / 10;
    return `Nothing can be built: keeping ${n(o)} m from each side boundary leaves no ground. With ${n(depth)} m of depth left after the road setback and the rear distance, the plot needs to be at least ${n(minW)} m wide for the smallest footprint the tool models (36 m2). Draw a wider plot.`;
  }
  if (f > 0 && !only(f, 0)) {
    return `Nothing can be built: the road setback of ${n(f)} m leaves no ground. Draw a deeper plot.`;
  }
  return `Nothing can be built: the road setback of ${n(f)} m and ${n(o)} m from the other boundaries together leave less than 36 m2. Draw a deeper or wider plot.`;
}

/** The engine options for an input (shared by compute and computeLimit, so both see the same plot). */
function optionsOf(input: Input, limits: 'now' | 'later'): Options {
  return {
    use: input.use, units: input.units, avgFlatSize: input.avgFlatSize ?? null, unmarkedRoadNear: input.unmarkedRoadNear ?? false, clearedEdges: input.clearedEdges ?? [], roadThroughConfirmed: input.roadThroughConfirmed ?? false, roadCheckPending: input.roadCheckPending ?? false, roadJustInside: input.roadJustInside ?? false, nearestStationM: input.nearestStationM, zone: input.zone,
    floorHeight: input.floorHeight, overrun: input.overrun, active: input.active,
    meshOnly: input.meshOnly, meshRegime: input.meshRegime, limits,
  };
}

/** LLD compute(input): the drawn plot in lng/lat, roads already in the same local frame. */
export function compute(input: Input): EngineResult {
  const open = input.plot.coordinates[0].slice(0, -1) as LngLat[];
  const { ring, origin } = toLocal(open);
  const out = computeLocal(ring, input.roads, optionsOf(input, input.limits ?? 'now'));
  // Object.assign keeps the lazy limit (a spread would compute it here).
  return Object.assign(out, { origin });
}
