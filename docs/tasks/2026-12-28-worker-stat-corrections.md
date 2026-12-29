# Task: club corrections on top of EA's numbers

- **State:** Deployed 2026-12-28 18:22 (`20fbf4e3`, migration 0103; rollback `:rollback-he-2026-12-28-pre-stat-corrections`, backup `eanhl-pre-0103-2026-12-28.dump`)
- **Lane:** Worker + Web
- **Risk:** medium (changes stored stats)
- **Slug:** stat-corrections
- **Needs a deploy:** yes: migration 0103 first, then `worker` and `web`, then `reprocess --ea-match-id 5994195370050`

## Goal

Operator 12-27/28: the 3rd goal of game 3573 (4-0 vs South Mountain Golers) was shown unassisted, but silkyjoker85 (primary) and
HenryTheBobJr (secondary) assisted it. "this is something that you need to add to the stats"

## Built

- Table `match_stat_corrections` (0103): game, player, stat (assists only), delta, note. EA's payload does not change.
- `persistTransform` adds the deltas to EA's line each time it saves a game, so a reprocess keeps them.
- The game page says "Corrected by the club", with the player and the note.

## Report

- Rehearsed on a temporary copy of the live data (deleted after): a reprocess without the correction changes nothing; with it, only
  Silky (2 to 3 A) and Erb (1 to 2 A) change; a second reprocess changes nothing.
- NHL 27 totals: Silky 227 A / 391 P to 228 / 392; Erb 276 A / 393 P to 277 / 394. Overall after game 3581: Silky 82.50 to 82.52,
  Erb 87.12 to 87.14; ranks the same. 28 stored Overalls change, all from game 3573 on, all theirs.
- Tests: worker 61, web 1388, db 38; types OK. No Verifier. `with-test-db` suites not run (no Docker on the main PC).
- Not covered: badges and cards follow in the next worker cycle. The Discord post of the game stays as it is.
- For later: the EA readings compare must take the deltas off first (noted in the schema).
- **Live 2026-12-28 18:22:** game 3573 shows Silky 3 A, Erb 2 A and the note. Season totals: only these two lines changed (228 / 392 and 277 / 394).
