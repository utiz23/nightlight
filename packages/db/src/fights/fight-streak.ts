/**
 * Fights won in a row, club games only. The game files have no fights; EA's member totals do, drop-ins
 * included. `ea_member_total_readings` keeps every change of those totals, so a change with a fight
 * in it can be matched with the games this site saved (the "compare method", task
 * 2026-12-27-worker-ea-total-readings).
 */

/** One change of a player's totals with a fight in it. */
export interface FightStep {
  fights: number
  won: number
  /**
   * `club`: the change equals our saved games. `dropIn`: no saved game in that stretch. `unknown`:
   * anything else (a stretch with both, or a game we do not have).
   */
  source: 'club' | 'dropIn' | 'unknown'
  /** The last saved game of the stretch; null for a drop-in. */
  lastGameAt: Date | null
}

export interface FightStreak {
  /** Wins in a row that are certain. */
  wins: number
  /** The real streak may be longer: what came before cannot be told. */
  atLeast: boolean
  /** The last saved game with a counted win. */
  lastGameAt: Date | null
}

/**
 * The current streak. `steps` are oldest first; `fightsBefore` is EA's count at the first reading
 * (fights nobody can place). Only wins proven to be in club games count. A drop-in never counts and
 * never breaks the streak.
 */
export function currentFightStreak(steps: readonly FightStep[], fightsBefore = 0): FightStreak {
  let wins = 0
  let atLeast = false
  let lastGameAt: Date | null = null
  const end = (more: boolean): FightStreak => ({ wins, atLeast: atLeast || more, lastGameAt })
  for (const s of [...steps].reverse()) {
    if (s.source === 'dropIn') continue
    const allWon = s.fights > 0 && s.won === s.fights
    if (s.source === 'unknown') {
      // All wins: some of them may be club wins, none is a loss. Else the streak may end here.
      if (!allWon) return end(true)
      atLeast = true
      continue
    }
    // Some won, some not: the order inside one stretch is not known.
    if (!allWon) return end(s.won > 0)
    wins += s.won
    lastGameAt ??= s.lastGameAt
  }
  return end(fightsBefore > 0)
}

/** "9+" when the streak may be longer, else "9". */
export const fightStreakText = (s: Pick<FightStreak, 'wins' | 'atLeast'>): string =>
  `${String(s.wins)}${s.atLeast ? '+' : ''}`
