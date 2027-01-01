# /ready and /recap for everyone with the Chel role

Status: Merged and live 2027-01-01 (`press`, `frontoffice`; rollback `:rollback-he-2027-01-01-pre-chel-commands`) · 2027-01-01 16:19

**Ask (operator):** "Other users cannot used ready or recap commands in dc".

**Cause.** `/ready` allowed only the GM. `/recap` allowed the GM and players with a linked Discord (7 people); other Chel members were refused.

**Change.** Both commands: the GM and everyone with the Chel role. `/recap` still also allows linked players. A member's `/ready` is refused if a ping was posted in the last 3 hours (it pings the team); the GM has no limit.

**Deploy.** `press` and `frontoffice`. No database change.

**Checks.** Press, front office and ready tests, types. Not tested in Discord with a real member before the deploy.
