# Bunk's ready ping: one ask a day, one count, holidays

Status: Merged and live 2027-01-01 16:37 (`frontoffice` at `a7e763cd`; rollback `:rollback-he-2027-01-01-pre-ready-holiday`)

**Ask (operator):** "look at some bunk ready issues, holiday and the interaction today".

**What happened.** 2027-01-01: `/ready` at 16:15 and the scheduled ping at 16:30 posted the same text and tagged 7 people twice. Each post counted its own reactions. 2026-12-25: 7 tagged, 0 in.

**Change.**

- The scheduled ping is skipped when the team was already asked that day.
- All open pings of a day are counted together (one player counts once; a cross on any post means out) and give one lineup card.
- A second `/ready` on a day says "Asking again".
- No scheduled ping on December 24 and 25; `/ready` still works.
- Own openers on January 1, October 31, December 26 and 31 (approved 2027-01-01).

**Deploy.** `frontoffice` only. No database change.

**Checks.** Front office tests and types.
