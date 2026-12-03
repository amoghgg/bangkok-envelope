// One pure function per rule formula. Numbers come from src/rules/rules.json
// (read through the ledger), never typed in here, except where noted.
import { ledger, parameterDefaults } from '../rules/schema';
import type { Check, DesignClass, Regime, RuleId, Use } from './types';

const EPS = 1e-6;

type Params = Record<string, unknown>;
export function paramsOf(id: RuleId): Params {
  const r = ledger.rules.find((x) => x.id === id);
  if (!r) throw new Error(`rule ${id} missing from rules.json`);
  return r.params as Params;
}
export const ruleOf = (id: RuleId) => ledger.rules.find((x) => x.id === id)!;

const P = {
  high: () => paramsOf('R-CLASS-HIGH').highRiseMinHeight as number,
  xl: () => paramsOf('R-CLASS-XL').extraLargeMinArea as number,
  perSpace: () => parameterDefaults.parkingAreaPerSpace as number,
};

export type Status = Check['status'];

/** status for "measured cmp limit", with the LLD §10 tolerance. */
export function cmp(measured: number, limit: number, c: Check['compare']): 'pass' | 'fail' {
  if (c === '<=') return measured <= limit + EPS ? 'pass' : 'fail';
  if (c === '>=') return measured >= limit - EPS ? 'pass' : 'fail';
  return measured < limit ? 'pass' : 'fail';
}

export function designHeight(floors: number, floorHeight: number, overrun: number, overrunCounts = true): number {
  return floors * floorHeight + (overrunCounts ? overrun : 0);
}

/** R-CLASS-HIGH, R-CLASS-XL. Class is derived, never input. */
export function classify(height: number, gfa: number): DesignClass {
  // Extra-large: total floor area NOT strictly under 10,000 m2, on the unrounded value (block 2, 3 Dec).
  // R-CLASS-HIGH / R-CLASS-XL params.comparison: '>=' (at or over the line) or '>'.
  const hiCmp = paramsOf('R-CLASS-HIGH').comparison, xlCmp = paramsOf('R-CLASS-XL').comparison;
  return {
    highRise: hiCmp === '>' ? height > P.high() + EPS : height >= P.high() - EPS,
    extraLarge: xlCmp === '>' ? gfa > P.xl() : gfa >= P.xl(),
  };
}

export function regimeOf(cls: DesignClass): Regime {
  return cls.highRise || cls.extraLarge ? 'large' : 'small';
}

/** R-33-road: road width and frontage for a large building, and which regimes exist. */
export function r33Road(roadWidth: number, frontage: number, gfa: number) {
  const p = paramsOf('R-33-road');
  const minRoad = gfa > (p.largeAreaOver as number) ? (p.minRoadOverLargeArea as number) : (p.minRoad as number);
  const minFrontage = p.minFrontage as number;
  const roadOk = roadWidth >= minRoad - EPS;
  const frontOk = frontage >= minFrontage - EPS;
  const largeExists = roadWidth >= (p.minRoad as number) - EPS && frontOk;
  return {
    minRoad,
    minFrontage,
    roadOk,
    frontOk,
    status: (roadOk && frontOk ? 'pass' : 'fail') as Status,
    regimes: (largeExists ? ['small', 'large'] : ['small']) as Regime[],
  };
}

/** R-55-cl41: road setback, metres from the plot boundary. */
export function cl41Setback(roadWidth: number, storeys: number, height: number) {
  const p = paramsOf('R-55-cl41') as {
    general: { roadUnder: number; fromCentreline: number };
    tallTrigger: { storeysOver: number; heightOver: number };
    tallBands: { roadUnder?: number; roadFrom?: number; roadTo?: number; roadOver?: number; fromCentreline?: number; fromBoundaryShareOfWidth?: number; fromBoundary?: number }[];
  };
  const tall = storeys > p.tallTrigger.storeysOver || height > p.tallTrigger.heightOver + EPS;
  const half = roadWidth / 2;
  let d = 0;
  if (tall) {
    const [b1, b2, b3] = p.tallBands;
    if (roadWidth < b1.roadUnder! - EPS) d = b1.fromCentreline! - half;
    else if (roadWidth <= b2.roadTo! + EPS) d = roadWidth * b2.fromBoundaryShareOfWidth!;
    else d = b3.fromBoundary!;
  } else if (roadWidth < p.general.roadUnder - EPS) {
    d = p.general.fromCentreline - half;
  }
  return { tall, fromBoundary: Math.max(0, d) };
}

