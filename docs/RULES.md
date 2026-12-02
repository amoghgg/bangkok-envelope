# Rules as data

Confidence: HIGH = read in a primary or official source.
MED = secondary source or informal translation. LOW = from memory only.
Nothing below has yet been checked against the Thai gazette text.

## R1  Setback from the public road            MR 55 (B.E. 2543), clause 41
- Road narrower than 6 m: building at least 3 m from the road centre line.
- Taller buildings, road under 10 m: at least 6 m from the road centre line.
- Road 10 m to 20 m: at least 1/10 of the road width from the road boundary.
- Road over 20 m: at least 2 m from the road boundary.
- Confidence: MED. Source is an informal English translation.
- Open issue: the height/storey threshold that switches from the 3 m line to
  the 6 m line (believed: over 2 storeys or over 8 m). LOW. Verify.

## R2  Height against road width               MR 55, clause 44
- Height at any point <= 2 x horizontal distance from that point,
  measured perpendicular, to the boundary on the FAR side of the road.
- Formula: h(d) <= 2 * (roadWidth + d), d = distance behind the front boundary.
- Confidence: MED. Same informal translation, supported by a 2024 Thai
  journal paper that describes road-based height control under MR 55.
- Open issues: how height is measured (to roof slab? parapet?); what counts
  as the road boundary when a widening line exists.

## R3  Plots on two roads, corner plots        MR 55, clauses 45 and 46
- Special cases let the wider road govern for a limited depth (60 m appears
  in the translation).
- Confidence: LOW. NOT MODELLED. Decide: support, or block with a message.

## R4  High-rise threshold                     Building Control Act
- High-rise = 23 m or taller.
- Confidence: HIGH (definition quoted from the Act in a Japanese
  government summary of Thai building law).

## R5  Clear space round high-rise and extra-large buildings   MR 33
- A clear road surface at least 6 m wide, unobstructed, around the building
  so fire engines can get in and out.
- Confidence: MED-HIGH (industrial estate handbook; Bangkok Post, May 2025,
  quoting a Department of Public Works legal expert: "even plant pots" count
  as obstructions).
- Open issue: it is a clear, drivable strip, not only a setback. The tool
  treats it as a 6 m setback on all sides. Say so in the UI.

## R6  Road access for tall or large buildings MR 33
- Buildings taller than 23 m are not permitted on roads narrower than 10 m.
- Over 30,000 m2 total floor area: frontage of at least 12 m on a road at
  least 18 m wide, itself connected to a road at least 18 m wide.
- Confidence: MED (Bangkok Post 2018; industrial estate handbook).
- Open issue: BMA rules also limit buildings up to 9,999 m2 to roads of at
  least 6 m (Bangkok Post). The exact ladder of thresholds needs the text.

## R7  Side and rear distance for buildings under 23 m   MR 55, clause 50
- Walls with openings: 2 m if under 9 m tall, 3 m if 9 m to under 23 m.
- Confidence: LOW. From memory, not confirmed in this research pass.

## R8  Floor area ratio (FAR)                  Bangkok Comprehensive Plan 2013
- Total floor area <= FAR x plot area. FAR is set per land-use zone.
- Confidence that FAR zoning exists and that the 2013 plan is in force: HIGH.
- Zone-by-zone values: NOT YET VERIFIED. Fill from the plan's own table.

## R9  Open space ratio (OSR)                  Bangkok Comprehensive Plan 2013
- Open ground >= OSR x total floor area. OSR is set per zone, paired with FAR.
- Confidence in the definition: MED. Zone values: NOT YET VERIFIED.

## R10 Open ground on the plot                 MR 55, clause 33
- Housing: at least 30% of the plot open. Commercial: at least 10%.
- Confidence: LOW. From memory.

## Which plan is in force
The 2013 plan (third revision). The fourth revision finished its 90-day
public display on 9 November 2026, drew about 5,000 petitions, and is
expected to take effect around mid-2027. Do NOT mix values from the draft
(for example the draft's "Y.9: FAR 5, OSR 8%") with the 2013 table.

## Record format

    {
      "id": "R2",
      "name": "Height against road width",
      "appliesTo": ["all"],
      "params": { "ratio": 2 },
      "source": "MR 55 (B.E. 2543) cl. 44",
      "confidence": "MED",
      "note": "Measured to the far-side road boundary"
    }
