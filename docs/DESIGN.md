# Design

Pillar 2 (3 Dec). Written before any layout or 3D work; the code follows this file.

## The user

A developer or an architect, at a laptop, with a client beside them. They know what a setback and a
floor area ratio are; the client does not. Within a minute they want to say "on this plot, on this
soi, you can build this much, this high, and here is the rule that stops you going further". They
will be asked "why?" about any number, so every number must be able to show its working.

## Visual direction

A drawing-office instrument, not a dashboard: white paper, black ink, hairlines, and colour reserved
for meaning. The answer comes first, in a sentence a client can follow, and the evidence sits one click
below it. The 3D view reads like a physical massing model under a single light, so the shape of the
law is visible before any number is read.

## Category convention, and our position

The category (parametric massing and feasibility tools) shares one convention: a map with 3D massing,
a side panel of metrics, scenario comparison, and an exportable summary. We keep that convention so a
professional knows where to look. We copy no product's look, names or branding.

Position: **the tool that explains itself.**

## What we do differently

1. Every number carries a "show working" mark: click it for formula, inputs, result, clause and status.
2. Trust chips on every rule: *checked against the Thai text*, *assumed*, *needs review*, with a legend.
3. The limit comes first, in words: "This plot is limited by its 8 m road", then the numbers.
4. The rule steps and their switches sit beside the model, so the shape of the law can be replayed.
5. Design cards state that each design passes every modelled rule, and link to what is not modelled.
6. Estimated neighbour heights and user-confirmed road widths are marked, on the map and in the panel.
7. Usable cold: an example is computed on open, so there is a result in under 30 seconds.

## Colour tokens

Colour is used for meaning only. Status is never colour alone: each status has an icon and a word.

| Token | Value | Meaning |
|---|---|---|
| `--ink` | `#16181d` | text |
| `--ink-2` | `#4b5160` | secondary text |
| `--ink-3` | `#6b7280` | tertiary text, disabled |
| `--rule` | `#e3e5e9` | hairlines |
| `--paper` | `#ffffff` | panel |
| `--paper-2` | `#f5f6f8` | header, hover |
| `--action` | `#1f4fd1` | the one action colour (buttons, links, focus) |
| `--focus` | `#ffbf47` | focus ring (3 px, outside) |
| `--allowed` | `#5e9fd6` | allowed space (fill at 16% opacity, edges at 100%) |
| `--heightline` | `#d68a1c` | the sloping height-line face, and the height line in diagrams |
| `--design-a` | `#3949ab` | design A (solid) |
| `--design-b` | `#2b8a6e` | design B (solid) |
| `--flats` / `--parking` | design colour / `#9aa1ad` | stacking diagram |
| `--pass` | `#1e7a46` | pass, with ✓ and the word |
| `--review` | `#946200` | needs review, with ! and the words |
| `--fail` | `#b3261e` | fail, with ✕ and the word |
| `--off` | `#6b7280` | rule switched off, with – and the word |

Contrast: every text colour above is at least 4.5:1 on `--paper` (AA).

## Type

One pair: **IBM Plex Sans** (text, with IBM Plex Sans Thai for the Thai clause glosses in the same
design) and **IBM Plex Mono** (working and formulas). Fonts are bundled with the app (no third-party
font server). Figures are tabular (`font-variant-numeric: tabular-nums`) wherever numbers line up.

| Step | Size / line | Use |
|---|---|---|
| `--t-xs` | 12 / 16 | source lines, legends |
| `--t-sm` | 13 / 18 | rows, inputs |
| `--t-md` | 14 / 20 | body |
| `--t-lg` | 16 / 22 | card figures, section titles |
| `--t-xl` | 20 / 26 | the site sentence |
| `--t-xxl` | 24 / 28 | card headline figure |

Weights: 400 body, 500 labels, 600 figures and titles.

## Spacing

A 4 px base: `4, 8, 12, 16, 24, 32`. The panel has 24 px side padding, sections 24 px apart, rows 8 px.

## Layout

- Product header (48 px): name, the example switcher, and Method and limits.
- Left panel, answer first, top to bottom: the site sentence (large); warnings under it; design A
  and B cards side by side; "How the rules shape this site" with Replay; checks grouped Shape /
  Amount / Access, one line each, expandable; inputs; method and limits.
- At 1366 x 768 the sentence and both cards are visible without scrolling.
- The map takes at least 55% of the width; the panel is `min(560px, 45vw)`.
- No clipping from 1280 to 1920 wide.

## Units and numbers

- Area: `9,998 m²` (thousands separator, a thin space before the unit, a real superscript ²).
- Metres: one decimal, `21.0 m`; floor counts are whole.
- Thai clauses carry a gloss: `MR 55 clause 44 (ข้อ 44)`.
- Display formatting never changes an engine result; the engine's own numbers are formatted only.

## 3D view

- Allowed space: translucent `--allowed` tint, crisp edges, faint floor contours; the sloping
  height-line face takes `--heightline`.
- Designs: solid in their own colour, floor lines, the lift overrun visible as its own block.
- Neighbours that hide the plot go translucent; estimated neighbour heights stay labelled.
- One light direction, three-tone sides, a soft contact shadow.
- On load, the camera eases to a three-quarter view from across the fronting road.
- Labels: road width, setback, height at the front face, total height.
- At least 50 fps while orbiting at 1366 x 768 (measured and reported).

## Components

| Component | States designed |
|---|---|
| Button (primary, secondary, quiet) | rest, hover, focus, pressed, disabled |
| Segmented control (examples, use) | rest, hover, focus, selected, disabled |
| Text / number field with unit and help | rest, hover, focus, invalid, disabled |
| Checkbox (rule switches) | off, on, hover, focus, disabled |
| Status mark (icon + word) | pass, needs review, fail, off |
| Trust chip (checked / assumed / needs review) | static, with legend |
| Design card (A, B) | rest, hover, focus, selected |
| Check row (one line, expandable) | collapsed, expanded, hover (highlights in 3D), focus |
| "Show working" mark on a number | rest, hover, focus, open |
| Warning line (under the sentence) | with its action buttons |
| Stacking diagram (one bar per floor) | per design |
| Scenario strip (pin up to three) | empty, 1 to 3 pinned |
| First-run strip (three steps) | shown, dismissed |
| Map labels (road width, setback, heights) | |

Nothing uses a default browser control look.
