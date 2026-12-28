# Task: Club Finals, Season 2

- **State:** Deployed 2026-12-28 about 13:03 (`worker` + `web`, `f9d3a43f`; rollback `:rollback-he-2026-12-28-pre-finals-s2`; backup `eanhl-pre-finals-s2-2026-12-28.dump`)
- **Lane:** Worker + Web
- **Risk:** medium (finals rounds feed the site, Discord, the reporters and the lineup post)
- **Slug:** club-finals-s2
- **Deadline:** 2026-12-31 (operator 12-27: "btw finals start in 4 days"; the in-game countdown of 11-29 said 33 days)
- **Needs a deploy:** yes: `worker`, then `web`

## Goal

1. **A new season starts a new run.** `deriveClubFinals` (`apps/worker/src/club-finals.ts`) reads all finals games of the title as one
   line. Attempt 3 (11-13 to 11-14, 8-3, two rounds won) is still `active`, so the first new game would become round 3, game 1 of it.
   Close an open run when the next finals game is in another club season (`club_seasons`: Season 2 started 2026-11-19), and decide how
   the closed run is stored (the memory code already knows an `outcome` of `closed`). The same applies after a won final.
2. **Home page parts back:** revert `f3a6f7fd`. Test revert 12-27: conflicts only in `record-strip.tsx` and one task file. Show the current season only.
3. **Check** that game badges, the Discord post, news, the ready ping (Ray on finals nights) and the finals storyline show round 1 for a new run.

## Report

- **Round count:** a break of more than 14 days between finals games starts a new run (`NEW_FINALS_GAP_DAYS`, the same 14 days as the news
  memory and the ready ping). No migration; the open November run stays `active` in the table and the readers treat it as closed.
- **Home page:** `f3a6f7fd` reverted; `currentClubFinals` shows only the running club season's finals. The parts come with the first finals
  game and go at the season's end or 14 days after the last game.
- **How it was checked:** worker finals 17, web 1388, discord finals/ready/cycle 60 tests; web typecheck. Temporary copy of the live
  database with games 3573-3581 marked as finals: old rule = attempt 3, round 3; new rule = attempt 4, round 1; the 37 November rows are
  identical. Home page seen before, during and after a run, 1280 and 390 px, no page errors.
- **Attempt number:** goes on over the title (the next run is attempt 4).
- **Not done:** no Verifier.

## Not known

- Whether Season 2 uses the same rules (first to 4 wins, 4 losses end the run, 4 rounds) and the same EA code (gameType10, code 10).
  Check the panel on the first finals night.

## Log

- 2026-12-27 23:41 Lead6: task written from a read-only check.
- 2026-12-28 00:27 Lead6: operator "yes build both and show me before it goes live"; built on `work/club-finals-s2`.
