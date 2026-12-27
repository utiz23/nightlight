/**
 * Keeps every change of EA's member season totals (table ea_member_total_readings, migration 0101).
 */
import { createHash } from 'node:crypto'
import { db, eaMemberTotalReadings } from '@eanhl/db'
import { desc, eq } from 'drizzle-orm'

type Member = Record<string, unknown>

/** Hash of the member object, independent of the key order EA happens to send. */
export function memberHash(member: Member): string {
  const sorted = Object.keys(member)
    .sort()
    .map((k) => [k, member[k]])
  return createHash('sha256').update(JSON.stringify(sorted)).digest('hex')
}

/** The members whose totals differ from their last saved reading (or have none). */
export function changedMembers(
  members: readonly Member[],
  last: ReadonlyMap<string, string>,
): { gamertag: string; payloadHash: string; payload: Member }[] {
  return members.flatMap((payload) => {
    const gamertag = payload.name
    if (typeof gamertag !== 'string' || gamertag === '') return []
    const payloadHash = memberHash(payload)
    return last.get(gamertag) === payloadHash ? [] : [{ gamertag, payloadHash, payload }]
  })
}

/** Append one row per member whose totals changed. Returns how many. */
export async function saveMemberReadings(
  gameTitleId: number,
  members: readonly Member[],
  readAt: Date,
): Promise<number> {
  const t = eaMemberTotalReadings
  const last = await db
    .selectDistinctOn([t.gamertag], { gamertag: t.gamertag, payloadHash: t.payloadHash })
    .from(t)
    .where(eq(t.gameTitleId, gameTitleId))
    .orderBy(t.gamertag, desc(t.readAt))
  const changed = changedMembers(members, new Map(last.map((r) => [r.gamertag, r.payloadHash])))
  if (changed.length === 0) return 0
  await db
    .insert(t)
    .values(changed.map((c) => ({ ...c, gameTitleId, readAt })))
    .onConflictDoNothing()
  return changed.length
}
