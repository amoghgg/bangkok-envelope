// Zod schemas for the golden cases file (src/engine/__tests__/cases.json)
// and for the JSON form of Output used by fixtures/.
import { z } from 'zod';
import { RULE_IDS, type OutputJson } from '../engine/types';

const pt = z.tuple([z.number(), z.number()]);
const ring = z.array(pt).min(3);
const use = z.enum(['condo', 'office', 'hotel']);
const scalar = z.union([z.number(), z.string(), z.boolean(), z.null()]);

const caseInput = z.strictObject({
  plot: ring,
  roads: z.array(z.strictObject({ line: z.tuple([pt, pt]), width: z.number(), fronting: z.boolean() })),
  use,
  units: z.number().nullable(),
  nearestStationM: z.number().nullable(),
  params: z.record(z.string(), z.union([z.number(), z.boolean(), z.string()])).optional(),
});

/** A design given by hand, for cases that judge a design rather than search. */
const caseDesign = z.strictObject({
  floors: z.number().int(),
  plate: ring.optional(),
  topPlate: z.tuple([z.number(), z.number()]).optional(),
  gfa: z.number(),
  height: z.number(),
});

export const goldenCase = z.strictObject({
  id: z.string(),
  title: z.string(),
  source: z.string(),
  input: caseInput,
  design: caseDesign.optional(),
  expected: z.record(z.string(), scalar),
});

export const thresholdCase = z.strictObject({
  id: z.string(),
  tag: z.string(),
  ruleId: z.enum(RULE_IDS),
  title: z.string(),
  given: z.record(z.string(), scalar),
  expected: z.record(z.string(), scalar),
  source: z.string(),
});

export const casesFile = z.strictObject({
  about: z.string(),
  defaults: z.record(z.string(), z.unknown()),
  golden: z.array(goldenCase),
  thresholds: z.array(thresholdCase),
});
export type CasesFile = z.infer<typeof casesFile>;
export const parseCases = (d: unknown): CasesFile => casesFile.parse(d);

const status = z.enum(['pass', 'fail', 'off', 'manual']);
const check = z.strictObject({
  ruleId: z.enum(RULE_IDS),
  label: z.string(),
  status,
  measured: z.number().nullable(),
  limit: z.number().nullable(),
  unit: z.string(),
  compare: z.enum(['<=', '>=', '<']),
  source: z.string(),
});
const design = z.strictObject({
  id: z.enum(['A', 'B']),
  goal: z.string(),
  floors: z.array(z.strictObject({ ring, z0: z.number(), z1: z.number() })),
  regime: z.enum(['small', 'large']),
  cls: z.strictObject({ highRise: z.boolean(), extraLarge: z.boolean() }),
  gfa: z.number(),
  height: z.number(),
  openGround: z.number(),
  plantedGround: z.number(),
  parking: z.strictObject({ spaces: z.number().int(), area: z.number() }),
  checks: z.array(check),
});
export const outputJson = z.strictObject({
  rules: z.array(z.strictObject({
    ruleId: z.enum(RULE_IDS),
    name: z.string(),
    value: z.number().nullable(),
    unit: z.string(),
    formula: z.string(),
    source: z.string(),
    ruleStatus: z.enum(['CHECKED', 'MEDIUM', 'ASSUMED', 'MANUAL']),
    active: z.boolean(),
    note: z.string().optional(),
  })),
  footprint: ring.nullable(),
  mesh: z.strictObject({ positions: z.array(z.number()), indices: z.array(z.number().int()) }).nullable(),
  capacity: z.strictObject({
    byEnvelope: z.number(),
    byFar: z.number(),
    byClass: z.number().nullable(),
    binding: z.enum(['FAR', 'envelope', 'class']),
  }),
  designs: z.array(design),
  requestId: z.number().int(),
  origin: pt,
  error: z.enum(['plot-self-intersecting', 'no-footprint', 'no-legal-design', 'unsupported-corner-plot', 'road-not-found']).nullable(),
});
export const parseOutputJson = (d: unknown): OutputJson => outputJson.parse(d) as OutputJson;
