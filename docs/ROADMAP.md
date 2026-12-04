# Roadmap

Future scope in three horizons. Nothing here is built. Each item says why, what it
needs, and the risk. Items come from LIMITATIONS.md, STATUS.md (not done) and
research/regulations.md.

## Next

### More zones
- **Why:** the tool covers ย.10 only. ย.8, ย.9, พ.4 and พ.5 also have no condo
  restriction (research/regulations.md §3), and พ.5 (Asok) and ย.9 (Soi 24) border the
  demo area.
- **What it needs:** each zone's FAR, OSR and use conditions as rules.json records;
  the zone table is already extracted from the Gazette (research/regulations.md §2).
  Golden cases per zone. The zones ย.3 to ย.7 and พ.1 to พ.3 add road-width and
  station conditions for condos (CP2556 ข้อ 36).
- **Risk:** ข้อ 36's road conditions (continuous road, distance from the road edge)
  cannot be checked from tile data, so more rows would read "needs review".

### Parcel data
- **Why:** plots are drawn by eye (LIMITATIONS.md §3).
- **What it needs:** a cadastral source for Bangkok parcels with terms that allow use
  in a browser. None was found during research.
- **Risk:** no open source may exist; licensing.

### Real road widths
- **Why:** every result depends on a typed width; the examples use assumed widths.
- **What it needs:** the right-of-way width per road, including planned widening lines
  (สาย ก / สาย ข), which count at their planned width (CP2556 ข้อ 36).
  research/regulations.md §7 lists the BMA ArcGIS service (layer 0, planned roads) as a
  lead.
- **Risk:** that service was HTTP-only and timed out from outside Thailand; data may
  need to be prepared offline and bundled, with a licence question like the zoning map.

### The corner-plot clauses (MR 55 ข้อ 45 and 46)
- **Why:** corner and two-road plots now get the lowest limit and "needs review".
- **What it needs:** the wider-road rule with its 60 m conditions, per building, as
  test cases worked by hand first.
- **Risk:** the 60 m conditions depend on the building's length along each road, which
  couples the height line to the design. The search would have to check it per
  candidate.

## Later

### The 2027 plan as a switch
- **Why:** the fourth revision is expected around mid-2027 (research/regulations.md §1).
- **What it needs:** the published regulation and map; a second plan record in
  rules.json; a switch in the panel; never mixing values between plans.
- **Risk:** zone names and boundaries change. The draft is not law until published.

### Parking layouts
- **Why:** parking is an area estimate at 28 m² a space (LIMITATIONS.md §4).
- **What it needs:** a ramp-and-bay layout per floor, and a basement option with the
  6 m clearance of MR 33 ข้อ 4 below ground.
- **Risk:** layouts depend on structure and core position; the estimate may be close
  enough for screening.

### Daylight and cost
- **Why:** a developer screens on value, not only on floor area.
- **What it needs:** a sun and sky-view model on the surrounding buildings; cost and
  sale-price inputs from the user.
- **Risk:** neighbour heights are mostly estimated (LIMITATIONS.md §3), so daylight
  results would rest on weak data.

## Research

### Reading regulations with a language model, under human check
- **Why:** the rules sit in separate Thai documents. Reading them took most of the
  first night, and the first AI research pass missed rules and combinations
  (AI-MISSES 1 to 15).
- **What it needs:** a pipeline in which a language model proposes rule records with
  clause references and quoted Thai text, and a person checks each record against the
  source before it enters rules.json. Adhikary and ZamaniGoldeh (2026) describe a
  similar split for BNBC 2020 (BIBLIOGRAPHY.md).
- **Risk:** this project's own record shows the AI was reliable on single rules and
  unreliable on how they combine (AI-MISSES, "Pattern worth stating"). Every record
  still needs the human check; the gain may be in speed, not in trust.
