# Block 6: readable panel (verified on production 85ee153, 1366 x 768)

There is no raw JSON anywhere in the panel. Each check is one row with:
- the result word plus an icon (pass, fail, needs review, off), each in its own colour;
- the label and the source clause with the rule id;
- the measured value and the limit with its comparison and unit.

The design cards show the class per design. Rules whose confidence is not HIGH are labelled
"assumed" or "medium confidence". Results resting on a design assumption say so, for example
"pass (assumes a 50 m2 lift core)".

Screenshots per scenario (the Soi 39 plot):
- panel-condo-8m*.png
- panel-condo-12m*.png
- panel-office-10m*.png
The first image of each shows the designs; the -checks and -checks-2 images show the rows.
