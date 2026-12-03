// Type contracts for the engine. Source: docs/LLD.md section 2 (types) and
// section 11 (error states). Additions beyond LLD section 2 are marked ADDED
// and listed in Agent 1's report.
import type { Polygon } from 'geojson';

/** Metres, local flat frame (LLD section 4, toLocal). */
export type Pt = [number, number];

/**
 * Counter-clockwise ring in local metres. Implicitly closed: the first point
 * is NOT repeated at the end (normalise GeoJSON rings on input).
 */
export type Ring = Pt[];

export type Use = 'condo' | 'office' | 'hotel';

/** Derived from height and floor area. Never an input. */
export interface DesignClass {
  highRise: boolean;   // height to the highest part >= 23 m
  extraLarge: boolean; // total floor area >= 10,000 m2
}

/** small: under 23 m AND under 10,000 m2. large: everything else. */
export type Regime = 'small' | 'large';

/** Every rule id in src/rules/rules.json, one-to-one. */
export const RULE_IDS = [
  'Z10-FAR',
  'Z10-OSR',
  'Z10-PLANTED',
  'Z10-USE-HOTEL',
  'Z10-USE-OFFICE',
  'R-CLASS-HIGH',
  'R-CLASS-XL',
  'R-33-road',
  'R-33-onward',
  'R-33-strip',
  'R-33-cl3',
  'R-33-cl4',
  'R-33-cl6',
  'R-33-roof',
  'R-33-2021',
  'R-55-cl41',
  'R-55-cl44',
  'R-55-cl33',
  'BMA-52-1',
  'BMA-55',
  'R-SMALL-SIDE',
  'PARK-BMA',
  'EIA-FLAG',
] as const;
export type RuleId = (typeof RULE_IDS)[number];

/** Confidence of a ledger record (docs/RULES.md status key). */
export type RuleStatus = 'CHECKED' | 'MEDIUM' | 'ASSUMED' | 'MANUAL';

export interface Road {
  /** Road CENTRELINE as a straight segment, local metres. */
  line: [Pt, Pt];
  /** Right-of-way width, boundary to boundary, metres. */
  width: number;
  fronting: boolean;
  /** ADDED (decision 3). Indices of the plot edges this road faces, as the user
   *  grouped them (ring order of Input.plot). Absent: the engine finds them. */
  edges?: number[];
}

export interface Input {
  plot: Polygon;                       // lng/lat
  roads: Road[];
  zone: { id: string; far: number; osr: number; plantedShare: number };
  use: Use;
  floorHeight: number;                 // default 3.0
  overrun: number;                     // default rules.json overrun (3 m, decision 1), counted in height
  active: Partial<Record<RuleId, boolean>>; // missing key = on
  /** ADDED. Metres from the plot to the nearest mass-transit station
   *  (CP2556 ข้อ 37 measurement). null = unknown -> use condition is manual
   *  unless the road alone satisfies it. Needed for Case D. */
  nearestStationM: number | null;
  /** ADDED. Dwelling units (condo) or rooms (hotel). null = unknown.
   *  Needed by Z10-USE-HOTEL (> 80 rooms), PARK-BMA per-use condo rate
   *  and EIA-FLAG (>= 80 units). */
  units: number | null;
  /** ADDED (block 3, 3 Dec). Condo average flat size, m2. Each design derives
   *  its own flat count from its own flat area: ceil(flat area / size).
   *  null = not given. Takes precedence over `units` when set. */
  avgFlatSize?: number | null;
  /** ADDED (decision 1). The map tiles show a road near a plot edge the user has
   *  neither marked as a road nor cleared. The height check then needs review. */
  unmarkedRoadNear?: boolean;
  /** ADDED (ruling 3). Edge indices the map shows a road along that the user
   *  confirmed are not public roads. Recorded on the result. */
  clearedEdges?: number[];
  /** ADDED (pillar 1c). The user confirmed a mapped road through the plot is not public. */
  roadThroughConfirmed?: boolean;
  /** ADDED (pillar 1c). The map was too far out to check for nearby roads. */
  roadCheckPending?: boolean;
  /** S9 ruling: a mapped road's centreline runs up to 4 m inside the drawn boundary. */
  roadJustInside?: boolean;
  /** ADDED (moment 1). Only the allowed space for meshRegime, shape rules switchable. */
  meshOnly?: boolean;
  meshRegime?: Regime;
  /** Ruling V3/V4: 'later' leaves the limit out; the worker sends it after the result. */
  limits?: 'now' | 'later';
}

export interface AppliedRule {
  ruleId: RuleId;
  name: string;
  /** The value now, for this plot, e.g. 19200 for FAR. null if not numeric. */
  value: number | null;
  unit: string;
  formula: string;                     // e.g. "8 x 2,400 m2"
  source: string;                      // clause
  ruleStatus: RuleStatus;
  active: boolean;
  /** Explanation, e.g. why the large regime was skipped. */
  note?: string;
}

