import { getTitleProfiles, listPastOveralls } from '@eanhl/db/queries'
import { cardOveralls } from '@/components/cards/card-overall'
import type { CardOverall } from '@/components/cards/card-model'

/**
 * The Overall for the cards of one title. In the current title every player gets a number: his own,
 * or a starting one. An earlier title is closed: a player with no games in it gets none.
 * A failed read gives no Overalls at all (today's card), never a wrong starting number.
 */
export async function loadCardOveralls(
  title: { id: number; isActive: boolean },
  playerIds: readonly number[],
): Promise<Map<number, CardOverall>> {
  try {
    const [profiles, past] = await Promise.all([
      getTitleProfiles(title.id),
      title.isActive ? listPastOveralls(title.id) : null,
    ])
    return cardOveralls(profiles, past === null ? undefined : { playerIds, past })
  } catch {
    return new Map()
  }
}
