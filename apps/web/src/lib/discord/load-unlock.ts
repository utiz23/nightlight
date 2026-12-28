import { describeUnlock, type DiscordUnlock } from '@eanhl/db/discord'
import {
  getActiveGameTitleId,
  getCardProgressForPlayers,
  getClubMemberIds,
  getEARoster,
  getPlayerDiscordUserId,
  getRosterCarryOvers,
  getUnlockEvent,
} from '@eanhl/db/queries'
import { cardFromRosterRow } from '@/components/cards/card-adapters'
import type { CardViewModel } from '@/components/cards/card-model'
import { loadPublicContracts } from '@/lib/contracts/load'
import { loadCardOveralls } from '@/lib/overall/load-card-overalls'

/**
 * One unlock's message data and graphic. Null (⇒ 404, the poster skips it)
 * when the event doesn't count any more: not a member, an AI goalie, a cleared
 * mythic, a non-counting kind (a badge level-up never counts since 2026-11-09).
 */
export async function loadDiscordUnlock(eventId: number): Promise<{
  data: DiscordUnlock
  card: CardViewModel | null
} | null> {
  const ev = await getUnlockEvent(eventId)
  if (!ev || ev.aiGoalie) return null
  if (!(await getClubMemberIds()).includes(ev.playerId)) return null
  const d = describeUnlock(ev, { mythicTheme: ev.mythicTheme })
  if (!d) return null

  const isActive = (await getActiveGameTitleId().catch(() => null)) === ev.gameTitleId
  // The Overall and the cap hit fail soft, as on the site: the card then keeps the jersey corner.
  const [roster, carryOvers, summaries, overalls, contracts] = await Promise.all([
    getEARoster(ev.gameTitleId),
    getRosterCarryOvers(ev.gameTitleId),
    getCardProgressForPlayers([ev.playerId], ev.gameTitleId),
    loadCardOveralls({ id: ev.gameTitleId, isActive }, [ev.playerId]),
    loadPublicContracts(),
  ])
  const row = [...roster, ...carryOvers].find((r) => r.playerId === ev.playerId)
  const deals = contracts.clock?.currentTitleId === ev.gameTitleId ? contracts.views : []
  const base = row
    ? cardFromRosterRow(row, summaries.get(ev.playerId), undefined, {
        overall: overalls.get(ev.playerId),
        contract: deals.find((d) => d.playerId === ev.playerId),
      })
    : null
  const card =
    base === null
      ? null
      : d.cardTheme === undefined
        ? base
        : {
            ...base,
            front: {
              ...base.front,
              theme: d.cardTheme,
              tier: d.cardTier ?? base.front.tier,
              level: d.kind === 'mythic' ? 10 : base.front.level,
            },
          }
  const name = (base?.front.name ?? ev.gamertag).toUpperCase()
  // Only a new card pings (spec); other kinds never look the ID up.
  const discordUserId =
    d.kind === 'tier' || d.kind === 'mythic' ? await getPlayerDiscordUserId(ev.playerId) : null
  const graphic = card ? 'card' : 'none'
  return {
    data: {
      eventId,
      playerId: ev.playerId,
      name,
      kind: d.kind,
      subject: d.subject,
      graphic,
      discordUserId,
    },
    card: graphic === 'card' ? card : null,
  }
}
