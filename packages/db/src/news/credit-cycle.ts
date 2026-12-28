/**
 * The credit month of the AI budget (task 2026-12-28 news budget). The operator's API credits renew
 * on this day of the month (UTC), not on the 1st: a calendar month would allow a second full limit
 * on credits that are already partly spent.
 */
export const NEWS_CREDIT_DAY = 16

const DAY_MS = 86_400_000

/** The credit month that contains `now`: `start` included, `end` not; `daysLeft` counts today. */
export function creditCycle(now: Date): { start: Date; end: Date; daysLeft: number } {
  const shift = now.getUTCDate() >= NEWS_CREDIT_DAY ? 0 : -1
  const at = (months: number) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + shift + months, NEWS_CREDIT_DAY))
  const end = at(1)
  return { start: at(0), end, daysLeft: Math.ceil((end.getTime() - now.getTime()) / DAY_MS) }
}

/** The share of the limit kept for the core work (game posts, recaps, columns) of each day left. */
export const CORE_SHARE_PER_DAY = 0.02

/**
 * The spend at which the extras (scrums, interviews, replies, the story editor) stop today. It
 * rises every day, so a busy night may use what quiet nights saved.
 */
export function extrasStopUsd(limitUsd: number, now: Date): number {
  return limitUsd * Math.max(0, 1 - CORE_SHARE_PER_DAY * creditCycle(now).daysLeft)
}
