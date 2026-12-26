/**
 * The Overall on the player card (design 2026-12-19, front A1 and back K3). It reads the profiles the
 * worker stored; no skill number is worked out here. Types only from the queries module: it opens the
 * database on import.
 */
import type { TitleProfile } from '@eanhl/db/queries'
import { RECIPE_V1 } from '@eanhl/db/skill'
import { rankLabel } from '../../lib/overall/section-model.ts'
import type { CardOverall } from './card-model.ts'

/** The card's Overall for each player with a stored profile. No profile: no entry (today's card). */
export function cardOveralls(profiles: readonly TitleProfile[]): Map<number, CardOverall> {
  return new Map(
    profiles.map((p) => {
      const { overall, rank, positions } = p.detail
      return [
        p.playerId,
        {
          games: p.games,
          minGames: RECIPE_V1.minGames.main,
          numbers:
            overall === null
              ? null
              : {
                  overall: Math.round(overall.overall),
                  offence: Math.round(overall.offence),
                  defence: Math.round(overall.defence),
                  possession: Math.round(overall.possession),
                },
          rankText: rank === null ? null : rankLabel(rank, profiles).replace(' · ', ', '),
          positions: positions.map((x) => ({
            position: x.position,
            overall: x.overall === null ? null : Math.round(x.overall),
          })),
        },
      ] as const
    }),
  )
}
