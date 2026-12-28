import { emailHtml } from '@/lib/email-html'

/**
 * A visible email address: a mailto link when `linkClassName` is given, else
 * plain text. Use this for every address on the site; see lib/email-html.ts.
 */
export function EmailAddress({
  address,
  linkClassName,
}: {
  address: string
  linkClassName?: string
}) {
  const html = emailHtml(
    address,
    linkClassName === undefined ? undefined : { className: linkClassName },
  )
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}
