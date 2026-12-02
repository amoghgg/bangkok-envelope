# Challenge of the research and design, before building

Done 3 Dec 2026, about 00:00 IST. I re-read the primary texts myself rather than trusting either
report: the CP2556 Gazette scan, the MR33 consolidated copy (updated to amendment 69, 2564) and
the MR55 consolidated copy. I also point-tested the zoning GeoJSON.

## A. Verified: these hold

| Claim | Check | Result |
|---|---|---|
| ย.10: FAR ≤ 8:1, OSR ≥ 4% of GFA, ≥50% of open space permeable | CP2556 ข้อ 17, read in full | Holds |
| ย.10 has no condo restriction | ข้อ 17, all 29 prohibitions read | Holds. Condos are not in the list. |
| MR33 ข้อ 2: 12 m frontage on ROW ≥10 m (≤30,000 m²) or ≥18 m (>30,000 m²), connected to a road of the same width | Read | Holds |
| MR33 ข้อ 3/4/5/6: 6 m fire road, 6 m clearance above and below ground, FAR ≤10, residential open space ≥30% of plot | Read | Holds |
| MR55 ข้อ 41: road setbacks (3 m / 6 m from centreline, 1/10, 2 m) | Read | Holds. The 6 m tier applies to buildings over 2 storeys or 8 m. |
| MR55 ข้อ 44: height ≤ 2 × the horizontal distance to the far boundary of the **nearest** public road | Read | Holds |
| MR55 ข้อ 33: residential open space ≥30% of the largest floor | Read | Holds |
| Demo points | Point-in-polygon on the GeoJSON | Soi 31, Soi 33, Soi 39 and BTS Phrom Phong are in ย.10. Asok is in พ.5; Soi 24 is in ย.9. |
| Deploy target | DNS check | amoghbajpai.com is on Vercel DNS, so assignment.amoghbajpai.com is a one-line domain add |

## B. Missed by the research (found in the primary text)

1. **MR33 ข้อ 29: a high-rise needs a clear roof deck of at least 10 × 10 m** for rooftop
   escape. The top floor plate must fit a 10 × 10 square. Wedge-hugging designs taper to
   slivers at the top, so this is a real check.
2. **MR33 ข้อ 29/1 (added by amendment 69, 2564): a fire-engine pad of 3 × 10 m and an
   ambulance bay of 2.4 × 7 m**, kept clear. The ambulance bay must be within 60 m walking
   distance of the fire lift. Checklist item only.
3. **MR55 ข้อ 44, second paragraph: height is measured to the highest part of the building.**
   That includes the lift overrun and roof structures, not just the top slab. Designs must add
   rooftop structures (assume 3 m) before checking against the sky plane and the 23 m line.
4. **MR33 definition of open space (ที่ว่าง): open-air parking and anything under 1.20 m
   counts as open space.** It does not count as permeable. Open space and the 50% permeable
   share have to be tracked separately.
5. **ย.10 bans hotels over 80 rooms and offices over 10,000 m² unless they front a road with
   ROW ≥12 m (not 10 m) or are within 500 m of a station** (ข้อ 17 (8) and (10)).
   - This makes a second building type worth adding, because it changes the result.

## C. Where the design documents are wrong or too thin

6. **Extra-large (≥10,000 m²) is listed as out of scope in HLD.md. In ย.10 it is the normal
   case.**
   - FAR 8 means any plot over 1,250 m² can exceed 10,000 m².
   - On a soi with ROW <10 m, MR33 ข้อ 2 forbids both ≥23 m and ≥10,000 m². The real cap
     there is "under 23 m and under 10,000 m²", which is the classic Bangkok 8-storey soi condo.
   - This has to be in scope. It is the single most important rule interaction in the zone.
7. **GEOMETRY.md Case B is wrong.**
   - The case: a 40 × 60 m plot on an 8 m road, under 23 m.
   - FAR gave 14,400 m² in the old draft's FAR 6 (19,200 m² at ย.10's FAR 8), but MR33 ข้อ 2 caps it below 10,000 m², because 8 m is under the
     10 m road width.
   - The test as written would bless an illegal design.
8. **Building class should not be a user input.**
   - The brief says the user picks a building type (condo, ...).
   - Whether a design is high-rise or extra-large follows from its height and floor area.
   - Designs should explore both sides of the 23 m and 10,000 m² lines and say which class
     each one falls in.
9. **Parking is out of scope in HLD.md, but it decides the design.**
   - A condo over 2,000 m² is a BMA "large building", so it needs the greater of 1 space per
     120 m² and 1 per unit of 60 m² or more.
   - 12,800 m² gives about 107 spaces, roughly 3,000 m² of parking.
   - Under our call that parking counts toward FAR. A design that ignores it overstates
     sellable area by about 25%.
   - Model parking as podium floors, or as surface parking that counts as open space. Show
     the count on the checklist.
