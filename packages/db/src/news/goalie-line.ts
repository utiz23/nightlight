import type { NewsFacts } from './contract.js'

/**
 * The AI goalie's quote at the end of a night recap (task goalie-quote). It is one paragraph of
 * its own: the code writes his numbers, the model only the words between the quote marks.
 */

export interface GoalieNightGame {
  opponent: string | null
  result: string
  scoreFor: number
  scoreAgainst: number
  mode: string | null
  saves: number
  shotsAgainst: number
  goalsAgainst: number
}

export interface GoalieNight {
  name: string
  games: GoalieNightGame[]
  saves: number
  shotsAgainst: number
  goalsAgainst: number
  /** Games of the night without an AI goalie in net (a human played). */
  otherGames: number
}

/**
 * The AI goalie who speaks for the night: the one with the most games in net; at a tie, the one
 * who played last. Null when no game has an AI goalie's line (a human played, or it ended early).
 */
export function goalieOfNight(facts: Pick<NewsFacts, 'games'>): GoalieNight | null {
  const byName = new Map<string, GoalieNightGame[]>()
  let last: string | null = null
  for (const g of facts.games) {
    const a = g.aiGoalie
    if (a === null) continue
    const line = {
      opponent: g.opponentName,
      result: g.result,
      scoreFor: g.scoreFor,
      scoreAgainst: g.scoreAgainst,
      mode: g.gameMode,
      saves: a.saves,
      shotsAgainst: a.shotsAgainst,
      goalsAgainst: a.goalsAgainst,
    }
    byName.set(a.name, [...(byName.get(a.name) ?? []), line])
    last = a.name
  }
  if (last === null) return null
  let name = last
  for (const [n, games] of byName) {
    if (games.length > (byName.get(name)?.length ?? 0)) name = n
  }
  const games = byName.get(name) ?? []
  const sum = (f: (g: GoalieNightGame) => number) => games.reduce((t, g) => t + f(g), 0)
  return {
    name,
    games,
    saves: sum((g) => g.saves),
    shotsAgainst: sum((g) => g.shotsAgainst),
    goalsAgainst: sum((g) => g.goalsAgainst),
    otherGames: facts.games.filter((g) => !g.aiGoalieInNet).length,
  }
}

const START = 'From the crease: '
const plural = (n: number, word: string): string => `${String(n)} ${word}${n === 1 ? '' : 's'}`

/** The recap's last paragraph. The numbers come from the fact sheet, never from the model. */
export function goalieParagraph(night: GoalieNight, quote: string): string {
  const over = night.games.length === 1 ? '' : ` over ${plural(night.games.length, 'game')}`
  return `${START}AI goalie ${night.name} made ${plural(night.saves, 'save')} on ${plural(night.shotsAgainst, 'shot')}${over}. "${quote}"`
}

/** The quote of `name` in a stored recap, or null. */
export function goalieQuoteOf(body: string, name: string): string | null {
  const p = body.split('\n\n').find((x) => x.startsWith(`${START}AI goalie ${name} `))
  return p === undefined ? null : (/\. "(.+)"$/s.exec(p)?.[1] ?? null)
}
