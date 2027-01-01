/**
 * The month of the AI budget: the calendar month in UTC. The Claude workspace has a monthly usage
 * limit that starts again on the 1st at 00:00 UTC (the API said so on 2026-12-29, when it was
 * reached and the reporters were silent for three game nights).
 */
const DAY_MS = 86_400_000

/** The budget month that contains `now`: `start` included, `end` not; `daysLeft` counts today. */
export function budgetMonth(now: Date): { start: Date; end: Date; daysLeft: number } {
  const first = (months: number) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + months, 1))
  const end = first(1)
  return { start: first(0), end, daysLeft: Math.ceil((end.getTime() - now.getTime()) / DAY_MS) }
}

/** The share of the limit kept for the core work (game posts, recaps, columns) of each day left. */
export const CORE_SHARE_PER_DAY = 0.02

/**
 * The spend at which the extras (scrums, interviews, replies, the story editor) stop today. It
 * rises every day, so a busy night may use what quiet nights saved.
 */
export function extrasStopUsd(limitUsd: number, now: Date): number {
  return limitUsd * Math.max(0, 1 - CORE_SHARE_PER_DAY * budgetMonth(now).daysLeft)
}