10. **Floor height 3.5 m is too tall for condos.**
    - Typical is about 3.0 m, with about 4.5 m for the ground floor, plus the rooftop
      structure from item 3.
    - At 3.5 m, the "under 23 m" design loses a floor that real projects get.
    - Make floor height a parameter, default 3.0 m.
11. **Design A ("slices from the ground up until FAR") can fail open space.**
    - On low-rise plots, setbacks of 2–3 m leave 80% or more coverage.
    - The plan's OSR at FAR 8 needs about 32% of the plot open.
    - Both designs must come out of the sweep that runs every check, not one hand-rolled rule.
12. **MR33 ข้อ 2 paragraph 3 asks for a ≥12 m-wide strip of land running from the road to the
    building.**
    - For the "any shape" requirement, flag-shaped plots must be checked: at least the
      frontage edge must be ≥12 m long, plus a width check along the access.
13. **The nearest road may not be the frontage road.**
    - Because MR55 ข้อ 44 uses the nearest public road, a plot facing a wide road with a
      narrow lane behind it gets its sky plane from the lane.
    - Call: model the chosen frontage road. If OSM shows a nearer public road, warn.

## D. Data and reliability

14. **OSM heights are sparse: 11.5% have levels and 6.9% have heights in the demo area.**
    - Sukhumvit 31–39 is full of towers, so 9 m default boxes will make the "real site" look
      wrong.
    - Options, best first:
      - Google Photorealistic 3D Tiles, if Bangkok is covered. It needs a Maps API key, so
        test that early.
      - Overture buildings, which merge more height sources.
      - Default by footprint size, labelled "estimated".
15. **Overpass in a live demo is a reliability risk**, and reviewers will try to break the
    tool.
    - Road lines are already in the vector tiles (the `transportation` layer), so take road
      geometry from the tiles.
    - Make Overpass optional.
16. **The zoning GeoJSON has no BMA licence.**
    - Bake in only what we need: the ย.10 polygons, plus neighbouring zones for detection.
    - Credit the source.
    - Detect the zone from the plot centroid. Outside ย.10, show the zone's verified FAR/OSR
      from the table, say it is not supported for designs, and warn on a boundary.
17. **The BMA 2544 ordinance is still only medium confidence** (digitised text with typos).
    - Its parking and open-space rules are close to the national ones.
    - Label every BMA-only number "medium" in the UI.

## E. Still unknown

- Whether car-park floors count toward FAR under CP2556. The plan lists no exclusions. Call:
  count them, flag it, and make it a toggle.
- Google 3D Tiles coverage of Phrom Phong (needs a key to test).
- The exact transitional wording that keeps CP2556 in force (Town Planning Act 2562 s.110).

## F. Second pass, on the updated documents (3 Dec, about 00:45 IST)

18. **ย.10's road condition for hotels and offices has a station exemption, and the docs dropped it.**
    - The rule: a 12 m road OR within 500 m of a mass-transit station (ข้อ 17 (8) and (10)).
    - Case D as written would fail a legal office next to a BTS station.
    - Fixed in RULES.md and GEOMETRY.md. We need bundled station points.
19. **The Bangkok ordinance's 30%-of-plot open space for residential (BMA ข้อ 52(1)) had dropped out of RULES.md.** Restored, as medium confidence.
20. **The small-regime side and rear distances were "not modelled"** in RULES.md, while the explainer used 3 m. Decided: 3 m on every non-road edge, stated as an assumption.
21. **Parking rates for offices and hotels are not verified.** The Bangkok "large building" floor of 1 per 120 m² applies to every use, so use that and label it.
22. **The "MR 68 changes clause 44" note is unverified.** A search found no text. Keep "overrun counts" as a parameter defaulting to true, which follows the clause 44 text that was read.
23. **Stale lines would have stopped every agent** under the "if two docs disagree, stop" rule:
    - HLD.md step 3: the user picking a class.
    - HLD.md: Overpass in the diagram.
    - LLD.md: `cls` in the rule example and a single `roadWidth` in the store.

    Fixed.
24. **Ordering in SUBAGENTS.md:** agents 2 and 4 can't run tests before a project exists. Move the scaffold (package.json, Vitest, tsconfig) into wave 0 next to Agent 1, and give dependency installs to a single owner.
25. **"Height limit = minimum over every nearby road" is stricter than the law,** which uses the road nearest the building. Kept as a conservative call, shown in the UI.
