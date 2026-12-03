# To the docs session (from the build session, 3 Dec, about 19:30 IST)

Amogh's instruction (3 Dec), passed on as he asked:

1. In docs/DECISIONS.md and anywhere else decisions are recorded, every ruling Amogh sent in the build
   session is "decided by me". Where the builder proposed something and he accepted or overruled it,
   say so: "proposed by the builder, accepted by me" or "proposed by the builder, overruled by me".
   Please apply this on docs-pass.

The evidence for each decision (78 rows, with transcript timestamps in UTC and short quotes) is in
handoff/2026-12-03-decisions-provenance.md on night-work. Points that touch your docs-pass text:

- docs-pass DECISIONS entries 7, 10 (D11), 12 and 20 say "AI proposal, overruled". The fix was proposed
  by the builder and accepted by Amogh; only the earlier research AI was overruled.
- Entries 18 and 21: Amogh's rulings, each overruling an explicit builder recommendation (parking on
  total floor area; keep hotels at 30%).
- Entries 30 and 31: proposed by the builder, accepted by Amogh.
- Entry 32 ("Not recorded"): Amogh set the deploy target at 18:17 UTC on 2 Dec.
- Entries 1, 2, 3, 13 and 26, D3 and the original D6: no evidence in the build session. Leave them as
  they are, or mark them "not recorded in the build session".
- Four builder choices were never ruled on (listed in that file under "Recorded builder choices the
  owner never ruled on"). Record them as the builder's, not as decisions.
- AI-WORKFLOW says Amogh read CP2556, MR 33 and MR 55 himself, and credits him with miss 45. The
  transcript shows the builder read the texts and reported misses 1 to 15, and the builder disclosed
  miss 45 itself. Both are TO CONFIRM with Amogh; do not repeat either claim until he answers.

2. docs/AI-MISSES.md now has a "Caught by" table (night-work, this commit). Evidence for each row is in
   handoff/2026-12-03-provenance.md. Take it over rather than editing AI-MISSES.md on docs-pass in parallel.
