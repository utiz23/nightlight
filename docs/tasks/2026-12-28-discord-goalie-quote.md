# Task: the AI goalie's quote in the night recap

- **State:** Deployed 2026-12-29 19:59 (`c8e35a25`, `news`; rollback `:rollback-he-2026-12-29-pre-goalie-quote`). First quote not seen yet: the AI account is at its limit.
- **Lane:** Discord (+ one query in `packages/db`)
- **Risk:** low (the recap is stored without a quote when anything fails)
- **Slug:** goalie-quote
- **Needs a deploy:** yes: `news` only. No migration.

## Goal

Operator 12-28: "yes build the recap quote and show me examples". The night recap ends with one line from Matteo Lehmann or
Jonas Wagner. Characters: [sheets](../planning/2026-12-28-goalie-characters.md).

## Built

- `goalie-line.ts` (db): who speaks, his saves and shots (from the fact sheet), the paragraph "From the crease: ...".
- `goalie-quote.ts` (discord): one call writes five lines; the code drops numbers, player names, repeats, crude words and a pet
  subject used in the last four quotes; one call picks the best that fits the results. Then `cycle.ts` adds the paragraph.
- Only the night recap. Not in game posts, big-game articles or the weekly feature.

## Report (2026-12-28 18:52)

- 12 real nights (11-28 to 12-27) with the live model, nothing stored or posted: 12 of 12 got a quote. $0.16 for 12, about
  1.3 cents a night. All dry runs together: $0.30.
- Tests: discord (all parts) and db news pass; types OK. No Verifier.
- Limit: the check that a line fits the results is a model's judgement, not code.
