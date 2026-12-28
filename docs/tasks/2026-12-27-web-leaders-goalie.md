# Task: A night in goal takes a player off the Home page leaders

- **State:** Deployed (`web`, 2026-12-27; rollback `:rollback-he-2026-12-27-pre-leaders`)
- **Lane:** Web
- **Risk:** low (who is on the Home page scoring lists)
- **Slug:** leaders-goalie (branch `work/leaders-goalie`, worktree `.claude/worktrees/leaders-goalie`)
- **Operator approval:** 2026-12-27: "why isnt stick menace showing up on the website stat leaders rn"
- **Operator gate before merge:** yes
- **Needs a deploy:** yes: `web`

**Cause:** the Home page left out everyone with `players.position = 'goalie'`. That column holds the position of the latest game.
**Fix:** everyone with at least one game as a skater counts (`apps/web/src/lib/scoring-skaters.ts`).

## Report

- **How it was checked:** web 1377 tests, typecheck; local page on the live data (read-only), All and 6s: Stick Menace first in points (523 / 477) and goals (259 / 239). Live without the fix: missing. No other page uses this rule.
- **Not done:** no Verifier.

## Log

- 2026-12-27 22:10 Lead6: cause found, fix built.
- 2026-12-27 23:41 Lead6: operator "yes merge the leaders fix and deploy the website"; live: Stick Menace first in points (523) and goals (259).
