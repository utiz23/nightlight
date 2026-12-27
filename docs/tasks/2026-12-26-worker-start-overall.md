# Task: A starting Overall for players under 20 games

- **State:** Deployed (`worker` + `web` + profiles, 2026-12-27; rollback `:rollback-he-2026-12-27-pre-start-overall`)
- **Lane:** Queries + Worker + Web (one builder, one change)
- **Risk:** medium (worker rule and stored profiles; no migration)
- **Slug:** start-overall (branch `work/start-overall`, worktree `.claude/worktrees/start-overall`)
- **Operator approval:** 2026-12-26: "ok if no overall is available then give a default starting overall to players or go off their games from past seasons"
- **Built by:** Lead6
- **Operator gate before merge:** yes: the live step (worker, web, refresh of the stored profiles) and the new text on /overall
- **Needs a deploy:** yes: `worker`, `web`, then a refresh of `skill_profiles` for NHL 27 and NHL 26 (no other table)

## Goal and visible result

No card without an Overall in the current title. Under 20 counted games a player has a **starting Overall**: his last number with us
in an earlier title (also when that was a starting one), or 70 (the average opponent) if there is none, moving with every counted game. It is marked as a start, has
no rank and is not in the team ranking. At 20 games the normal Overall takes over.

## Rule

The recipe already mixes 15 pretend games of an average opponent into every position. For a start, those 15 games are played at the
player's last Overall instead of 70. No past Overall: they stay at 70. The recipe, the Overalls and the ranks do not change.

## Paths

- **May edit:** `packages/db/src/skill/{overall,profile}.ts` + tests, `packages/db/src/queries/skill.ts` + its test,
  `apps/worker/src/skill.ts` + its test, `apps/web/src/components/cards/` (card-overall, card-model, card-front, card-back,
  player-card-compact), `apps/web/src/lib/overall/`, `apps/web/src/app/{page,roster/page,roster/[id]/page,overall/page}.tsx`,
  `apps/web/src/components/roster/overall/overall-section.tsx`, this task file
- **Must not touch:** `recipe.ts`, `skill_overalls`, ranks, Discord pictures

## Checks

- db, worker and web tests + typechecks, build; the start of every player compared with a separate calculation; stored Overalls and
  ranks identical before and after; pictures at phone and desktop size.

## Log

- 2026-12-26 Lead6: task written, branch started.
- 2026-12-26 Lead6: built. Read-only check on live data: all 17 stored profiles identical apart from the new number; the starts
  equal a separate calculation (fafafooey99: 8 games, 74.6).
- 2026-12-27 Lead6: operator "Everything else is approved"; merged, deployed, profiles of NHL 26 and NHL 27 refreshed. All stored Overalls
  and the rest of every profile identical before and after. Live cards show START OVR (fafafooey99: 77 after 12 games).

## Report

- **What changed:** `startOverall` in the skill rules; the worker stores it in the profile (`detail.start`) for players under 20 games;
  cards show it as "START OVR" (phones: "START"), the back shows "STARTING OVERALL, 8 / 20 GAMES". Players on the depth chart with no
  game this title start at their last number, or 70. One new paragraph on /overall. "— WIN" is gone from cards with no games.
- **How it was checked:** db 34 + 15, worker 24, web 1371 tests; typechecks; web and worker builds. Read-only on live data: 17 of 17 stored
  profiles identical apart from the new number; the starts equal a separate calculation. Pictures in WebKit.
- **Live step:** rollback tags, `worker` + `web` deploy, then `updateProfiles` for NHL 26 and then NHL 27 (replaces the rows of
  `skill_profiles` only; the worker does the same after every game).
- **Not done:** no Verifier. An earlier title's page still shows nothing for a player with no games in it.
