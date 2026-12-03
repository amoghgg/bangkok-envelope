// Moment 1 (3 Dec): the rules cut the space. The shape rules in the order they are
// applied; each step is compute() with the later steps' rules switched off.
import type { RuleId } from './types';

export type ShapeStepKey = 'road' | 'boundary' | 'height' | 'class';
export const SHAPE_STEPS: { key: ShapeStepKey; name: string; rules: RuleId[] }[] = [
  { key: 'road', name: 'Road setback', rules: ['R-55-cl41'] },
  { key: 'boundary', name: 'Boundary clearance', rules: ['R-SMALL-SIDE', 'BMA-55', 'R-33-cl4'] },
  { key: 'height', name: 'Height line', rules: ['R-55-cl44'] },
  { key: 'class', name: 'Class cap', rules: ['R-33-road'] },
];

/** `active` with the given shape steps switched on and the others off. */
export function activeFor(on: Partial<Record<ShapeStepKey, boolean>>, base: Partial<Record<RuleId, boolean>> = {}): Partial<Record<RuleId, boolean>> {
  const a: Partial<Record<RuleId, boolean>> = { ...base };
  for (const s of SHAPE_STEPS) for (const id of s.rules) a[id] = on[s.key] ? base[id] !== false : false;
  return a;
}

/** Step k (0..4): the first k shape steps applied. */
export function activeForStep(k: number, base: Partial<Record<RuleId, boolean>> = {}) {
  return activeFor(Object.fromEntries(SHAPE_STEPS.map((s, i) => [s.key, i < k])), base);
}
