# What the AI missed, and how it was caught

They will ask this. Log every case here as it happens.
Format: what the AI said | what is true or still unknown | who caught it, how.

## Open at the end of Wednesday

1. "6 m fire lane" was treated as a setback.
   Reported requirement: a clear, drivable, unobstructed 6 m road surface
   around high-rise and extra-large buildings. A setback full of planters
   would fail. Caught by: reading a 2025 Bangkok Post report.

2. Clause numbers 41 and 44 of MR 55 come from an informal English
   translation on a forum, which itself mislabels the regulation as "No. 5".
   Not yet checked against the Thai text. Caught by: tracing the source.

3. The visualiser applies "6 m from the road centre" to every building on a
   road under 10 m. The text also has a 3 m rule for roads under 6 m, and
   the switch between them depends on height or storeys. The threshold is
   from memory. Status: unverified.

4. Side and rear distances for buildings under 23 m (2 m / 3 m), and the
   30% / 10% open ground shares, are from the AI's memory. No source was
   found in this pass. Status: unverified.

5. FAR and OSR per zone: the AI did not verify any zone's numbers. A news
   report quotes the DRAFT plan ("Y.9: FAR 5, OSR 8%"), which is not the
   2013 table. Risk: mixing the two. Status: read the 2013 table directly.

6. Corner plots and plots on two roads have their own height clauses
   (45, 46). The first plan did not mention them. Status: not modelled.

7. "OSM boxes look like the real city" assumes OSM has heights. Many
   Bangkok footprints may have none. The AI stated this from general
   knowledge and did not measure it. Status: count tags on the chosen site.

8. Google photoreal coverage of the chosen site was not confirmed. The
   coverage page is an interactive map that could not be read automatically.

9. Extra-large buildings (10,000 m2 and up) trigger rules of their own.
   The visualiser only models the 23 m switch.

## Add new entries below as you catch them

## Found on Thursday 00:00 IST by re-reading the primary texts (details in CHALLENGE.md)

10. The research missed MR33 ข้อ 29: a clear 10 x 10 m roof deck is required on a high-rise.
    Caught by reading the consolidated MR33 text clause by clause.
11. The research missed MR33 ข้อ 29/1 (amendment 69, 2564): a 3 x 10 m fire-engine pad and an
    ambulance bay. The amendment existed, but its content was not reported.
12. Height is measured to the highest part of the building (MR55 ข้อ 44, second paragraph),
    so rooftop structures count. Not reflected in the design docs.
13. The design docs put extra-large buildings (10,000 m2 or more) out of scope. In ย.10 that is
    the default case, and on roads under 10 m it is the binding limit.
    GEOMETRY.md Case B would have passed an illegal 14,400 m2 building on an 8 m soi.
    Caught by running the hand-worked numbers against MR33 ข้อ 2.
14. Building class was modelled as a user input. It is an output of the design.
15. Parking was out of scope, but it is about 25% of the GFA in a ย.10 condo.
