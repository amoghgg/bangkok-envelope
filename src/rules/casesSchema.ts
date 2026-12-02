// Zod schemas for the golden cases file (src/engine/__tests__/cases.json)
import { z } from 'zod';
import { RULE_IDS } from '../engine/types';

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

