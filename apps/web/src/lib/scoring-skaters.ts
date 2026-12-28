/**
 * Who can lead the scoring lists: everyone with a game as a skater. Not `players.position`: that is
 * the position of the player's latest game, so one night in goal took a top scorer off the lists.
 */
export function scoringSkaters<T extends { skaterGp: number }>(roster: readonly T[]): T[] {
  return roster.filter((r) => r.skaterGp > 0)
}