/** Z10-USE-OFFICE / Z10-USE-HOTEL. Condo has no use condition in ย.10. */
export function useCondition(
  use: Use,
  q: { gfa: number; units: number | null; roadWidth: number; nearestStationM: number | null },
): { applies: boolean; triggered: boolean | null; minRoad: number; station: number; status: Status } {
  if (use === 'condo') return { applies: false, triggered: false, minRoad: 0, station: 0, status: 'pass' };
  const p = paramsOf(use === 'office' ? 'Z10-USE-OFFICE' : 'Z10-USE-HOTEL');
  const minRoad = p.minRoad as number;
  const station = p.stationWithin as number;
  const triggered = use === 'office'
    ? q.gfa > (p.areaOver as number) + EPS
    : q.units === null ? null : q.units > (p.roomsOver as number);
  const base = { applies: true, triggered, minRoad, station };
  if (triggered === false) return { ...base, status: 'pass' };
  const roadOk = q.roadWidth >= minRoad - EPS;
  const stationOk = q.nearestStationM !== null && q.nearestStationM <= station + EPS;
  if (roadOk || stationOk) return { ...base, status: 'pass' };
  // params.unknownRooms / unknownStation: the status when the count or the distance is unknown.
  if (triggered === null) return { ...base, status: ((p.unknownRooms as Status | undefined) ?? 'manual') };
  if (q.nearestStationM === null) return { ...base, status: ((p.unknownStation as Status | undefined) ?? 'manual') };
  return { ...base, status: 'fail' };
}

/** R-33-roof: a high-rise needs a clear 10 x 10 m roof deck. */
export function roofDeck(highRise: boolean, sideA: number, sideB: number) {
  const min = paramsOf('R-33-roof').minSide as number;
  return { applies: highRise, min, status: (highRise ? cmp(Math.min(sideA, sideB), min, '>=') : 'off') as Status };
}

/** R-55-cl33, R-33-cl6, BMA-52-1: required open ground. */
export function openGroundRule(ruleId: string, use: Use, plotArea: number, largestFloor: number, openGround: number) {
  const p = paramsOf(ruleId as RuleId);
  const share = (p.share as number | undefined) ?? (p.shareByUse as Record<Use, number>)[use];
  const basis = p.basis === 'largestFloor' ? largestFloor : plotArea;
  const limit = share * basis;
  return { share, basis: p.basis as string, limit, status: cmp(openGround, limit, '>=') };
}

/** Z10-OSR + Z10-PLANTED. Surface parking is open but not planted. */
export function plantedCheck(openGround: number, surfaceParkingSpaces: number, gfa: number, osr = 0.04, plantedShare = 0.5) {
  // Z10-PLANTED params: open-air parking counts as open ground (openAirParkingIsOpen) but is
  // not planted (openAirParkingIsPlanted), so it comes off the planted ground only then.
  const zp = paramsOf('Z10-PLANTED');
  const deduct = zp.openAirParkingIsOpen !== false && zp.openAirParkingIsPlanted !== true;
  const available = openGround - (deduct ? surfaceParkingSpaces * P.perSpace() : 0);
  const required = plantedShare * osr * gfa;
  return { available, required, status: cmp(available, required, '>=') };
}

/** R-33-cl4: 6 m from every boundary, basement included. */
export function basementClearance(aboveGround: number, basement: number) {
  const d = paramsOf('R-33-cl4').distance as number;
  return { limit: d, status: cmp(Math.min(aboveGround, basement), d, '>=') };
}

/** BMA-55: 2 m all round once over 15 m. */
export function bma55(height: number, minDistance: number) {
  const p = paramsOf('BMA-55');
  const limit = height > (p.heightOver as number) + EPS ? (p.distance as number) : 0;
  return { limit, status: cmp(minDistance, limit, '>=') };
}

/**
 * PARK-BMA. Required spaces; 'manual' when part of the rule cannot be evaluated.
 * Decision 5 (3 Dec): the large-building line is measured on TOTAL building
 * area (an assumed reading); decision 6: the 1-per-120 rate on non-parking area.
 */
