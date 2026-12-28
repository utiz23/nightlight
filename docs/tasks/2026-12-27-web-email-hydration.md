# Task: The brief loading error (React 418) on every page

- **State:** Deployed (`web`, 2026-12-27; rollback `:rollback-he-2026-12-27-pre-email-fix`)
- **Lane:** Web
- **Risk:** low (how four email addresses are written into the page; same look, same links)
- **Slug:** email-hydration (branch `work/email-hydration`, worktree `.claude/worktrees/email-hydration`)
- **Operator approval:** 2026-12-27: "yes" to "find the cause and build a fix, and show you before anything goes live"
- **Operator gate before merge:** yes
- **Needs a deploy:** yes: `web`

## Cause

Cloudflare's "Email Address Obfuscation" rewrites every address in the delivered HTML and adds a script that puts it back. When React
hydrated before that script ran, the footer did not match: error 418, and React built the whole page again. Proof on the live site:
script blocked = 20 errors in 20 loads; Cloudflare's change undone = 0 in 20.

## Fix

`EmailAddress` writes the address as ready-made HTML between Cloudflare's `email_off` markers. React does not compare that block, so the
error cannot come back if Cloudflare ignores the markers. A test fails when any page code writes an address without it.

## Paths

- **May edit:** `apps/web/src/lib/email-html.ts` + test, `apps/web/src/components/ui/email-address.tsx`,
  `apps/web/src/components/legal/legal-prose.tsx`, `apps/web/src/components/nav/site-footer.tsx`, `apps/web/src/content/legal/privacy.tsx`, this task file

## Report

- **How it was checked:** the new test failed on the 4 old places and passes now; web 1375 tests, typecheck, build. The built site with a
  Cloudflare stand-in and no repair script, after React took over: 7 of 7 pages without an error, also with the markers removed. Control
  (the same change to plain footer text): the error on 7 of 7. A first version of this test looked too early and had a wrong control.
- **Known failure, not from this change:** `legal-http` test 23 (1 of 38): the data policy page and its draft differ. The earlier notes
  "23 fails" and "`test:http-legal` 23" mean test number 23, one failure.
- **Not done:** no Verifier, no WebKit.
- **Side effect:** the addresses are plain in the page again, so spam bots can read them.

## Log

- 2026-12-27 Lead6: cause proven, fix built.
- 2026-12-27 20:31 Lead6: operator OK, merged, deployed. Live: Cloudflare no longer rewrites the address; script blocked = 0 errors in 24 loads (before: 20 of 20).
- 2026-12-27 20:31 Lead6: a second, rarer cause is left on /stats: 2 errors in 81 loads (418, args "HTML"); 0 in 41 on a player page. Resume: find it (a new task).
