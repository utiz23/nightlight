# Task: Club games only from NHL 27 on

- **State:** Deployed (`web`, 2026-12-27; rollback `:rollback-he-2026-12-27-pre-club-only`)
- **Lane:** Queries + Web (one builder, one change)
- **Risk:** medium (many visible numbers drop; read queries only)
- **Slug:** club-games-only (branch `work/club-games-only`, worktree `.claude/worktrees/club-games-only`)
- **Operator approval:** 2026-12-27: "yea we only count club games for the site" + "yea lets use only club games"
- **Built by:** Lead6
- **Operator gate before merge:** yes: the before/after numbers
- **Needs a deploy:** yes: `web` only. No migration, no live database write

## Goal and visible result

EA's member totals include drop-in games. From NHL 27 on, Home, Roster, the player pages, the career totals and the awards use our
saved club games instead. Older titles keep EA's totals or the archive: we do not have every club game from those years.

## Paths

- **May edit:** `packages/db/src/queries/{member-season,players,stats,awards,positions,index}.ts` + tests, `apps/web/src/app/{page,roster/page,roster/[id]/page}.tsx`,
  `apps/web/src/components/roster/`, `apps/web/src/components/stats/stats-table/notes.ts`, `apps/web/src/lib/stats-sources.ts` + test, this task file
- **Must not touch:** stored tables, worker, badges, contracts, Discord

## Done when

- NHL 27 numbers equal a separate count of the saved games; titles before NHL 27 and the two AI goalies do not change.

## Log

- 2026-12-27 Lead6: built on the branch; checked read-only on live data.

- 2026-12-27 Lead6: operator "yes merge"; merged, deployed `web`, live pages checked.
- 2026-12-27 Lead6: correction. Game winners, penalty-kill clears and shutout periods ARE in the saved game files (`skgwg`, `skpkclearzone`,
  `glsoperiods`); we never stored them as columns. Dekes, breakaways, screens, fights, offsides and skater penalty shots are not in them.

## Report

- **What changed:** new `memberSeasonStats` (club numbers from NHL 27 on, EA's before). Stats that only EA counts are hidden for NHL 27
  (dekes, breakaways, screens, fights, game winners, penalty shots). Labels say "Club games only". Zone maps still come from EA and now say "includes drop-ins".
- **How it was checked:** 128 of 128 club numbers equal a separate count; 1,560 of 1,560 older-title and AI-goalie fields are unchanged. db 515
  and web 1371 unit tests, typechecks, prettier, web build. 48 of 48 page loads on the build answered 200; pictures at desktop and phone size (Chromium only).
- **Award changes:** most career hits moves from Stick Menace to silkyjoker85; Stick Menace goes back from 4,000 to 3,000 career points.
- **Known failures, not from this change:** `test:http-auth` 11 (no login settings on this PC); `test:http-legal` 23 (the policy page and its
  draft differ on main).
- **Exception to "never compute on read":** the goalie-only record and a few save counts are counted per read (query 33 ms).
- **Not done:** no Verifier, no WebKit. Badges that use EA totals, zone maps and the past seasons in the contract model still include drop-ins.
