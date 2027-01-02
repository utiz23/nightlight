# Fights won in a row, club games only

Status: Merged and live 2027-01-01 23:02 (`d28cf2ef`, web; rollback `:rollback-he-2027-01-01-pre-fight-streak`)
Branch: `work/fight-streak`. May edit: `packages/db/src`, `apps/web/src`, this file. Operator, 2027-01-01: "yes build the fight streak".

## What it does
- Source: `ea_member_total_readings`. A change with a fight counts only when it equals our saved games on eight totals. No saved game in the stretch = a drop-in: not counted, does not break the streak.
- "9+" = at least 9: what came before cannot be told. "9" = exact.
- Player page, Club Stats, Defense: "Fights Won in a Row", from 2 up. Night card: "Fights won in a row", from 3 up, only when the streak grew that night, at most 2 players.
- No migration. Web only.

## Report
- Live data, read-only: Stick Menace 9+, Erb 1, camrazz 1+, everyone else 0 or no reading. The drop-in wins of 12-30 (2) are left out.
- Streak and card tests pass, types OK, web 1387 pass; one old failure on main too (`feed-shape.test.ts` breaks since the year is 2027).
- Night card of 01-01 and the player page seen at desktop and phone size (Chromium).
- Limits: EA's totals can arrive late, so a fight of the last game may miss the card. No Verifier.
