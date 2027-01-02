import { sql, type SQL } from 'drizzle-orm'
import { db } from '../client.js'
import { currentFightStreak, type FightStep, type FightStreak } from '../fights/fight-streak.js'

/** The totals a change must share with our saved games before it counts as a club game's. */
const MATCH_KEYS = [
  ['skgp', 'count(*)'],
  ['skgoals', 'sum(s.goals)'],
  ['skassists', 'sum(s.assists)'],
  ['skshots', 'sum(s.shots)'],
  ['skhits', 'sum(s.hits)'],
  ['skpim', 'sum(s.pim)'],
  ['skgiveaways', 'sum(s.giveaways)'],
  ['sktakeaways', 'sum(s.takeaways)'],
] as const

/**
 * Every change of EA's fight count per player, oldest first, with what it was (see `FightStep`).
 * `until`: only readings up to then. A stretch without a saved game is a drop-in only when no
 * saved game ended just after it (EA's totals can be a moment ahead of a game's end time).
 */
export function listFightStepsSql(
  gameTitleId: number,
  playerIds: readonly number[],
  until: Date | null,
): SQL {
  const num = (k: string) => `coalesce((r.payload->>'${k}')::int, 0)`
  const same = MATCH_KEYS.map(([k], i) => `c.v${String(i)} = g.v${String(i)}`).join(' and ')
  return sql`
    with r as (
      select p.id as player_id, t.read_at, t.payload
      from ea_member_total_readings t join players p on p.gamertag = t.gamertag
      where t.game_title_id = ${gameTitleId}
        and p.id in (${sql.join(
          playerIds.map((id) => sql`${id}`),
          sql`, `,
        )})
        ${until === null ? sql`` : sql`and t.read_at <= ${until.toISOString()}::timestamptz`}
    ), c as (
      select r.player_id, r.read_at as b, lag(r.read_at) over w as a,
        ${sql.raw(num('skfights'))} as total,
        ${sql.raw(num('skfights'))} - lag(${sql.raw(num('skfights'))}) over w as fights,
        ${sql.raw(num('skfightswon'))} - lag(${sql.raw(num('skfightswon'))}) over w as won,
        ${sql.raw(
          MATCH_KEYS.map(([k], i) => `${num(k)} - lag(${num(k)}) over w as v${String(i)}`).join(
            ', ',
          ),
        )}
      from r window w as (partition by r.player_id order by r.read_at)
    )
    select c.player_id, c.a is null as first, c.total, c.fights, c.won, g.last_game_at,
      case when g.v0 > 0 and ${sql.raw(same)} then 'club'
        when g.v0 = 0 and not g.just_after then 'dropIn'
        else 'unknown' end as source
    from c
    cross join lateral (
      select ${sql.raw(
        MATCH_KEYS.map(
          ([, e], i) => `coalesce(${e} filter (where m.played_at <= c.b), 0)::int as v${String(i)}`,
        ).join(', '),
      )},
        max(m.played_at) filter (where m.played_at <= c.b) as last_game_at,
        coalesce(bool_or(m.played_at > c.b), false) as just_after
      from player_match_stats s join matches m on m.id = s.match_id
      where s.player_id = c.player_id and not s.is_goalie and m.game_title_id = ${gameTitleId}
        and m.played_at > c.a and m.played_at <= c.b + interval '10 minutes'
    ) g
    where c.a is null or c.fights <> 0
    order by c.player_id, c.b`
}

/** The current club-games fight streak of each player that has a reading. */
export async function getFightStreaks(
  gameTitleId: number,
  playerIds: readonly number[],
  until: Date | null = null,
): Promise<Map<number, FightStreak>> {
  const out = new Map<number, FightStreak>()
  if (playerIds.length === 0) return out
  const rows = await db.execute<{
    player_id: number
    first: boolean
    total: number
    fights: number | null
    won: number | null
    last_game_at: string | Date | null
    source: FightStep['source']
  }>(listFightStepsSql(gameTitleId, playerIds, until))
  const steps = new Map<number, { before: number; list: FightStep[] }>()
  for (const r of rows) {
    const id = Number(r.player_id)
    const s = steps.get(id) ?? { before: 0, list: [] }
    steps.set(id, s)
    if (r.first) s.before = Number(r.total)
    else
      s.list.push({
        fights: Number(r.fights),
        won: Number(r.won),
        source: r.source,
        lastGameAt: r.last_game_at === null ? null : new Date(r.last_game_at),
      })
  }
  for (const [id, s] of steps) out.set(id, currentFightStreak(s.list, s.before))
  return out
}
