# Development lifecycle

Spec first, tests first, thin vertical slices, a gate after each one.
The rule ledger and the hand-worked cases are the specification; code
is written to make them pass.

## Principles
- The engine is finished and tested before the map exists.
- Deploy on day one, then deploy every slice. A broken deploy at hour 40
  is the worst failure available.
- One module per working session. Small commits. Each commit builds.
- The AI never edits rules.json or the golden cases without you reading
  the diff. Those two files are the law and the answer key.
- A fresh session reviews the engine against RULES.md. The session that
  wrote the code does not grade it.
- Every surprise goes into AI-MISSES.md at the gate where it was caught.

## Phases and gates

| # | Phase | Output | Gate to pass before moving on |
|---|---|---|---|
| 0 | Freeze the rule ledger | rules.json, schema | Every rule has a status. Open legal questions are either decided or turned into parameters (overrun counts? planted ground on the fire road?) |
| 1 | Contracts | types.ts, cases.json (golden cases A to E plus thresholds) | You have read both files line by line |
| 2 | Engine, test-first | project, edges, setbacks, envelope, slices, classify, checks, search | All golden cases green. Property tests green. tsc clean |
| 3 | Walking skeleton | Map, draw a plot, typed road width, engine in a worker, flat floors drawn | Live at assignment.amoghbajpai.com |
| 4 | The wedge | Mesh layer for the sloped solid, rule toggles | Solid matches the section view for Case A by eye and by number |
| 5 | Real inputs | Roads from tiles, zoning slice, bundled heights | Three preset plots load and compute |
| 6 | Panels | Rules panel, design cards, checklists, error states | Every check shows measured, limit and source |
| 7 | Hardening | Edge-case matrix, break-it session, performance | Every row in EDGE-CASES.md has a test or a block message |
| 8 | Freeze | Write-up, transcripts | No code after the freeze except fixes for a failing check |

## Schedule (IST)

| When | Phases |
|---|---|
| Thu 09:00 to 11:00 | 0, 1 |
| Thu 11:00 to 16:00 | 2 |
| Thu 16:00 to 19:00 | 3, first deploy |
| Thu 19:00 to 23:00 | 4 |
| Fri 09:00 to 12:00 | 5, 6 |
| Fri 12:00 to 16:00 | 7 |
| Fri 16:00 to 17:00 | 8: freeze |
| Fri 17:00 to 22:00 | Write-up and submit |

## Continuous checks
On every push: type check, unit tests, build. Vercel preview per branch.
main deploys to the subdomain.

## Definition of done for any slice
1. Tests for it exist and pass.
2. It runs in the deployed build, not only locally.
3. Failure states show a sentence, not a blank.
4. Nothing in rules.json or cases.json changed without review.

## Cut list, in order
Photoreal toggle. Podium-plus-tower candidates. Hotel use. Irregular
plots beyond convex and L-shaped. Never cut: the sloped height rule,
class as an output, the soi rule, two checked designs, the checklist.
