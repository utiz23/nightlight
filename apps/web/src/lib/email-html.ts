/**
 * HTML for a visible email address that Cloudflare must not rewrite.
 *
 * Cloudflare's "Email Address Obfuscation" replaces every address in the HTML
 * it delivers and adds a script that puts it back. When React hydrated before
 * that script ran, the page did not match and React threw error 418 and built
 * the whole page again (found 2026-12-27; the footer has an address, so every
 * page was affected). The `email_off` comments turn it off for one address:
 * https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/
 *
 * React cannot render comments, so the markup is a string: render it with
 * `<EmailAddress>` (components/ui/email-address.tsx), never by hand.
 */
const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function emailHtml(address: string, link?: { className: string }): string {
  const text = escapeHtml(address)
  const inner =
    link === undefined
      ? text
      : `<a href="mailto:${text}" class="${escapeHtml(link.className)}">${text}</a>`
  return `<!--email_off-->${inner}<!--/email_off-->`
}
