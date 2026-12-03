# Documents

Every document in `docs/`, one line each. **Current** documents describe the tool as it
is at 75a758d and are kept up to date. **Record** documents are kept as written, as
evidence of how the work went; some of their lines are now stale, and those lines are
listed in [DOC-CONFLICTS.md](DOC-CONFLICTS.md). Nothing has been deleted.

## Start here (current)

| File | What it holds |
|---|---|
| [../README.md](../README.md) | The project in two minutes: what it does, how to run and test it, credits |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Diagram of inputs, engine modules, outputs and renderers; one paragraph per module |
| [DECISIONS.md](DECISIONS.md) | 32 decisions in a fixed format, with sources and who decided |
| [LIMITATIONS.md](LIMITATIONS.md) | What the tool does not know, and how it tells the user |
| [TESTING.md](TESTING.md) | Every layer of verification with its numbers and how to run it |
| [AI-WORKFLOW.md](AI-WORKFLOW.md) | How AI sessions were used, their rules, what went wrong and who caught it |
| [BIBLIOGRAPHY.md](BIBLIOGRAPHY.md) | Legal texts, research and software, each link checked on 3 Dec |
| [USE-CASES.md](USE-CASES.md) | Who would use the tool, for what, and what it does not replace |
| [ROADMAP.md](ROADMAP.md) | Future scope in three horizons, with needs and risks |
| [DOC-CONFLICTS.md](DOC-CONFLICTS.md) | Stale lines and disagreeing documents, for a ruling |

## Specification (current)

| File | What it holds |
|---|---|
| [RULES.md](RULES.md) | Every rule in words, with source and status (one stale line, see DOC-CONFLICTS) |
| [GEOMETRY.md](GEOMETRY.md) | How plot and rules become the allowed space; the hand-worked cases at 3 m overrun |
| [DESIGN.md](DESIGN.md) | The user, visual direction, tokens, layout and components; some items not yet built (STATUS.md) |
| [PRESETS.md](PRESETS.md) | The bundled examples, five figures each worked by hand |
| [TRACEABILITY.md](TRACEABILITY.md) | Every number on screen and the rules.json id it comes from (generated) |

## Records (kept as written)

| File | What it records |
|---|---|
| [STATUS.md](STATUS.md) | State on 3 Dec for the second review pass; its open questions were answered in 78e5e55 and df4602d |
| [AI-MISSES.md](AI-MISSES.md) | 50 numbered entries: what the AI got wrong or left unverified, and who caught it |
| [CHALLENGE.md](CHALLENGE.md) | Amogh's check of the research against the Thai texts, 3 Dec about 00:00 IST |
| [NIGHT-REPORT.md](NIGHT-REPORT.md) | The night of 3 Dec: decisions applied, break-it proof per module, open questions |
| [REVIEW-FIXES.md](REVIEW-FIXES.md) | Each review finding, its commit, before and after; the rulings |
| [EDGE-CASES.md](EDGE-CASES.md) | The edge cases planned before the build (some rows changed by later decisions) |
| [EDGE-CASES-COVERAGE.md](EDGE-CASES-COVERAGE.md) | Test coverage of each edge case at 15d42e5 |
| [HLD.md](HLD.md) | The high-level design as planned (some lines stale) |
| [LLD.md](LLD.md) | The low-level design as planned (some lines stale) |
| [PIPELINE.md](PIPELINE.md) | The planned pipeline and resources (the built stack differs; see BIBLIOGRAPHY.md) |
| [LIFECYCLE.md](LIFECYCLE.md) | Phases, gates and the planned schedule |
| [PLAN.md](PLAN.md) | The 48-hour schedule as planned |
| [PROMPTS.md](PROMPTS.md) | One prompt per planned build session |
| [SUBAGENTS.md](SUBAGENTS.md) | The planned split into ten subagents |
| [RESEARCH.md](RESEARCH.md) | The reading list and four routes; superseded by BIBLIOGRAPHY.md |
| [WRITEUP.md](WRITEUP.md) | A skeleton for the write-up |

## Folders (evidence)

| Folder | What it holds |
|---|---|
| [demo/](demo/) | Screenshots of the four examples at 1280 × 800, 1366 × 768 and 1920 × 1080, from production 56ec086 |
| [night/](night/) | Night of 3 Dec: proofs, scenario outputs, rules.json and cases.json diffs |
| [review/](review/) | The independent review: findings and coverage |
| [review-fixes/](review-fixes/) | Per-finding red/green output, rules.json diffs, deploy-guard proof, rollback drill, browser screenshots |

## Outside docs/

| File | What it holds |
|---|---|
| [../research/regulations.md](../research/regulations.md) | The regulations research of 2 Dec, with sources and confidence (record) |
| [../data/SOURCES.md](../data/SOURCES.md) | Where each bundled data file comes from, and its licence (current) |
| [../CLAUDE.md](../CLAUDE.md) | Rules for AI sessions in this repo (current) |
| [check-links.mjs](check-links.mjs) | Link check for README.md and docs/ (`node docs/check-links.mjs`) |
