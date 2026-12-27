# Task: Shot map for one game and one night

- **State:** Parked (waits for the check of the new EA readings after 2 or 3 game nights)
- **Lane:** Queries + Web
- **Risk:** medium (new numbers worked out from EA's totals)
- **Slug:** game-shot-map
- **Operator approval:** 2026-12-27: "I like number 1, but lets go with your recommandations." (his favourite of the seven ideas)
- **Operator gate before merge:** yes: pictures and the check result
- **Needs a deploy:** yes: `web` (and `worker` if the per-game numbers are stored)

## Goal and visible result

The game page shows where each of our players shot and scored from in that game. A night view adds the games of one evening.

## Data

`ea_member_total_readings` (0101): the change between two readings of a player's totals gives shots and goals for 16 ice areas and 5 net
areas. A change counts only when it matches our saved games on games, goals, assists, shots, hits, PIM, giveaways and takeaways.

## Done when

- The zone shots of every shown player-game add up to that player's shots in the game file. A game that does not match shows no map.
- The page says when a map is missing because the player also played a drop-in between two readings.
- The share of player-games covered on the first 2 or 3 game nights is reported to the operator before the build starts.
