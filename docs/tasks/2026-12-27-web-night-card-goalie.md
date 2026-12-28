# Task: A goalie line on the night card, and the current card on Discord unlocks

- **State:** Deployed (`web`, 2026-12-27; rollback `:rollback-he-2026-12-27-pre-night-goalie`)
- **Lane:** Web + Queries
- **Risk:** low (two Discord pictures; no data change)
- **Slug:** night-card-goalie (branch `work/night-card-goalie`, worktree `.claude/worktrees/night-card-goalie`)
- **Operator approval:** 2026-12-27: "build the goalie line and s / also check the card generation if its up to date and showing the proper cards"
- **Operator gate before merge:** yes
- **Needs a deploy:** yes: `web` only (the `discord` service ignores the new field)

## What changes

1. Night card: an "In goal" block (GP, SV, SV%) when a person played goal in a counted game. Never for the AI goalies. At most 3. A dash when no shot was faced.
2. Card-unlock picture: the Overall and the cap hit, as on the site. It had the old front on purpose (scope of `2026-12-26-web-overall-on-card`).

## Report

- **How it was checked:** db 30, web 1376, discord 2546 tests; typecheck. Pictures drawn from the live data (read-only): 12-27 so far, 12-13 (Beev 3 GP, 43 SV, .705), unlock 1016. 12-26 (AI goalies only): same content and same message text as live.
- **Card check:** unlock 1016 (Stick Menace, tier 4) is right; the lineup picture of game 3575 matches the stored lines and tiers.
- **Not done:** no Verifier. The lineup and pregame pictures still show the jersey number, not the Overall.

## Log

- 2026-12-27 21:41 Lead6: built; pictures sent to the operator.
- 2026-12-27 21:44 Lead6: operator "yes merge both and deploy the website"; merged and deployed. Both pictures drawn by the live site are right.
