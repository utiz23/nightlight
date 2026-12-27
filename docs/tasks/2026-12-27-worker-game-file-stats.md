# Task: Game winners, penalty-kill clears and shutout periods from the game files

- **State:** Deployed 2026-12-27 17:15 (0100 + 0101, old readings imported, `worker` + `web`; backup `eanhl-pre-0100-0101-2026-12-27.dump`; rollback `:rollback-he-2026-12-27-pre-0100`)
- **Lane:** Database + Worker + Queries + Web (one builder, one change)
- **Risk:** medium (live migration that fills three new columns)
- **Slug:** game-file-stats (branch `work/game-file-stats`, worktree `.claude/worktrees/game-file-stats`)
- **Operator approval:** 2026-12-27: "Ok we have captured every individual game this season, those dont include these stats?" + "yea" (build it)
- **Built by:** Lead6
- **Operator gate before merge:** yes: the live step
- **Needs a deploy:** yes: backup, migration `0100`, `worker`, `web`, then `0100` once more

## Goal and visible result

The club-games-only season (NHL 27) shows game winners, penalty-kill zone clears (skaters and goalies) and shutout periods again,
from our saved games. Dekes, breakaways, screens, fights, offsides and skater penalty shots stay hidden: the files do not have them.

## Paths

- **May edit:** `packages/db/migrations/0100_game_file_stats.sql`, `packages/db/src/schema/player-match-stats.ts`,
  `packages/db/src/queries/member-season.ts` + test, `packages/ea-client/src/types.ts`, `apps/worker/src/{transform,ingest}.ts` +
  `transform.test.ts`, `apps/web/src/lib/stats-sources.ts`, `apps/web/src/components/roster/club-stats-tabs.tsx`, this task file

## Done when

- The new columns equal the game files for every saved line, and no other column changes.

## Live step (operator's OK)

1. Fresh backup. 2. `0100` with ROLLBACK, then for real. 3. Tag rollback images; deploy `worker`, then `web`. 4. `0100` again (a game
   saved between steps 2 and 3). 5. Check the live pages.

## Report

- **What changed:** three nullable columns on `player_match_stats`; the worker writes them for every new game; the season source reads them.
- **How it was checked:** on a scratch Postgres 16.16 with a copy of the live data (deleted after): the migration ran twice with the same
  result; 2,110 of 2,110 human lines filled; all other values identical; the worker's own re-read of the games gave the same three values
  on all 2,528 lines. Season numbers equal a separate count for all 8 teammates. db 515, web 1371, transform 16 tests; typechecks,
  eslint, web build; pages at desktop and phone size (Chromium).
- **Note:** EA credits a game winner only in a win that was played out: 103 of 149 wins.
- **Not done:** no Verifier. The worker's database suite needs Docker, so it did not run.
