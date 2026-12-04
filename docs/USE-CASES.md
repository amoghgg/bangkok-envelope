# Use cases

Who might use the tool, and for what. These are intended uses. None has been tested
with a real user of that kind.

## A developer screening a site

- **Question:** "On this plot, on this soi, how much can I build, how high, and what
  stops me going further?"
- **What the tool shows:** a sentence naming the limit ("This plot is limited by its
  8 m road"), two designs with floor area, floors, height and class, and the check
  rows behind each.
- **What it does not replace:** a survey of the plot and the road's right-of-way; a
  feasibility study by an architect; legal advice. The tool covers one zone and one
  area (LIMITATIONS.md §2).

## An architect at first sketch

- **Question:** "What is the allowed volume before I draw anything, and which rule
  shapes each face?"
- **What the tool shows:** the allowed space in 3D on the real site, the steps that cut
  it (road setback, boundary clearance, height line, class cap) with Replay, and a
  switch per shape rule.
- **What it does not replace:** design. There are no cores, structure, layouts or
  basements, and floor area is indicative (LIMITATIONS.md §4).

## A broker explaining why a narrow soi limits value

- **Question:** "Why is a plot on an 8 m soi worth less than one on a 12 m road, at the
  same size?"
- **What the tool shows:** the same 40 × 60 m Soi 35 plot at 8 m and at 12 m. At 8 m,
  design A is 9,998 m² in 6 floors; at 12 m, 19,202 m² in 20 floors (PRESETS.md §1, §2).
  The site sentence names the MR 33 road rule.
- **What it does not replace:** a valuation. The widths in the examples are assumed,
  not measured (LIMITATIONS.md §3).

## A student of Thai building law

- **Question:** "How do the Comprehensive Plan, MR 33, MR 55 and the BMA ordinance
  combine on one plot?"
- **What the tool shows:** each rule with its clause (with the Thai gloss), its number
  for this plot, its status and its trust chip; rules switched off to see their
  effect.
- **What it does not replace:** the legal texts. The tool is one reading, not checked
  by a Thai professional (LIMITATIONS.md §1). BIBLIOGRAPHY.md links the sources.

## A planner testing a rule change

- **Question:** "What happens to buildable volume on this kind of plot if a threshold
  changes?"
- **What the tool shows:** today, only the effect of switching shape rules off. Rule
  values live in `src/rules/rules.json`, so a planner working with the code could change
  one and rerun the tests and examples.
- **What it does not replace:** a policy model. There is no screen control for rule
  values, and results are for single plots, not a district (ROADMAP.md).
