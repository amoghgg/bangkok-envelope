# Waiting on Amogh

Newest first. Each item: what, the options, the recommendation, and what was done meanwhile.

## 7. Parking view: bay size is not in the rule file (4 Dec, 07:45)

> **Ruling (4 Dec, 14:37):** stays a labelled design assumption; nothing is drawn.

Design step 5 asks the parking i to show true-size cars in bays, square to the road side, with the engine's
exact count level by level. The engine has a count and one assumed figure, 28 m2 a space including aisles
(rules.json `parkingAreaPerSpace`, ASSUMED). It has no bay or aisle size, and where parking goes is not
modelled (the design card already says so). Drawing bays needs a size the engine does not have.

- **Options:** (a) bays 2.4 x 5.0 m with 6.0 m aisles, the common Thai figure (to be confirmed against the
  regulation before it is called a rule), labelled "illustrative layout; the count is the engine's"; levels filled
  from the ground at 28 m2 a space so the level count agrees with the engine's area; (b) no bays: the i shows the
  count and area per level as text only; (c) leave the parking i as the other i buttons (explanation only).
- **Recommendation:** (a), with the size added to rules.json only by you.
- **Meanwhile:** the parking i explains, like every other row. Nothing drawn.

## 6. Satellite view: which imagery (4 Dec, 07:45)

> **Answered (4 Dec):** Esri World Imagery, with its credit (live).

Design step 5 asks for a satellite or plan toggle that hides any existing building on the plot. The only
imagery checked so far whose licence allows this use is EOX Sentinel-2 cloudless 2016 (CC BY 4.0, used by the
opening globe). It is 10 m a pixel: at street zoom a plot is a few blurred pixels and no building can be seen,
so hiding one means nothing. Sharp imagery (Esri World Imagery, Mapbox, Google) comes with terms of use that
need your acceptance (attribution, account and key, limits on use).

- **Options:** (a) Esri World Imagery with its attribution, if you accept its terms for this project;
  (b) Sentinel-2 at its 10 m limit, labelled as such, no building hiding; (c) no satellite toggle.
- **Recommendation:** (a) if you accept the terms; otherwise (c).
- **Meanwhile:** no satellite button (controls appear only when they can act).

## 5. From the docs-pass merge: for you to read, nothing changed (4 Dec, 05:50)

