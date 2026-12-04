# Buildable Bangkok

**Live:** https://assignment.amoghbajpai.com

Draw a plot on a map of Bangkok (zone ย.10, Sukhumvit between Asok and Thong Lo) and say which road it faces.
The tool works out the space the building rules allow there, in 3D, and searches for designs inside it.
It shows two designs where it can, each with every check it ran, the clause behind each, and what still needs a person.

**What you can do** (final build 0bea3c7):
- Draw a plot on the map; a plot whose sides cross is refused with the reason.
- Pick the side that faces the road, its width (2 to 100 m) and the building type (condominium or office, with an
  average flat size of 20 to 500 m² if you know it).
- Watch six steps build the allowed space and the design: the plot and road, road setback, boundary clearance,
  height line, class cap and the floors.
- Compare two designs, A (most floor area) and B, on the result card; press i on a row for how its number is made.
- Read every check in Details, as cards by group (Shape, Amount, Access), each with its working and clause.
- Try the rules: switch a rule off and see the allowed space without it.
- Choose a design and print it: a one-page sheet with the building's plan, the inputs, the figures and what a
  person must confirm; save the plan as a JPG and the coordinates as CSV or GeoJSON.

**Run:** Node 25.6.0, then `npm ci && npm run dev`. **Test:** `npm run test` (unit), `npm run typecheck`,
`npm run build`, and the browser tests in `e2e/` (`node e2e/smoke.mjs <url>`; CI runs all of them). Details in
[Quick start](#quick-start) and [Tests](#tests).
The final builds have no hosted CI run (GitHub Actions stopped starting jobs on 4 Dec, billing); they were
verified by a full local run, logs in [docs/evidence/](docs/evidence/). Full suite locally, one command:
`scripts/local-ci.sh` (about 20 min).

**Limits:** [docs/LIMITATIONS.md](docs/LIMITATIONS.md) and the [Limits](#limits) section below; in the tool, Details →
Method and limits. **Review findings:** the independent reviewer's verdicts are on the `review-findings`,
`review-findings-2`, `-3` and `-4` branches (`docs/review/`); the open ones are listed in the tool under Method and
limits and in docs/LIMITATIONS.md.

> **Images: from the earlier design, to refresh.** The interface is still changing. The
> screenshot and recording below were taken from production 56ec086 on 3 Dec 2026.

![The Soi 35 example at 1366 × 768. Left panel: "This plot is limited by its 8 m road: on a road under 10 m a building must stay under 23 m and under 10,000 m²"; design A, 9,998 m² in 6 floors at 21.0 m, and design B, 6,672 m², side by side, each with 11 pass, 2 needs review, 0 fail; below, the rule steps with Replay. Right: the 3D map with the translucent allowed space and design A as a blue block on the plot, labelled 21.0 m total, 20.0 m at the front face, 2.0 m road setback and 8.0 m road, among grey neighbouring buildings. The header carries the banner "Engine under review: results unverified".](docs/demo/1366x768-1-soi-35-8-m-road.png)

Recording (to refresh at code freeze): [docs/demo/recording.webm](docs/demo/recording.webm).
32 s, 1366 × 768, recorded from production 56ec086 on 3 Dec 2026 with no page errors. It
opens the Soi 35 example at 8 m while the rule steps replay, then the Soi 35 example at
12 m, then Soi 39, which opens with its warning for the road along the plot's north side.

## What it does

- **Takes real inputs:** a plot of any shape drawn on the map, one or more road edges
  with their widths, and a use (condo or office).
- **Lists the rules that apply** to zone ย.10, each with its clause, its number for this
  plot, a status and a trust chip.
- **Builds the allowed space** in 3D from the setbacks and the 2:1 height line, and
  replays the steps that cut it (road setback, boundary clearance, height line, class cap).
- **Offers two designs** from one search in which every candidate runs every check, each
  with floor area, floors, height, derived class and a checklist.
- **Updates live** when the plot, a road or the use changes; the engine runs in a Web
  Worker.

## What is different

Taken from [docs/DESIGN.md](docs/DESIGN.md), "What we do differently":

1. **It shows its working.** The limit comes first, in words ("This plot is limited by its
   8 m road"). Each check row opens to what was measured, the limit, the result, the
   clause with its Thai gloss and a trust chip. The card figures, the site sentence and
   the 3D labels do not yet open to their working (STATUS.md, not done).
2. **It labels what is assumed.** Every rule carries *checked against the Thai text*,
   *assumed* or *needs review*. Design choices that are not law say so, for example
   "pass (assumes a 50 m² lift core)".
3. **It only offers designs that pass.** Each design card states that the design passes
   every modelled rule and links to what is not modelled. A rule that cannot be evaluated
   reads "needs review", never "pass", and a design checked with a rule off says so.

## Quick start

Needs Node 25.6.0 (the version CI uses) and access to the private repo.

```
git clone https://github.com/amoghgg/bangkok-envelope.git && cd bangkok-envelope
npm ci
npm run dev
```

## Tests

```
npm run test
```

Result on 75a758d, run 3 Dec 2026:

```
 Test Files  67 passed | 4 skipped (71)
      Tests  472 passed | 4 skipped (476)
   Duration  166.42s
```

The 4 skipped are on-demand scripts that run only when an environment variable is set.
CI also runs `npm run typecheck`, `npm run build` and a browser smoke test. The layers of
testing, with their numbers, are in [docs/TESTING.md](docs/TESTING.md).

## Second reviewer pass

> **PLACEHOLDER: verdict of the second reviewer pass.** A second, independent review is
> running. Its verdict goes here when it is in. It is not written by the author or by the
> documentation pass. Until that pass is clean, the live tool shows the banner "Engine
> under review: results unverified" (STATUS.md).

## Repo map

| Folder | What it holds |
|---|---|
| `.github/` | CI workflow: typecheck, tests, build, browser smoke test |
| `data/` | Bundled data: zoning slice, stations, building heights, and their sources |
| `docs/` | Design, decisions, testing, limitations and records (index below) |
| `e2e/` | Playwright scripts: smoke test, example screenshots, frame rate |
| `public/` | Favicon and icons |
| `research/` | The regulations research of 2 Dec, with sources and confidence |
| `scripts/` | Guarded deploy, state report, data preparation, on-demand reports |
| `src/` | The app: `engine/` (pure, in a worker), `rules/` (rules.json), `state/`, `map/`, `ui/`, `data/` |

## Documents

| Document | What it holds |
|---|---|
| [docs/README.md](docs/README.md) | Index of every document, current or record |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Diagram and one paragraph per module |
| [docs/DECISIONS.md](docs/DECISIONS.md) | 32 decisions, with sources and who decided |
| [docs/TESTING.md](docs/TESTING.md) | Verification layers with real numbers |
| [docs/LIMITATIONS.md](docs/LIMITATIONS.md) | What the tool does not know, and how it says so |
| [docs/AI-WORKFLOW.md](docs/AI-WORKFLOW.md) | How AI sessions were used and checked |
| [docs/AI-MISSES.md](docs/AI-MISSES.md) | 50 entries: what the AI got wrong and who caught it |
| [docs/RULES.md](docs/RULES.md) | The rules in words |
| [docs/GEOMETRY.md](docs/GEOMETRY.md) | How the allowed space is computed; hand-worked cases |
| [docs/USE-CASES.md](docs/USE-CASES.md) | Who would use it, and for what |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Next, later, research |
| [docs/BIBLIOGRAPHY.md](docs/BIBLIOGRAPHY.md) | Legal texts, research, data and software |
| [docs/DOC-CONFLICTS.md](docs/DOC-CONFLICTS.md) | Stale lines and disagreeing documents |

## Sessions and roles

> **TO CONFIRM BY AMOGH.** Facts read from the repository history only.

- **Main builder session.** Wrote the engine, the interface, the tests and most documents on `night-work`; its
  commits carry a Claude Code co-author line, and it deployed with `scripts/deploy.sh`.
- **Independent reviewer session.** Wrote only `docs/review/` and the tests under `adversarial/` folders, on the
  branches `review-findings` (last commit 3 Dec 03:48), `review-findings-2` (3 Dec 21:06), `review-findings-3`
  (3 Dec 22:34) and `review-findings-4` (4 Dec 06:06; verdict-4.md). From 4 Dec its tests change only through
  `docs/review-requests.md` (DECISIONS.md entry 35).
- **Docs window.** A separate documentation pass on the branch `docs-pass`, merged into `night-work` in e5bec66
  and 5c08264.
- **Planning conversation.** Amogh reviewed the reports, made the rulings and wrote the prompts in a separate
  conversation that is not in this repository. Its rulings appear here as "ruling" in commit messages, in
  docs/DECISIONS.md ("Who decided: Amogh (ruling)") and in docs/WAITING.md.

## How this was built with AI

The project was planned, researched and built with Claude Code sessions over about 19
hours: 134 of 135 commits carry a Claude co-author line. The sessions worked under
written rules: never edit the rule ledger or the golden cases, write the failing test
first, return "needs review" rather than "pass" when a rule cannot be evaluated, and stop
when two documents disagree. Amogh checked the research against the Thai legal texts and
found 5 missed rules and 7 design errors. A break-it proof showed that 4 of 7 engine
modules had tests that could not catch a one-line bug, and a fresh session's review found
16 issues, 3 of them false passes. Each problem and who caught it is recorded in
[docs/AI-WORKFLOW.md](docs/AI-WORKFLOW.md) and [docs/AI-MISSES.md](docs/AI-MISSES.md).

## Limits

The tool is a screening and teaching model, not a compliance check. The rules are one
reading of CP2556, MR 33, MR 55 and the BMA 2544 ordinance, not verified by a Thai
professional; MR 68 and the fire-road reading are open questions, and some readings are
assumed and labelled. It covers one zone (ย.10) in one area of Sukhumvit, no hotels,
and plots within set size limits. Plots are drawn by eye, road widths are typed in (and
assumed in the examples), and neighbours without a mapped height are drawn at an
estimated height. Floor area is indicative, parking is an area estimate, and no basement
is modelled. Details, and how the tool signals each, are in
[docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Credits and licences

**Data**

- Map tiles: [OpenFreeMap](https://openfreemap.org), built from OpenStreetMap.
- Map data, stations and building heights: © OpenStreetMap contributors,
  [ODbL 1.0](https://www.openstreetmap.org/copyright).
- Zoning: a slice of the Bangkok Comprehensive Plan B.E. 2556 map, from the
  [KNS.MAP](https://github.com/Kanesuan/KNS.MAP) extraction. No licence is stated; it is
  not an official BMA file and must not be used for real planning decisions
  ([data/SOURCES.md](data/SOURCES.md)).
- Legal texts: see [docs/BIBLIOGRAPHY.md](docs/BIBLIOGRAPHY.md).

**Libraries** (versions in package.json)

| Library | Licence |
|---|---|
| MapLibre GL JS | BSD-3-Clause |
| deck.gl | MIT |
| Terra Draw and its MapLibre adapter | MIT |
| polygon-clipping | MIT |
| earcut | ISC |
| Zod, Zustand, React | MIT |
| IBM Plex Sans, Sans Thai, Mono (Fontsource) | OFL-1.1 |
| Vite, Vitest, oxlint | MIT |
| TypeScript, Playwright | Apache-2.0 |

**This repository** has no licence file yet. Until one is added, no licence is granted.
