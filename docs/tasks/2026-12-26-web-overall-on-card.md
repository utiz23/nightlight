# Task: The Overall on the player card (front A1, two backs K3)

- **State:** Deployed 12-26 16:57 (`web`)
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
  this task file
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
- 2026-12-26 Lead6: built and checked. State Verify.
- 2026-12-26 Lead6: operator OK by voice ("Yes, go ahead"). Merged `53f8402c`, `web` deployed 16:57. Rollback `:rollback-he-2026-12-26-pre-overall-card`.

## Report

- **What changed:** the front (Overall, cap hit, win %, jersey number in the badge slot), two backs with a third tap to the
  front, the countdown under 20 games, and "OVR" on the small phone cards. On the player page, the home carousel and the depth
  chart. Goalies keep the jersey corner; their table on the back no longer overlaps. The front shows no "CY".
- **How it was checked:** web typecheck, unit tests 1369/1369, prettier, production build. Pictures from the live database through
  a read-only link: 5 members, all 10 themes, a made-up goalie card, phone and desktop. The card and the Overall section read the same stored
  profile (Silky: 82, 3rd shared, 84/74/88 in both).
- **After the deploy:** 9 live pages answer 200. A real skater card and a real goalie card turn through all sides in Chromium and in
  WebKit (the iPhone engine), with no page errors; pictures looked at.
- **Not done:** no check on a real iPhone; no Verifier.
- **Changed for users:** the featured badge is no longer on the front of cards with an Overall (picked design); on phones the
  small card shows the Overall in place of the jersey number.
