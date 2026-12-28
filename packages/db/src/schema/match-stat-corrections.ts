import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  integer,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { matches } from './matches.js'
import { players } from './players.js'

/**
 * The club's corrections of EA's per-game player stats (migration 0103). The worker adds `delta` to
 * EA's number each time it saves the game, so `player_match_stats` holds the corrected number and a
 * reprocess keeps it. The raw payload never changes.
 *
 * Code that compares our saved games with EA's totals (`ea_member_total_readings`) must take these
 * deltas off first: EA does not know them.
 */
export const matchStatCorrections = pgTable(
  'match_stat_corrections',
  {
    id: serial('id').primaryKey(),
    matchId: bigint('match_id', { mode: 'number' })
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    playerId: integer('player_id')
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    stat: text('stat', { enum: ['assists'] }).notNull(),
    delta: smallint('delta').notNull(),
    /** Shown on the game page. */
    note: text('note').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('match_stat_corrections_uniq').on(table.matchId, table.playerId, table.stat),
    check('match_stat_corrections_stat_check', sql`${table.stat} IN ('assists')`),
    check('match_stat_corrections_delta_check', sql`${table.delta} <> 0`),
  ],
)

export type MatchStatCorrection = typeof matchStatCorrections.$inferSelect
