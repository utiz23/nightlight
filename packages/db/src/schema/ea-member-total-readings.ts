import {
  bigserial,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { gameTitles } from './game-titles.js'

/**
 * Every change of a member's EA season totals (append-only). EA's totals count drop-in games, and
 * the game files lack some stats (fights, dekes, breakaways, shot zones ...). When the change
 * between two readings equals our saved club games on games, goals, assists, shots, hits, PIM,
 * giveaways and takeaways, the other stats in that change belong to those club games too.
 *
 * The worker adds a row only when the member's totals differ from the last row, so the totals of a
 * row hold from `read_at` until the next row. `payload` is EA's member object, unmodified.
 */
export const eaMemberTotalReadings = pgTable(
  'ea_member_total_readings',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    gameTitleId: integer('game_title_id')
      .notNull()
      .references(() => gameTitles.id),
    /** EA's member name, as sent. */
    gamertag: text('gamertag').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }).notNull(),
    /** SHA-256 of the payload with sorted keys. */
    payloadHash: text('payload_hash').notNull(),
    payload: jsonb('payload').notNull(),
  },
  (table) => [
    uniqueIndex('ea_member_total_readings_uniq').on(
      table.gameTitleId,
      table.gamertag,
      table.readAt,
    ),
    index('ea_member_total_readings_read_at_idx').on(table.gameTitleId, table.readAt),
  ],
)

export type EaMemberTotalReading = typeof eaMemberTotalReadings.$inferSelect
export type NewEaMemberTotalReading = typeof eaMemberTotalReadings.$inferInsert
