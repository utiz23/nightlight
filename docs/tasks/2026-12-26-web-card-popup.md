# Task: The full player card on phones (pop-up on the player page)

- **State:** Deployed 12-26 17:21 (`web`)
- **Lane:** Web
- **Risk:** low (web only; reads nothing new, writes nothing)
- **Slug:** card-popup (branch `work/card-popup`, worktree `.claude/worktrees/card-popup`)
- **Operator approval:** 2026-12-26, by voice: "Sure." to "build this large pop-up card for phones on the player page and deploy it to the live website once it passes those tests"
- **Built by:** Lead6 (one lane, low risk)
- **Operator gate before merge:** no (approved with the deploy, if the tests pass)
- **Needs a deploy:** yes: `web`

## Goal and visible result

On phones the player page shows only the small card, which has no back, so the two new backs could not be reached
(operator, 12-26: "on the player page, it does nothing when you tap it"). Now a tap on the small card opens the full
card, large, in the middle of the screen. Tap it to turn it; X, a tap outside or Escape closes it. The home carousel
keeps going to the player page.

## Paths

- **May edit:** `apps/web/src/components/cards/hero-card.tsx`, `card-popup.tsx` (new), `card-locker.css`, `card-turn.ts`, `card-front.tsx`,
  `card-back.tsx`, `player-card.tsx`, `card-overall.test.ts` (same folder), this task file
- **Must not touch:** what the card faces show, the carousel, the depth chart, Discord pictures

## Checks

- web typecheck, `test:unit`, prettier, build. Real taps at phone sizes in WebKit and Chromium, skater and goalie, before
  and after the deploy.

## Log

- 2026-12-26 Lead6: task written, branch started.
- 2026-12-26 Lead6: found while testing: in WebKit a turn starts with the new side mirrored for a moment (also in the live
  card). Paths widened for the fix: the sides swap when the card is edge-on.
- 2026-12-26 Lead6: built and checked. State Verify.
- 2026-12-26 Lead6: merged `dff4c219`, `web` deployed 17:21. Rollback `:rollback-he-2026-12-26-pre-card-popup`. The same tap checks on the live site: 62 of 62 in
  WebKit and in Chromium; 9 pages 200; no mirrored side.

## Report

- **What changed:** on phones a tap on the small card on the player page opens the full card (`card-popup.tsx`, a native
  modal dialog). The two sides of a turning card now swap when it is edge-on, on every screen size.
- **How it was checked:** typecheck, eslint on the changed files, unit tests 1370/1370, prettier, production build. Real taps on a
  read-only preview of the live data: 62 of 62 checks in WebKit and in Chromium (skater, goalie; 390, 320 and 600 px wide, and
  a phone on its side): opens, fits the screen, three faces, X, tap outside, Escape, no page errors. Turns frozen at 5,
  115, 155 and 400 ms: no mirrored side (before the fix WebKit showed one). Reduced motion works.
- **Not done:** no check on a real iPhone; no Verifier.
- **Changed for users:** as above; the desktop card works as before.
