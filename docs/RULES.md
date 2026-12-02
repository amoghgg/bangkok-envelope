# Rules as data

Status key
CHECKED  = Amogh read it in the Thai text (CP2556, MR 33, MR 55, zoning map).
ASSUMED  = working value, not yet read in the text.
The detailed reading is in docs/CHALLENGE.md in the repo.

## Zone: ย.10 (Bangkok Comprehensive Plan 2013, CP2556)          CHECKED
- FAR 8: total floor area <= 8 x plot area.
- OSR 4%: open space >= 4% of total floor area.
- Half of that open space must be planted ground water can soak into.
  Open-air parking counts as open space but NOT as planted ground.
  Track the two quantities separately.
- Condominiums: no use restriction.
- Hotels over 80 rooms and offices over 10,000 m2: road ROW at least 12 m
  wide, OR within 500 m of a mass-transit station (ข้อ 17 (8), (10); the
  distance is measured from the station surroundings, ข้อ 37). CHECKED.
  Needs bundled BTS/MRT station points. Phrom Phong BTS is about 1.1 km
  from Soi 39, so the demo sois are mostly outside the 500 m ring.
- Demo area: Sukhumvit Soi 31, 33, 39 and BTS Phrom Phong are all ย.10.
  Asok is พ.5 and Soi 24 is ย.9, for contrast.

## Building class is an OUTPUT
- High-rise: 23 m or taller. Height is measured to the highest part of
  the building, so the lift overrun counts.
- Extra-large: total floor area 10,000 m2 or more.
- In ย.10 extra-large is the normal case: any plot over 1,250 m2 can
  pass 10,000 m2 at FAR 8.

## MR 33: high-rise and extra-large buildings                   CHECKED
- R-33-road: site must front a road at least 10 m wide with 12 m of
  frontage; over 30,000 m2 the road must be at least 18 m.
  CONSEQUENCE: on a soi under 10 m the building must stay under 23 m
  AND under 10,000 m2. This is the key rule interaction in ย.10.
- R-33-cl3 fire road: a clear, unobstructed traffic surface at least
  6 m wide round the building. A setback cannot prove this. It needs a
  continuous drivable route with nothing in it.
- R-33-cl4 boundary: building's outer edge at least 6 m from other
  land AND from a public road, basements included. So the front is 6 m
  too, whatever MR 55 says.
- R-33-cl6 open space: 30% of the PLOT for housing, 10% for
  non-residential.
- R-33-cl2 also needs the fronting road to run on, without a break, to
  another public road of the same width class. MANUAL REVIEW.
- R-33-roof (clause 29): a high-rise needs a clear 10 x 10 m roof deck.
  A design that tapers under the height line can fail this at the top.
- R-33-2021: the 2021 amendment requires a 3 x 10 m fire-engine pad and
  an ambulance bay.

## MR 55                                                         CHECKED
- R-55-cl41 road setback. General rule: road under 6 m, 3 m from the
  road centre. For buildings over 2 storeys or over 8 m, row buildings,
  commercial, factory, public and warehouse uses: road under 10 m, 6 m
  from the centre; 10 to 20 m, one tenth of the width; over 20 m, 2 m.
- R-55-cl33 open space: 30% (housing) or 10% (other) of the LARGEST
  FLOOR AREA, not of the plot. The first draft had this wrong.
- R-55-cl50 walls with openings: 2 m up to 9 m tall, 3 m above 9 m and
  under 23 m. Solid walls have their own branches. NOT MODELLED.
- UNVERIFIED (searched 3 Dec, no text found): MR 68 (2020) added a third paragraph to clause 44 that leaves certain
  separately built rooftop structures out of the height. READ THIS: it
  decides whether the lift overrun counts. Also adds clauses 51 to 53.
  A reading copy that stops at clause 50 is not the current text.
- R-55-height: height at any point <= 2 x horizontal distance to the far
  side of the NEAREST public road. The nearest road may be a lane behind
  the plot, not the road the plot faces.

## BMA 2544 (Bangkok ordinance)                                 MEDIUM (digitised text)
- ข้อ 52(1): residential buildings keep 30% of the PLOT open. Applies in
  the small regime too, where MR 55 only asks 30% of the largest floor.
  Take the strictest of all open-space tests.
- ข้อ 55: over 15 m tall, 2 m clear all round.
- Small-regime side and rear distance: model 3 m on every non-road edge
  (walls with openings above 9 m, MR 55 ข้อ 50 / BMA ข้อ 54). Blank-wall
  branches are not modelled; stated as an assumption.

## Parking                                                        CHECKED (ratio from Amogh's note)
- Large building (BMA: over 2,000 m2): the greater of 1 space per 120 m2
  and the per-use rate. Per-use rates for office and hotel are NOT
  verified, so use 1 per 120 m2 for all uses and label it.
  Condo units of 60 m2 or more: 1 per unit (BMA ข้อ 84(3)).
- Basis (decision 2, 3 Dec)                                       ASSUMED
  The 1 per 120 m2 is taken on the NON-PARKING floor area (rules.json
  parkingBasis = nonParkingGfa). Parking sits inside the building and counts
  in the floor area, so a total T splits into flats F and parking:
  largest whole F with F + 28 x ceil(F / 120) <= T.
  12,800 m2 total -> F 10,364, 87 spaces, 2,436 m2 of parking
  (10,365 would need 87 spaces and total 12,801).
- Roughly 25% of the floor area. Cannot be left out of a design.

## Still assumed
- Lift overrun: 3 m above the top floor (decision 1, 3 Dec); rules.json
  overrun = 3. cases.json at 3 m is on branch cases-overrun-3m awaiting
  approval. Whether MR 68 excludes some rooftop structures is still open.
- Floor-to-floor: 3.0 m for a condo.
- Area per parking space including aisles: 28 m2.

## Which plan
The 2013 plan is in force. The fourth revision finished public display
on 9 Nov 2026 and is targeted for 2027; the date that counts is its
legal publication, not a forecast. Never mix draft values into the 2013 table.

## Record format

    {
      "id": "R-33-road",
      "name": "Road wide enough for the class",
      "kind": "roadAccess",
      "when": { "class": ["high", "xl"] },
      "params": { "minRoad": 10, "minRoadOver30000": 18, "minFrontage": 12 },
      "source": "MR 33",
      "status": "CHECKED"
    }