export function parkingFor(use: Use, nonParkingGfa: number, units: number | null, totalGfa = nonParkingGfa) {
  const p = paramsOf('PARK-BMA');
  const largeBuilding = totalGfa > (p.largeBuildingOver as number) + EPS;
  const byArea = Math.ceil(nonParkingGfa / (p.largeBuildingAreaPerSpace as number) - 1e-9);
  const perUse = (p.perUse as Record<Use, { spacesPerUnit: number } | null>)[use];
  let spaces = 0;
  let status: Status = 'pass';
  // parameters.condoPerUnitParking: false drops the per-unit rate (only the 1-per-120 floor applies).
  if (perUse && parameterDefaults.condoPerUnitParking !== false) {
    const unitPart = units === null ? null : units * perUse.spacesPerUnit;
    if (unitPart === null) status = 'manual';
    spaces = Math.max(largeBuilding ? byArea : 0, unitPart ?? 0);
  } else if (largeBuilding) {
    spaces = byArea; // office/hotel: the 1-per-120 floor only (RULES.md, CHALLENGE F.21)
  } else {
    status = 'manual';
  }
  return { largeBuilding, spaces, area: spaces * P.perSpace(), status };
}

/** EIA-FLAG: informational. Flagged means an EIA report is needed (manual). */
export function eiaFlag(units: number | null, gfa: number) {
  const p = paramsOf('EIA-FLAG');
  const flag = (units !== null && units >= (p.unitsAtLeast as number)) || gfa >= (p.areaAtLeast as number) - EPS;
  return { flag, status: (flag || units === null ? 'manual' : 'pass') as Status };
}

/**
 * Parking inside the building, counted in floor area: the largest whole
 * non-parking area F whose total F + parking fits under `total`.
 * Basis from parameters.parkingBasis.
 */
export function splitParking(total: number, use: Use, units: number | null, avgFlatSize: number | null = null) {
  const basis = parameterDefaults.parkingBasis as string;
  const per = P.perSpace();
  // Block 3: with an average flat size, the count follows the flat area itself.
  const u = (F: number) => (avgFlatSize ? Math.ceil(F / avgFlatSize - 1e-9) : units);
  // S6 ruling (3 Dec, ASSUMED): one space per flat of 60 m2 or more; flats under 60 m2 add nothing to
  // that count (the 1-per-120 m2 floor still applies). Only the parking count uses this; `units` stays all flats.
  const minUnit = ((paramsOf('PARK-BMA').perUse as Record<string, { minUnitArea?: number } | null>).condo?.minUnitArea ?? 0) as number;
  const uPark = (F: number) => (avgFlatSize ? (avgFlatSize >= minUnit - 1e-9 ? u(F) : 0) : units);
  if (basis === 'totalGfa') {
    const pk = parkingFor(use, total, u(total));
    const provided = Math.min(pk.spaces, Math.floor(total / per + 1e-9));
    return { flats: Math.max(0, Math.floor(total - provided * per)), spaces: provided, area: provided * per, required: pk.spaces, provided, status: pk.status, units: u(total), large: pk.largeBuilding };
  }
  // S8 (review 2): everything that is not parking is non-parking floor area, so there is no area left
  // over to forget. The building provides the fewest whole spaces p that meet the requirement on its
  // own non-parking area (total - p spaces); if no p fits, it provides all it can and fails PARK-BMA.
  const maxP = Math.floor(total / per + 1e-9);
  const at = (p: number) => parkingFor(use, total - p * per, uPark(total - p * per), total);
  // at(p).spaces - p only falls as p rises, so the fewest p that meets it is found by bisection.
  let lo = 0, hi = maxP;
  if (at(hi).spaces > hi) lo = hi;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (at(mid).spaces <= mid) hi = mid; else lo = mid + 1; }
  const p = lo;
  const pk = at(p);
  const provided = Math.min(p, maxP);
  const nonParking = total - provided * per;
  return { flats: nonParking, spaces: provided, area: provided * per, required: pk.spaces, provided, status: pk.status, units: u(nonParking), large: pk.largeBuilding };
}

/**
 * Supplement (3 Dec): how the tool treats the fire road of a large building, from the fireRoadGround and
 * plantedMayOverlapFireRoad parameters. One text for the check row and "Method and limits".
 */
export function fireRoadTreatment(): { setAside: boolean; text: string } {
  const w = paramsOf('R-33-cl3').minWidth as number;
  const mode = parameterDefaults.fireRoadGround as string;
  const tail = 'whether a fire engine can reach and use it is not checked';
  if (parameterDefaults.plantedMayOverlapFireRoad || mode === 'none')
    return { setAside: false, text: `its ground is not set aside from the planted ground (an assumed reading); ${tail}` };
  const how = mode === 'widthTimesFrontage' ? `${w} m x the frontage` : `a ${w} m ring round the building`;
  return { setAside: true, text: `its ground is set aside as ${how} and not counted as planted ground (an assumed layout); ${tail}` };
}
