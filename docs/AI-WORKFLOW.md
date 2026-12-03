# How AI sessions were used

A factual account of how this project used AI coding agents (Claude Code), the rules
they worked under, what went wrong, and how each problem was caught. The detailed record
is [AI-MISSES.md](AI-MISSES.md); numbers in brackets below are its entries.

## Scale

- 135 commits on night-work at 75a758d, all under Amogh's git identity; 134 carry a
  `Co-Authored-By: Claude` line (`git log`, 3 Dec 2026).
- Elapsed time: about 19 hours, from the first commit (eb3aa50, 2 Dec 23:11 IST) to
  75a758d (3 Dec 17:54 IST).
- The raw transcripts of the first sessions are not in this repo.

## Sessions and roles

As stated by Amogh on 3 Dec 2026. The transcripts are not in this repo.

| Session | Role |
|---|---|
| Planning conversation (separate from the repo sessions) | Amogh worked out the approach there and drafted many of the prompts he then sent to the sessions below. |
| Builder session | Wrote the code, the tests and the records of the build (NIGHT-REPORT.md, REVIEW-FIXES.md, STATUS.md). |
| Independent reviewer session | A fresh session with no memory of the build. It wrote failing tests for each finding and changed nothing in `src/` or rules.json (docs/review/findings.md). |
| Docs session | Wrote README.md and the current documents in docs/ from the repo's own records. It changes no code. |

**Amogh** made the rulings (DECISIONS.md, "Who decided") and approved the rule ledger
(`src/rules/rules.json`) and the test cases (`src/engine/__tests__/cases.json`). AI
sessions may not edit either file without his permission (CLAUDE.md).

## How the work was split

1. **Research and planning sessions** (2 Dec evening) produced
   `research/regulations.md` and the design documents: HLD, LLD, RULES, GEOMETRY,
   EDGE-CASES, PIPELINE, LIFECYCLE, PROMPTS, SUBAGENTS.
2. **Human check of the research** against the Thai texts (CHALLENGE.md, 3 Dec about
   00:00 IST). Amogh read CP2556, MR 33 and MR 55 himself rather than trust either AI
   report. This found 5 missed rules and 7 errors in the design documents [1–12].
3. **Outside critiques** of the first-draft documents: a second AI review and an
   independent audit PDF, each accepted or rejected point by point with reasons
   [16–29].
4. **Build by subagents**, planned as ten agents in waves (SUBAGENTS.md), each owning
   its own files and starting with no memory of the planning. Agent 1 wrote the ledger,
   types and golden cases; Agents 6 and 8a the map shell and data (commits d4964e5 to
   da72886).
5. **Night work** under explicit rulings (NIGHT-REPORT.md): decisions applied one commit
   each, a break-it proof per module, and a report of where the stop rule fired.
6. **Independent review** in a fresh session, which wrote failing tests only
   (docs/review/findings.md), then fixes in the build session, each tied to a finding
   (REVIEW-FIXES.md).
7. **Pillars 1 to 3**: hardening, design and examples, against Amogh's work lists
   (STATUS.md).

## The rules the sessions worked under

From CLAUDE.md, the per-agent prompt in SUBAGENTS.md, and LIFECYCLE.md:

- The engine imports nothing from the map or the UI.
- Never edit `rules.json` or `cases.json`. Each edit was a one-time permission with its
  own commit and diff (for example 206d22a, bc3bbf6, c0b7f03).
- Building class is an output, never an input.
- A rule that cannot be evaluated returns "manual" (shown as "needs review"), never "pass".
- Failing test first; run the tests and paste the result before saying done.
- Do only the task asked; list anything else under "Not done".
- If two documents disagree, stop and ask.
- Tell the plan in five lines before writing code; write only inside owned paths.
- The session that wrote the code does not grade it.
- Every surprise goes into AI-MISSES.md.
- Added after incidents: deploy only through `scripts/deploy.sh`; every report opens with
  `scripts/state.sh` (DECISIONS.md entry 25).

## What went wrong, and how it was caught

| What went wrong | Caught by | How | Entry |
|---|---|---|---|
| Missed rules: roof deck, 2021 fire-engine pad, overrun counts in height, open parking not planted, 12 m road for big offices and hotels | Amogh | Reading the Thai texts | [1–5] |
| Rules treated as separate cuts, not as a class that triggers more rules: extra-large out of scope, illegal Case B, class as input, design A by shortcut | Amogh | Reading the texts and working Case B by hand | [6–8, 11] |
| Height line from the fronting road, not the nearest road | Amogh | MR 55 ข้อ 44 says "nearest" | [12] |
| Overconfident precision: projection "well under a centimetre", actually 9 cm per 100 m | Outside AI review | Arithmetic | [16] |
| Research overreach: papers cited for what they do not say | Independent audit | Reading the papers | [28] |
| OSM height coverage figures that did not reproduce | Data agent | Re-measuring | [34] |
| A stub that showed green passes for a plot no rule had been run on | Amogh | Drawing a real plot in the browser | [36] |
| Road centreline sent as the plot edge (every height line too low by the road width) | Build session | Reading the type contract | [39] |
| Engine shipped in one commit, tests never run red; "passing first time" read as good | Amogh | Asked for the module-by-module proof | [45] |
| 4 of 7 modules' tests could not catch a one-line bug | Break-it proof | Mutation by hand | [46] |
| L-plot footprint 2.94 m from a 3 m line since the first commit | New test from the proof | Run on unmodified code | [47] |
| Fire ring crashed on the first rotated real plot | Live site | Drawing on Soi 39 | [48] |
| About 60% of plot orientations lost the footprint | Independent review | 72-bearing sweep | finding M1 |
| An unapproved branch reported as unmerged for a day while production served it | Amogh | Asked for a diff that came back empty | [50] |
| Production crash for about six minutes (React #185) | After deploy | Live page | TESTING.md §9 |

The pattern recorded in AI-MISSES.md: the AI was reliable on individual rules it was
asked about and unreliable on how rules combine.

## What changed because of these

- A human check against the primary texts before any rule entered rules.json
  (CHALLENGE.md).
- Trust status on every rule and parameter (`CHECKED`, `ASSUMED`,
  `DESIGN ASSUMPTION, NOT LAW`).
- Mutation proofs before trusting a green suite (NIGHT-REPORT.md §B).
- Property tests over random plots and rotations (TESTING.md §4).
- A smoke test in CI and in every deploy, a guarded deploy script with automatic
  rollback, and a state block at the top of every report (TESTING.md §8–9).
- Review findings written as failing tests by a session that did not write the code.

## What is not claimed

These documents do not measure how much time AI saved, or compare with a build without
AI. A second reviewer pass is running; its verdict will be added to README.md.