> **Resolved (4 Dec, 14:42, by ruling):** Design B: GEOMETRY.md and HLD.md now both state the rule the engine
> applies (most planted within 10% of A's area, and differing enough by entry 28). "True maximum":
> DOC-CONFLICTS.md rows now say first answered in 78e5e55 (3 Dec), superseded 4 Dec by entry 33, matching
> STATUS.md. Old D-numbers: STATUS.md (D6 → entry 15) and SUBAGENTS.md (D10 to D12 → entries 10 to 12).
> Left as they are: the reviewer's own documents (verdict-3.md:133, findings-2.md:367), which only the reviewer
> edits; the 404 CI badge (private repository; removed from the README top) and the 403 orca link (blocks scripts).
> README now has "Sessions and roles", marked TO CONFIRM BY AMOGH.

- README has no section called "Sessions and roles"; the nearest are "How this was built with AI" (README.md
  lines 116-127) and "Second reviewer pass" (78-84). Not edited, flagged as asked.
- Documents that still disagree (not resolved, per CLAUDE.md): who picks Design B (GEOMETRY.md:105 "most
  planted within 10% of A", HLD.md:77 "most planted", DECISIONS entry 28 the thresholds); when "true maximum"
  was answered (DOC-CONFLICTS.md:110 says 78e5e55, STATUS.md:150 says 4 Dec); reviewer documents
  verdict-3.md:133 and findings-2.md:367 still treat it as open; STATUS.md:152 and SUBAGENTS.md:159 point at
  old D-numbers.
- docs/check-links.mjs: the README's CI badge and workflow links return 404 (the repository is private);
  BIBLIOGRAPHY.md's orca.cardiff.ac.uk link returns 403 to scripts.
- **Recommendation:** rule on Design B's wording (entry 28 is current) and I align GEOMETRY and HLD.

## 4. Design reference file is missing (4 Dec, 05:50)

The design brief says the reference is `docs/design/real-map-preview.html`. It is in no branch of the repo
(local or origin) and nowhere on this Mac. The design steps are built from the written brief (theme values,
step list) until the file arrives.

- **Options:** (a) add the file to the repo, or put it in ~/Downloads, and I match it; (b) carry on from the
  written brief alone.
- **Recommendation:** (a) when you are back; meanwhile (b).

## 3. Reviewer L2 needs an engine change (4 Dec, 05:45)

> **Ruling (4 Dec, 14:37):** not today; in FUTURE-WORK.

The reviewer's test `src/engine/__tests__/adversarial/limit-sentence-4.test.ts` (L2) checks the engine's
`limit.keys`. When no rule alone grows Design A by more than 1% and no pair helps by more than 1% together,
`limitByRelaxation` falls back to `effects.slice(0, 2)` (src/engine/engine.ts, the line
`const two = best && best.g > base * 1.01 ? best.pair : ...`). Those two can have gain 0, including the office
rule on a condo plot, and the sentence then calls them "the two with the largest effect".

A display-only filter (drop zero-gain keys) was tried and reverted: it also drops the V3 office pair (the road
class and the office rule, each 0 alone but limiting together), which the third-pass V3 test and
v3v4-limit-by-test require. Only the engine knows which branch picked the pair.

- **Proposed engine fix (not made):** in the fallback, keep only effects with gain > 0; if none, return no
  keys, and the sentence says "No single rule holds this plot back: relaxing any one of them alone changes
  Design A by 1% or less." The pair branch (joint relaxation over 1%) is unchanged. Design A, the search and
  every check are unchanged; only `limit.keys`/`ruleIds`/`labels` change on plots that hit the fallback.
  Test ready: scratchpad limit-zero-effect.test.ts (red 3 of 4 on the old display, as written for the
  display side); it would move into the engine tests.
- **Consequence while waiting:** the reviewer's branch (review-findings-4, 0a840d6) cannot be merged, because
  its L2 test keeps CI red and nothing could deploy. It is merged on the local branch `review4-merge`
  (with L1, W1, W3 on top) and parked there. night-work carries L1, W1 and W3 without it; the reviewer's L1
  test passes against them on review4-merge.
- **Options:** (a) yes to the engine fix, then merge review4-merge; (b) the reviewer changes L2 to accept a
  named pair only when the joint relaxation helps; (c) leave the sentence as is.
- **Recommendation:** (a).

## 2. Only one design on some plots (4 Dec, 05:36). Build nothing until you answer.

On the 911 snapshot items: 738 show two designs, **62 show one** (7.8% of the 800 with a design), 111 none.
Of the 62: 50 have no other passing design with a different floor area in this search; 12 have one, but it
differs by less than the thresholds (2 floors, or 10% planted ground or plate).

- **Proposal:** when no meaningfully different design passes, Design B is Design A with 2 fewer floors on the
  same footprint, run through every check like any candidate; its card says "A lower option: Design A with 2
  fewer floors (the search found no other design that differs enough)". If it fails any check, A stays alone
  with today's note. Engine change to how B is picked; snapshot changes on those 62 items only, diff shown
  before deploying.
- **Recommendation:** yes.

## 1. Rounding change waits for the reviewer (4 Dec, 03:54)

> **Ruling (4 Dec, 14:37):** not today; in FUTURE-WORK.

One formatter (ruling, option 1) is built and tested in worktree branch `rounding`. The reviewer's
`live-vs-engine.test.ts` pins the old round-down figures; request 2 in docs/review-requests.md. Merges, with
USE-CASES.md:32, once the reviewer has updated that test.