export interface Check {
  ruleId: RuleId;
  label: string;
  status: 'pass' | 'fail' | 'off' | 'manual';
  /** null when the rule cannot be measured (manual) or is off. */
  measured: number | null;
  limit: number | null;
  unit: string;
  /** ADDED. How measured relates to limit for a pass. '<' is strict
   *  (class caps: under 23 m, under 10,000 m2). */
  compare: '<=' | '>=' | '<';
  source: string;
  /** ADDED (ruling 3 Dec). The design assumption this result rests on, e.g. "a 50 m2 lift core". */
  assumes?: string;
}

export interface Design {
  id: 'A' | 'B';
  goal: string;
  floors: { ring: Ring; z0: number; z1: number }[];
  regime: Regime;
  cls: DesignClass;
  gfa: number;
  height: number;                      // includes the overrun when overrunCounts
  openGround: number;                  // uncovered ground, incl. open-air parking
  plantedGround: number;               // permeable planted ground only
  /** spaces = provided; required ADDED (review F1, ruling 4). */
  parking: { spaces: number; area: number; provided: number; required: number };
  /** ADDED (block 3). Non-parking floor area and the flat count it gives (null = size not given). */
  flats: { area: number; count: number | null };
  checks: Check[];
  /** ADDED (search fix, 4 Dec): floors per tier from the ground up, when the upper floors are set back
   *  from a lower part (e.g. [14, 2]); absent for a single block. */
  tiers?: number[];
}

export interface Output {
  rules: AppliedRule[];
  footprint: Ring | null;
  mesh: { positions: Float32Array; indices: Uint32Array } | null;
  capacity: {
    byEnvelope: number;
    byFar: number;
    /** ADDED. The lowest cap a road, class or use rule puts on total floor area
     *  (review M2), null when none applies:
     *  - class: only the small regime exists (road < 10 m or frontage < 12 m): just under 10,000 m2;
     *  - road: MR33 needs an 18 m road above 30,000 m2 and the road is narrower;
     *  - use: ย.10 office over 10,000 m2 needs a 12 m road (Z10-USE-OFFICE minRoad) or a station within 500 m, and has neither. */
    byClass: number | null;
    /** 'class' ADDED (Case B: "the road, not FAR"); 'road' and 'use' ADDED (review M2). */
    binding: 'FAR' | 'envelope' | 'class' | 'road' | 'use';
  };
  designs: Design[];
  requestId: number;
  /** ADDED. [lng, lat] of the local frame origin, so the map can place
   *  footprint, floors and mesh. */
  origin: [number, number];
  /** ADDED. Set when compute short-circuits (LLD section 11). */
  error: EngineError | null;
  /** ADDED (group A, 3 Dec). What stops Design A from being larger: the rules two larger variants of
   *  A fail (every plate 5% larger; one more floor), and design assumptions they break. */
  limit?: LimitResult | null;
  /** ADDED (ruling V3/V4). The worker sends the result first and the limit after it; true until then. */
  limitPending?: boolean;
  /** ADDED (pillar 1c). Why the buildable ground is what it is: split into pieces, or used
   *  up by the setbacks (naming which). null when there is nothing to say. */
  footprintNote?: string | null;
  /** ADDED (moment 1). The figures of one shape step, when computed with meshOnly. */
  shape?: {
    regime: Regime;
    frontSetback: number | null;
    otherClearance: number | null;
    footprintArea: number;
    heightAtFrontFace: number | null;
    classCap: number | null;
    refHeight: number;
  };
}


/** LLD section 11. road-not-found is non-blocking. */
export type EngineError =
  | 'plot-self-intersecting'
  | 'no-footprint'
  | 'no-legal-design'
  | 'unsupported-corner-plot'
  | 'road-not-found'
  /** ADDED (review M1). The clipping library failed: a calculation error, not a planning result. */
  | 'clipping-failed'
  /** ADDED (review F1). An input no building could satisfy or no number can mean (negative flats, zero width...). */
  | 'invalid-input'
  /** ADDED (decision 7). Hotels are out of scope for this tool. */
  | 'use-out-of-scope'
  /** ADDED (ruling 3 Dec). Average flat size under parameters.minAvgFlatSize. */
  | 'flat-size-too-small';

/** Ruling V3/V4 (3 Dec): one relaxation tried, and how much Design A grew with it. */
export interface LimitEffect { key: string; ruleIds: RuleId[]; label: string; gain: number; gfa: number }
/**
 * Ruling V3/V4 (3 Dec): what limits the plot, by test. A rule limits it if relaxing that rule alone lets
 * Design A grow by more than 1%. ruleIds/labels list them, most effect first; when none does,
 * `together` is true and they hold the pair with the largest effect.
 */
export interface LimitResult {
  ruleIds: RuleId[]; labels: string[]; assumptions: string[]; together: boolean;
  /** The relaxations named, in order (most effect first): one phrase each in the sentence. */
  keys: string[];
  /** Every relaxation tried, most effect first (gain as a fraction of Design A). */
  effects: LimitEffect[];
  /** Back-compat for the earlier variant finding; empty now. */
  variants: { name: string; gfa: number; fails: RuleId[] }[];
}
