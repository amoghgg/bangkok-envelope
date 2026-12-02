// Zod schema for src/rules/rules.json, and the parsed ledger.
import { z } from 'zod';
import raw from './rules.json';
import { RULE_IDS } from '../engine/types';

export const ruleStatus = z.enum(['CHECKED', 'MEDIUM', 'ASSUMED', 'MANUAL']);
export const ruleKind = z.enum([
  'roadSetback', 'boundaryClearance', 'heightPlane', 'classLine', 'roadAccess',
  'roofDeck', 'fireAccess', 'far', 'osr', 'plantedGround', 'openGround', 'parking',
  // added beyond LLD section 3:
  'useCondition', 'flag',
]);
const regime = z.enum(['small', 'large']);
const use = z.enum(['condo', 'office', 'hotel']);

export const ruleSchema = z.strictObject({
  id: z.enum(RULE_IDS),
  name: z.string().min(1),
  kind: ruleKind,
  when: z.strictObject({
    zone: z.array(z.string()).optional(), // absent = every zone
    regime: z.array(regime).min(1),
    use: z.array(use).min(1),
  }),
  params: z.record(z.string(), z.unknown()),
  source: z.string().min(1),
  status: ruleStatus,
  note: z.string().optional(),
});

export const parameterSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  value: z.union([z.number(), z.boolean(), z.string()]),
  unit: z.string(),
  source: z.string().min(1),
  // Decision 5 (3 Dec): design choices that are not law carry their own status.
  status: z.union([ruleStatus, z.literal('DESIGN ASSUMPTION, NOT LAW')]),
  note: z.string().optional(),
});

export const ledgerSchema = z.strictObject({
  plan: z.string(),
  units: z.string(),
  parameters: z.array(parameterSchema),
  rules: z.array(ruleSchema),
});

export type Rule = z.infer<typeof ruleSchema>;
export type Parameter = z.infer<typeof parameterSchema>;
export type Ledger = z.infer<typeof ledgerSchema>;

export function parseLedger(data: unknown): Ledger {
  const l = ledgerSchema.parse(data);
  const ids = l.rules.map((r) => r.id);
  if (new Set(ids).size !== ids.length) throw new Error('duplicate rule id in rules.json');
  return l;
}

export const ledger: Ledger = parseLedger(raw);

/** Parameter defaults keyed by id, e.g. params.floorHeight === 3. */
export const parameterDefaults: Record<string, number | boolean | string> =
  Object.fromEntries(ledger.parameters.map((p) => [p.id, p.value]));
