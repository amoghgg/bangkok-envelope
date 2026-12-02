# Prompts for the build

One prompt per session. Each names the files to read, the one thing to
build, how it will be judged, and what not to touch. Paste P0 into the
project's CLAUDE.md so every session starts with it.

## P0. Project memory (CLAUDE.md)

    Project: Bangkok envelope tool. Read docs/HLD.md, docs/LLD.md,
    docs/RULES.md, docs/GEOMETRY.md and docs/EDGE-CASES.md before any work.

    Hard rules
    - src/engine imports nothing from src/map or src/ui.
    - Never edit src/rules/rules.json or src/engine/__tests__/cases.json.
      If you think one is wrong, stop and tell me why.
    - Building class is derived from height and floor area. It is never
      an input.
    - A rule that cannot be evaluated returns "manual", never "pass".
    - Write the failing test before the code. Run the tests before you
      say you are done, and paste the result.
    - Do only the task asked. List anything else you notice under
      "Not done", do not fix it.
    - If two documents disagree, stop and ask. Do not pick one.

    Commands: npm run test, npm run typecheck, npm run build.

## P1. Rule ledger to data

    Read docs/RULES.md. Create src/rules/schema.ts (Zod) and
    src/rules/rules.json with one record per rule: id, name, kind, when,
    params, source, status. Copy numbers exactly; invent none. Where
    RULES.md says ASSUMED or MANUAL REVIEW, carry that status through.
    Make "lift overrun counts toward height" and "planted ground may
    overlap the fire road" boolean params with the defaults in RULES.md.
    Then print a table of every number you wrote and the line in
    RULES.md it came from, so I can check it.
    Done when: schema parses the file; the table is complete.

## P2. Contracts and golden cases

    Read docs/LLD.md sections 2 to 4 and docs/GEOMETRY.md. Create
    src/engine/types.ts exactly as specified. Create
    src/engine/__tests__/cases.json holding Cases A to E as input and
    expected output, plus one case each side of every threshold in
    docs/EDGE-CASES.md section 1. Write no engine code. For each expected
    number, show the arithmetic in a comment file next to it.
    Done when: I can verify every expected value by hand from your notes.

## P3. One engine function, test-first (repeat per function)

    Implement <function> from docs/LLD.md section 4 in
    src/engine/<file>.ts.
    1. Write tests first from cases.json and the edge cases for this
       function in docs/EDGE-CASES.md. Run them and show they fail.
    2. Implement. Pure function, local metres, no I/O.
    3. Run all engine tests. Paste the output.
    Do not change types.ts, cases.json or any other function. If the
    spec is ambiguous, list the readings and ask.
    Order: toLocal, classifyEdges, farSideLines, buildableFootprint,
    heightAt, envelopeMesh, floorSlices, classify, runChecks.

## P4. Checks and classifier

    Implement classify() and runChecks() for every rule kind in
    rules.json. Each check returns ruleId, status (pass, fail, off,
    manual), measured, limit, unit, source. Never return a bare boolean.
    The open-space test must switch between "share of largest floor"
    and "share of plot" from the derived class. Add tests at 22.99 and
    23.00 m, 9,999 and 10,000 m2, 30,000 and 30,001 m2, and road widths
    5.99, 6, 9.99, 10, 20, 20.01.
    Done when: all pass and Case C never yields a passing large design.

## P5. Design search

    Implement generateDesigns() per docs/LLD.md and the "Two regimes"
    section of docs/GEOMETRY.md. Every candidate runs runChecks(); only
    candidates with zero fails and zero manual-blocking results survive.
    A = most floor area. B = most planted ground within 10% of A's
    area, preferring the other regime. If fewer than two distinct
    designs survive, return what exists plus a reason; never fabricate.
    Budget: 30 ms for a 20-vertex plot; report the measured time.
    Property test: no returned design has a failing check.

## P6. Walking skeleton

    Build the thinnest end-to-end path: MapLibre map centred on
    Sukhumvit Soi 39 with the OpenFreeMap style, Terra Draw polygon
    drawing, a numeric road-width field, the engine in a Web Worker with
    a request counter, design floors drawn as fill-extrusions. No
    styling, no panels beyond a JSON dump of the checks. Then deploy to
    Vercel and give me the URL.
    Done when: I can draw a plot on the live URL and see floors appear.

## P7. The sloped solid

    Add the allowed-space layer using deck.gl through @deck.gl/maplibre
    in interleaved mode, fed by envelopeMesh(). Check the installed
    versions' documentation first; do not rely on memory for this API.
    Add the per-rule toggles. If the overlay cannot be made to work in
    45 minutes, stop and report; the fallback is a three.js custom layer.
    Done when: for Case A the solid's front height reads 36 m and
    switching the height rule off visibly changes it.

## P8. Real inputs

    Roads: read road lines from the already-loaded tiles
    (transportation layer), merge segments split by tile edges, keep
    every road within 40 m, mark the one nearest the clicked edge as
    fronting. No network calls. Width stays a user-confirmed field.
    Zoning: load data/zoning-y10.geojson; a plot outside it or across
    its edge is blocked with a message. Heights: join
    data/heights.geojson to tile buildings; mark the rest estimated.
    Add three preset plots: a soi under 10 m, a clean high-rise site,
    a blocked corner plot.

## P9. Panels

    Build RulesPanel, DesignCard, Checklist and the error states in
    docs/LLD.md section 11. Every figure shows measured value, limit
    and source. "off" and "manual" are visually distinct from "pass".
    The overall green label appears only when no check is fail, off or
    manual. Use the frontend-design guidance; target a 1366 x 768 laptop.

## P10. Adversarial review (new session, no memory of the build)

    You did not write this code. Read docs/RULES.md and
    src/rules/rules.json, then src/engine. Find every place the code
    can report "pass" for a design the rules forbid. For each: the
    input that triggers it, the rule broken, the line of code. Try the
    threshold values and every row of docs/EDGE-CASES.md. Do not fix
    anything. Rank by how badly a client would be misled.

## P11. Hardening

    For each row of docs/EDGE-CASES.md, state: covered by test <name>,
    blocked with message <text>, or not handled. Then handle the "not
    handled" rows in order, one commit each, test first.

## P12. Pre-submit

    Read the git log, docs/AI-MISSES.md and docs/DECISIONS.md. Draft
    docs/WRITEUP.md from the skeleton. Use only facts present in those
    files; mark anything you cannot source as TODO for me.

## Habits that keep sessions on track
- Start each session with "read CLAUDE.md and the docs it names, then
  tell me your plan in five lines before writing code".
- When a result looks wrong, ask "show me the arithmetic by hand for
  this case" before asking for a fix.
- End each session with "what did you assume that is not in the docs?"
  and log the answer in AI-MISSES.md.
