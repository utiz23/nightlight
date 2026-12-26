# Task: The Overall on the player card (front A1, two backs K3)

- **State:** Running
- **Lane:** Web
- **Risk:** low (web only; reads stored numbers, writes nothing)
- **Slug:** overall-on-card (branch `work/overall-on-card`, worktree `.claude/worktrees/overall-on-card`)
- **Operator approval:** 2026-12-26, by voice: "Yeah, deploy the card design." Design picked 2026-12-19 ([spec](../superpowers/specs/2026-12-19-overall-and-game-score-design.md), [wireframes](https://claude.ai/artifact/Fb82HxEksHWCzTFUJJWRgQ), last row)
- **Built by:** Lead6 (one lane, low risk)
- **Operator gate before merge:** yes: he looks at pictures of the real cards first
- **Needs a deploy:** yes: `web`

## Goal and visible result

Front: the big number in the corner is the Overall, then position, cap hit and win %. The jersey number moves to the
badge slot. No "contract year" tag. Back: two backs. Tap once: skill and stats. Tap again: contract and up to 8 badges. A third
tap goes to the front. Under 20 counted games: the corner keeps the jersey number and counts down. Goalies keep today's corner.

## Paths

- **May edit:** `apps/web/src/components/cards/`, `apps/web/src/app/page.tsx`, `apps/web/src/app/roster/page.tsx`,
  `apps/web/src/app/roster/[id]/page.tsx`, `apps/web/src/components/roster/depth-chart.tsx`,
  `apps/web/src/components/roster/depth-chart-model.ts`, this task file
- **Must not touch:** Discord pictures (unlock, lineup, pregame) and the three stars: they pass no Overall and keep
  today's card ("Discord posts about the Overall" are out of scope in the spec)

## Checks

- web typecheck, `test:unit`, prettier. Screenshots of real cards (live database, read-only).

## Done when

- The front and both backs match the picked wireframes with real numbers; the card's Overall equals the one in the
  player page's Overall section for every ranked member; no text is cut off, on a skater and on a goalie.
- Discord pictures are unchanged (no Overall passed = the old front).

## Lead's calls (small things the wireframes leave open)

- The words "pretend, set by the GM" are left out on the back (operator 12-06: "bloated info").
- Small phone cards show the Overall with a small "OVR" label in place of the jersey number.
- An older title on the roster page shows that title's Overall and no cap hit (the deals are about now).

## Log

- 2026-12-26 Lead6: task written, branch started.
