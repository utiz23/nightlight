/**
 * The Overall on the player card (design 2026-12-19, front A1 and back K3). It reads the profiles the
 * worker stored; no skill number is worked out here. Types only from the queries module: it opens the
 * database on import.
 */
import type { TitleProfile } from '@eanhl/db/queries'
import { RECIPE_V1, startOverall, type OverallNumbers } from '@eanhl/db/skill'
import { rankLabel } from '../../lib/overall/section-model.ts'
import type { CardOverall } from './card-model.ts'

const whole = (n: OverallNumbers) => ({
  overall: Math.round(n.overall),
  offence: Math.round(n.offence),
  defence: Math.round(n.defence),
  possession: Math.round(n.possession),
})

/**
 * The card's Overall for each player with a stored profile. `newcomers`: these players also get an entry
 * when they have no counted game yet, from their last Overall in an earlier title, or 70.
 * Otherwise no profile: no entry (today's card).
 */
export function cardOveralls(
  profiles: readonly TitleProfile[],
  newcomers?: { playerIds: readonly number[]; past: ReadonlyMap<number, OverallNumbers> },
): Map<number, CardOverall> {
  const out = new Map<number, CardOverall>(
    profiles.map((p) => {
      const { overall, rank, positions } = p.detail
      const n = overall ?? p.detail.start ?? null
      return [
        p.playerId,
        {
          games: p.games,
          minGames: RECIPE_V1.minGames.main,
          numbers: n === null ? null : whole(n),
          start: overall === null && n !== null,
          rankText: rank === null ? null : rankLabel(rank, profiles).replace(' · ', ', '),
          positions: positions.map((x) => ({
            position: x.position,
            overall: x.overall === null ? null : Math.round(x.overall),
          })),
        },
      ] as const
    }),
  )
  for (const id of newcomers?.playerIds ?? []) {
    if (out.has(id)) continue
    out.set(id, {
      games: 0,
      minGames: RECIPE_V1.minGames.main,
      numbers: whole(startOverall([], newcomers?.past.get(id) ?? null, RECIPE_V1)),
      start: true,
      rankText: null,
      positions: [],
    })
  }
  return out
}
