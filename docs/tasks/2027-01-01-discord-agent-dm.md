# Private messages with Sully, on and off the record

Status: Merged, live since 2027-01-01
Lane: discord, db
Branch: work/sully-dm

## Goal

A linked player writes to Sully in a Discord DM and Sully answers. Off the record by default. The
player can put one message of his own on the record with a button, and take it back.

## May edit

apps/discord/src/front-office\*, packages/db/src/queries/agent-dm.ts (+ index),
packages/db/src/news/memory/claim-types.ts, docker-compose.yml, this file.

## Rules

- Sully only. Linked players only; a stranger gets one fixed line a day.
- The text is never stored or logged. The chat is read back from Discord (12 messages, 24 hours).
- 10 answers per player per day; the front office budget and the extras stop apply.
- A message in real distress gets a fixed line out of character.
- No deals in a DM: Sully sends him to /deal.
- On the record = a memory claim ("<name> says on the record: ..."). Nothing posts by itself.
- FO_DM_MODE: empty = off, trial = operator only (needs a linked operator), live = linked players.

## Report

- 2027-01-01 23:28 Lead6: built. No migration. Front office, press, news and db news tests pass; 17 new tests.
  Example chats ran on the real AI with read-only live facts. The first runs answered "in a meeting"
  too often (the contract-talk checks were too strict); fixed in dmProblems.
- Not done: not tried in a real Discord DM; no second reviewer; the data policy page does not
  mention DMs yet.
- 2027-01-01 23:31 Lead6: operator OK. Merged, frontoffice deployed, `FO_DM_MODE=live` in the server .env. Rollback image `:rollback-he-2027-01-01-pre-sully-dm`; off switch: empty the variable and restart. First real DM still to be checked.
