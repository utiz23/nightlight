# Task: Save every change of EA's member totals, and show EA's count for the stats the files lack

- **State:** Deployed 2026-12-27 17:15 (0100 + 0101, old readings imported, `worker` + `web`; backup `eanhl-pre-0100-0101-2026-12-27.dump`; rollback `:rollback-he-2026-12-27-pre-0100`)
- **Lane:** Database + Worker + Queries + Web
- **Risk:** medium (new table, worker step, visible numbers)
- **Slug:** ea-total-readings (branch `work/ea-total-readings`, on top of `work/game-file-stats`; same worktree)
- **Operator approval:** 2026-12-27: "lets go with your suggestions, for now we can draw from ea in these categories and in the future
  we will phase it out and only collect it organically."
- **Built by:** Lead6
- **Operator gate before merge:** yes: the live step
- **Needs a deploy:** yes: backup, migrations `0100` + `0101`, import of the old readings, `worker`, `web`, then `0100` once more

## Goal and visible result

1. NHL 27 shows dekes, breakaways, screens, fights, offsides and skater penalty shots again: EA's totals, drop-ins included, marked †.
2. The worker keeps every change of a member's EA totals (`ea_member_total_readings`), so our own club-only count can replace them.

## The compare method

The change between two readings belongs to our club games when it equals our saved games on games, goals, assists, shots, hits, PIM,
giveaways and takeaways. Test on 57 readings from the backups (10-05 to 12-27): 746 of 1,049 player-games recovered (71%): camrazz 91 of 99,
silkyjoker85 187 of 211, Stick Menace 69 of 240, HenryTheBobJr 192 of 216, MrHomiecide 42 of 42, JoeyFlopfish 98 of 98, Ordinary_Samich
67 of 130, fafafooey99 0 of 13. Those readings are a day or more apart; the worker reads about every 5 minutes.

## Report

- **How it was checked:** scratch Postgres 16.16 with a copy of the live data (deleted after): 0100 and 0101 (twice), the import (128 rows
  from 59 readings), the worker step (saves a change once, nothing when equal). db 515, web 1371, worker 17 tests; typechecks, eslint on the
  changed files, web build; pages at desktop and phone size (Chromium). Per-game numbers of † stats divide by EA's games.
- **Import file:** `_local/ea-readings/2026-12-27-import.sql` on the main PC (not in git: data). `recover-check.py` next to it is the test.
- **Not done:** no Verifier. Next task: after a few game nights, compare, then show our own count with a "tracked since" date (fights, dekes,
  breakaways, offsides, penalty shots, shot zones).
