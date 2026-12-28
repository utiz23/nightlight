import type { MatchStatCorrection } from '@eanhl/db'

type Correction = Pick<MatchStatCorrection, 'playerId' | 'stat' | 'delta'>

/**
 * EA's line of one player with the club's corrections of that game on top (migration 0103). The input
 * is always EA's own line, so running it again on a reprocess gives the same result. Never below 0. Assists are
 * the only stat the table takes.
 */
export function withCorrections<T extends { assists?: number | undefined }>(
  stats: T,
  playerId: number,
  corrections: readonly Correction[],
): T {
  const mine = corrections.filter((c) => c.playerId === playerId)
  if (mine.length === 0) return stats
  const delta = mine.reduce((sum, c) => sum + c.delta, 0)
  return { ...stats, assists: Math.max(0, (stats.assists ?? 0) + delta) }
}
