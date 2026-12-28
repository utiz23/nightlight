# Task: AI budget that follows the credits and the season

- **State:** Deployed 2026-12-28 16:56 (`737d2173`; rollback `:rollback-he-2026-12-28-pre-budget`)
- **Lane:** Worker/Discord + Web labels
- **Risk:** medium (decides when the reporters write)
- **Slug:** news-budget
- **Needs a deploy:** yes: `news`, `press`, `frontoffice`, `web`; no migration

## Goal

Operator 12-28: "Review the api usage budgeting, some nights need less, some need more. figure it out"

## Findings (live database, read-only, 12-28)

- The credits renew about the 16th; the code counted calendar months. From 01-01 it would allow a new $100 on credits already partly
  spent ($39.95 since 12-16), so the credits could run out during the finals.
- December: $69.92. Jobs that failed and published nothing: $19.68 (28%). The weekly article of 12-28 (job 736): $5.15, nothing published.
- 7 of the 16 failed articles since the start had only small style faults in the last try ($14.13).
- A rewrite got the problems but not its own text, so it wrote a new text with new faults. Nothing of the fact sheet was cached.

## Built

1. `creditCycle` (16th to 16th, UTC) for every spend check and the admin pages.
2. `extrasStopUsd`: the extras (scrums, interviews, replies, story editor) stop when the money left is under 2% of the limit for each
   day left. It replaces the fixed 80%. The front office keeps its own 80% / 95%.
3. A rewrite gets its rejected text and corrects it (not when it holds a forbidden name or a crude word). The fact sheet is cached.
4. Articles: small style faults (`isSoftStyleProblem`) cost one rewrite, then they do not stop the text. Facts, names, quotes and language still do.

## Report

- Tests: discord news 462, press 769, the rest 1320; web 1388; db news and admin hub 396; types OK.
- Not done: no paid run (the savings are an estimate), no Verifier, the exact renewal day is from the operator's 10-24 note.
- Left alone: the story editor's $0.50 a night (it stays in `log`), the $100 limit.
- Live check: four services started clean, five pages 200. The real savings show after a few game nights.
