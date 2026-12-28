import { asc, eq } from 'drizzle-orm'
import { db } from '../client.js'
import { matchStatCorrections, players } from '../schema/index.js'

/** The club's corrections of one game (migration 0103), oldest first. */
export async function listMatchStatCorrections(matchId: number) {
  return db
    .select({
      gamertag: players.gamertag,
      stat: matchStatCorrections.stat,
      delta: matchStatCorrections.delta,
      note: matchStatCorrections.note,
    })
    .from(matchStatCorrections)
    .innerJoin(players, eq(players.id, matchStatCorrections.playerId))
    .where(eq(matchStatCorrections.matchId, matchId))
    .orderBy(asc(matchStatCorrections.id))
}
