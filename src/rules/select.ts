// selectRules: which ledger records apply to a zone, regime and use, split
// into active and switched-off. Off rules are returned, not dropped, so a
// check can report status 'off' instead of disappearing (EDGE-CASES §1).
import type { Regime, RuleId, Use } from '../engine/types';
import { ledger, type Rule } from './schema';

export function selectRules(
  zone: string,
  regime: Regime,
  use: Use,
  active: Partial<Record<RuleId, boolean>>,
  rules: readonly Rule[] = ledger.rules,
): { active: Rule[]; off: Rule[] } {
  const applies = rules.filter(
    (r) =>
      (r.when.zone === undefined || r.when.zone.includes(zone)) &&
      r.when.regime.includes(regime) &&
      r.when.use.includes(use),
  );
  return {
    active: applies.filter((r) => active[r.id] !== false),
    off: applies.filter((r) => active[r.id] === false),
  };
}
