# AI budget: calendar month, test runs included

Status: Merged and live 2027-01-01 16:59 (`a8605758`; news, press, frontoffice, web; rollback `:rollback-he-2027-01-01-pre-budget-month`)

**Ask (operator):** "yes build the AI budget fix and show me".

**Cause.** The workspace stopped on 2026-12-28 and came back on 2027-01-01 00:00 UTC: its limit follows the calendar month. Our counter showed $71 for December. Paid test runs in December, from the task reports: about $25. Together about $96 of $100. Prices and recording of live calls were checked and are right (one Sonnet cache rate was too high).

**Change.**

- `budgetMonth` (1st to 1st, UTC) replaces `creditCycle` (16th to 16th) in every spend check and on the admin pages. The rule that keeps 2% of the limit for each day left is the same.
- Each paid call on the operator's PC adds a line to `~/.config/eanhl/ai-test-spend.jsonl` (in `anthropicModelCall`; not in containers, not in unit tests).
- `pnpm --filter @eanhl/discord test-spend` prints SQL that puts this month's lines in `news_ai_usage` as `test:<model>` rows. It replaces only its own rows. Running it on the live database needs the operator's OK.

**Limits.** A test run counts only after the SQL is run. Claims tools count twice (small, on the safe side). The credits (about $100, renewed about the 16th, not confirmed) are no longer a limit in the code.

**Deploy.** `news`, `press`, `frontoffice`, `web`. No migration.

**Checks.** All discord, db news and web admin tests, types. One real call (under $0.01) was noted in the ledger and gave the right SQL.
