# Task: Extra lines on the night recap card

- **State:** Parked (waits for the check of the new EA readings after 2 or 3 game nights)
- **Lane:** Discord + Queries
- **Risk:** medium (the team looks forward to this card: it must stay quick and reliable)
- **Slug:** night-card-extra-lines
- **Operator approval:** 2026-12-27: "lets go with your recommandations. Everything else is approved"
- **Operator gate before merge:** yes: sample cards of real nights
- **Needs a deploy:** yes: `web`, `discord`

## Goal and visible result

The night card gets one or two lines such as "Stick Menace: 2 fights, 1 win" or "camrazz: 14 dekes, 9 made". Game winners are in the
game files and need no readings.

## Done when

- Every number comes from a change that matches our saved games. No match: the line is left out.
- Missing readings never delay or stop the card.
