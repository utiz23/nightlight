import { sql, type SQL } from 'drizzle-orm'
import { db } from '../client.js'

/** Reads and one write for Sully's private messages (`apps/discord/src/front-office/agent-dm.ts`). */

export interface ClubTotals {
  title: string
  games: number
  goals: number
  assists: number
  giveaways: number
  plusMinus: number
  pim: number
  gamesInGoal: number
}

/** The player's club games in the newest title he played for the club: our saved games only. */
export function clubTotalsSql(playerId: number): SQL {
  return sql`
    select g.name as title,
      (count(*) filter (where not s.is_goalie))::int as games,
      coalesce(sum(s.goals) filter (where not s.is_goalie), 0)::int as goals,
      coalesce(sum(s.assists) filter (where not s.is_goalie), 0)::int as assists,
      coalesce(sum(s.giveaways) filter (where not s.is_goalie), 0)::int as giveaways,
      coalesce(sum(s.plus_minus) filter (where not s.is_goalie), 0)::int as plus_minus,
      coalesce(sum(s.pim) filter (where not s.is_goalie), 0)::int as pim,
      (count(*) filter (where s.is_goalie))::int as games_in_goal
    from player_match_stats s
    join matches m on m.id = s.match_id
    join game_titles g on g.id = m.game_title_id
    where s.player_id = ${playerId}
    group by g.id, g.name, g.release_order
    order by g.release_order desc
    limit 1`
}

export async function getClubTotals(playerId: number): Promise<ClubTotals | null> {
  const r = (await db.execute<Record<string, unknown>>(clubTotalsSql(playerId)))[0]
  if (r === undefined) return null
  const n = (k: string): number => Number(r[k] ?? 0)
  return {
    title: String(r.title),
    games: n('games'),
    goals: n('goals'),
    assists: n('assists'),
    giveaways: n('giveaways'),
    plusMinus: n('plus_minus'),
    pim: n('pim'),
    gamesInGoal: n('games_in_goal'),
  }
}

/**
 * A player takes his own quote back: trust `rejected`, which no writer gets. The row stays, so the
 * same message cannot be put back by an old button. The player and source guards mean a button can
 * only touch the presser's own DM quote.
 */
export function withdrawDmQuoteSql(dedupeKey: string, playerId: number): SQL {
  return sql`
    update news_memory_events
    set trust = 'rejected'
    where dedupe_key = ${dedupeKey} and kind = 'claim' and data->>'sourceKind' = 'dm'
      and subject_player_ids = array[${playerId}]::int[]
      and trust in ('claim', 'contradicted', 'confirmed')
    returning id`
}

export async function withdrawDmQuote(dedupeKey: string, playerId: number): Promise<boolean> {
  return (await db.execute<{ id: unknown }>(withdrawDmQuoteSql(dedupeKey, playerId))).length > 0
}
