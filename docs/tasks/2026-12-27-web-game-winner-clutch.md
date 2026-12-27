# Task: Game-winner mark on the game page + the Clutch badge

- **State:** Deployed (0102 + `worker` + `web`, 2026-12-27; rollback `:rollback-he-2026-12-27-pre-clutch`)
- **Lane:** Database + Worker + Web (one builder, one change)
- **Risk:** medium (one CHECK in the live database; badge rules)
- **Slug:** clutch (branch `work/clutch`, worktree `.claude/worktrees/clutch`)
- **Operator approval:** 2026-12-27: "lets go with your recommandations. Everything else is approved"
- **Operator gate before merge:** yes: the live step
- **Needs a deploy:** yes: backup, migration 0102 FIRST, then `worker`, then `web`

## Goal and visible result

The game page names who scored our game winner. A new season badge, Clutch, counts game winners in club games.

## Paths

- **May edit:** `packages/db/src/cards/`, `packages/db/src/queries/{card-mythics,players}.ts`, `packages/db/migrations/0102_clutch_badge.sql`,
  `apps/web/src/lib/match-recap.ts` + tests, `apps/web/src/components/{badges,cards,matches}/`, this task file
- **Must not touch:** the other ladders, stored card events, Discord posts

## Rules

- Badge id `pgwg`, group Scoring, 30 levels from 1 to 100 game winners (the hat-trick steps).
- EA credits a game winner only in a win that was played out. Other games show no name. The opponent's scorer is not stored.
- The first run that sees a new badge family writes no card events, so Discord gets no posts about old games.

## Log

- 2026-12-27 Lead6: built and checked.
- 2026-12-27 17:57 Lead6: operator OK; backup `eanhl-pre-0102-2026-12-27.dump`, 0102, `worker`, `web`. 111 Clutch rows; the 2,331 other badge rows, all card
  tiers and levels and the 817 card events identical before and after. Badge levels are never posted to Discord (rule of 2026-11-09).

## Report

- **What changed:** "Game winner <name>" in the Three Stars header, a GWG mark in "All player scores", the Clutch badge.
- **How it was checked:** card and skill rules 74, web 1373, discord 2546 tests pass; web, worker and discord typechecks. The migration ran twice on a
  throwaway database (22 of 22 families accepted, an unknown one refused). A read-only run on live data (111 players): no tier or level
  change, no other badge level change, 0 events. Pictures at phone and desktop size (Chromium).
- **Featured badge:** changes to Clutch for two fill-ins (okc13362, catman1170).
- **Not done:** no Verifier, no WebKit (the engine is not installed on this PC now). The badge icon is a standard target, not the operator's own artwork.
- **Failures on main, not from this change:** db query tests that need a database, and 3 in `press-box-reporters.test.js`.
