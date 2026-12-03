**Verdict on limit.test.ts (night-work 5e7e8a7): it mostly restates the code. It can fail only when the engine picks names from its own gains wrongly; it cannot fail when the gains themselves are wrong. One such wrong gain is in the code now (V5): switching the height line off does not remove the fronting road's height line, so the height line is never named where it binds. The builder's own worked case shows it.**

# limit.test.ts: does the new test check the definition, or restate the code?

Reviewed: `src/engine/__tests__/limit.test.ts` at `5e7e8a7` (the property block "every named limit,
relaxed alone, lets A grow by over 1%; nothing left out does", 300 random plots) and
`limitByRelaxation` in `src/engine/engine.ts`. Written under the same limits as the other passes: only
`docs/review/` and the adversarial test folders; nothing fixed, nothing deployed.

## 1. What the test checks

For each plot the test reads `o.limit` and, for every entry of `o.limit.effects`, the `gain` the engine
stored there. It asserts:

- every key in `limit.keys` has `gain > 0.01`;
- every effect not in `keys` has `gain <= 0.01` (except `class` when a `road-` key is named);
- when `together`, every effect has `gain <= 0.01`;
- when `far` is named, A is at least 99% of FAR;
- `keys` is never empty.

The engine produces those fields as follows (`engine.ts`, `limitByRelaxation`):

    found = effects.filter((e) => e.gain > 0.01)
    keys  = named(found)        // drops 'class' when a 'road-' key is there
    together = found.length === 0  (then two keys from the pair search)

Each assertion except the FAR one is this code read back. The gains come from the engine's own
relaxation runs, and the test compares them with the same 1% cut-off. The test never relaxes a rule
itself. It never checks that the rules tried are all the rules there are. It never looks at `ruleIds`,
`labels` or the sentence, which are what the user reads.

## 2. Can it fail for a wrong implementation? Mutants

One edit to `engine.ts` per mutant. The builder's property test was run on its first 40 plots (seeds
424200–424239). Raw output: `limit-test-mutants.txt`.

| # | Wrong implementation | limit.test.ts | My fourth-pass.test.ts |
|---|---|---|---|
| M1 | Relaxing the height line does nothing (`run: () => base`) | **passes** | fails (+2 over baseline) |
| M2 | The boundary distances are never tried (group removed) | **passes** | fails (+1) |
| M3 | The fronting road is "widened" to its own width | **passes** | fails (+1) |
| M4 | 5% cut-off instead of 1% | fails ("open left out: 2.4%") | fails (+2) |
| M5 | The sentence's rules come from the first effect only (`collect(found.slice(0, 1))`) | **passes** | fails (+2) |

It catches only M4, a mistake in the one line it restates. A relaxation that does nothing, a rule never
tried, a relaxation that relaxes the wrong thing, and a sentence that names fewer rules than the limit
all pass.

The FAR assertion is the only one with outside content. A at 99% of FAR with FAR named also follows from
`gain > 0.01` for `far`, so it adds little.

## 3. V5, the M1 defect, is in the code now

- **Where:** `engine.ts` search, `const faceFor = (h) => Math.max(v0, s.faceForHeight(h))`. The front face
  is placed by the fronting road's height line whatever `s.on('R-55-cl44')` says. Only the other roads'
  planes are gated (`s.on('R-55-cl44') ? s.heightFrames.map(...)`). So `group('height', ['R-55-cl44'])` in
  `limitByRelaxation` removes the other roads' lines and never the fronting road's.
- **Case:** the builder's worked case in REVIEW-2-FIXES.md: 30 × 56.8 m condo, 12 m road. Design A has 20 floors,
  63.0 m against a 63.0 m line, 11,268 m². The builder's hand working: "One more floor makes it 66 m, over the
  63 m height line."
  - Engine effects: boundary +21.0%, road-18 +20.5%, planted +15.7%, **height +0.0%**.
  - Height line switched off (`active`): A unchanged, 11,268 m², 63 m.
  - Height line relaxed through its ratio (mine): 13,632 m² (= FAR), 69 m.
  - Sentence: "limited by the distances the building must keep from the boundaries, the 12 m road's width
    (an 18 m road would allow 21% more) and the planted ground…". The height line is not named.
- **Two-road plots:** the height line is named, but its gain equals removing the other road
  (73.8 × 25.9 + 4 m road: both +25.0%; 40 × 60 + 6 m road: both +49.9%), because only that road's line
  is relaxed.
- **Elsewhere:** the same switch hides designs in the UI (Group A3), so the panel is not affected. The
  limit, the site sentence and the capacity binding are affected.
- **Severity:** misleading. The sentence leaves out the rule that stops Design A on any plot where the
  fronting road's height line binds.
- **Tests:** `src/engine/__tests__/adversarial/fourth-pass.test.ts`, V5 (3 tests: precondition, switch off
  relaxes, the height line is named), plus the fixed-case definition check (5 plots; the 30 × 56.8 case
  fails with "R-55-cl44 +21.0%" missed).

## 4. What would make the test check the definition

Not done; for the builder.

- Relax each rule in the test itself, not through `effects`:
  - switch each rules.json rule off with `active`;
  - the height line also through its ratio;
  - widen the road with the test's own geometry;
  - delete each assumption parameter.
- Assert the definition on those numbers. `fourth-pass.test.ts` does this on 5 fixed plots in about a minute,
  and the opt-in `sweep-limits-4.test.ts` does it on random plots.
- Check the list of rules tried against rules.json, so a group dropped from `tries` (M2) fails.
- Assert on what the user reads (`ruleIds` and the sentence) as well as on `keys` (M5).
