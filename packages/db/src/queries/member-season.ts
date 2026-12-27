import { and, eq, getTableColumns, isNull, sql, type SQL } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import { FIRST_CARD_RELEASE_ORDER } from '../cards/badge-catalog.js'
import { db } from '../client.js'
import {
  eaMemberSeasonStats,
  gameTitles,
  matches,
  playerGameTitleStats,
  playerMatchStats,
  playerPositionStats,
  players,
} from '../schema/index.js'

/**
 * The site counts club games only (operator, 2026-12-27). EA's member totals also count drop-in
 * games, so from this title on a member's season line comes from the games this site saved. The
 * first such title is NHL 27, the first one tracked from its start; older titles keep EA's totals.
 */
export const FIRST_CLUB_ONLY_RELEASE_ORDER = FIRST_CARD_RELEASE_ORDER

const ea = getTableColumns(eaMemberSeasonStats)

/** Games in goal per player and title: `player_game_title_stats` has no goalie-only record. */
const inGoal = db
  .select({
    playerId: playerMatchStats.playerId,
    gameTitleId: matches.gameTitleId,
    wins: sql<number>`(count(*) filter (where ${matches.result} = 'WIN'))::int`.as('ig_wins'),
    losses: sql<number>`(count(*) filter (where ${matches.result} = 'LOSS'))::int`.as('ig_losses'),
    otl: sql<number>`(count(*) filter (where ${matches.result} = 'OTL'))::int`.as('ig_otl'),
    despSaves: sql<number>`coalesce(sum(${playerMatchStats.despSaves}), 0)::int`.as('ig_desp'),
    pokechecks: sql<number>`coalesce(sum(${playerMatchStats.pokechecks}), 0)::int`.as('ig_poke'),
    penShots: sql<number>`coalesce(sum(${playerMatchStats.penShots}), 0)::int`.as('ig_pen_shots'),
    penSaves: sql<number>`coalesce(sum(${playerMatchStats.penSaves}), 0)::int`.as('ig_pen_saves'),
    brkShots: sql<number>`coalesce(sum(${playerMatchStats.breakawayShots}), 0)::int`.as(
      'ig_brk_shots',
    ),
    brkSaves: sql<number>`coalesce(sum(${playerMatchStats.breakawaySaves}), 0)::int`.as(
      'ig_brk_saves',
    ),
    pkClearZone: sql<number>`coalesce(sum(${playerMatchStats.pkClearZone}), 0)::int`.as('ig_pkc'),
    shutoutPeriods: sql<number>`coalesce(sum(${playerMatchStats.shutoutPeriods}), 0)::int`.as(
      'ig_so_periods',
    ),
  })
  .from(playerMatchStats)
  .innerJoin(matches, eq(matches.id, playerMatchStats.matchId))
  .where(eq(playerMatchStats.isGoalie, true))
  .groupBy(playerMatchStats.playerId, matches.gameTitleId)
  .as('in_goal')

/** Skater counts that no totals table stores, summed from the saved games. */
const inSkates = db
  .select({
    playerId: playerMatchStats.playerId,
    gameTitleId: matches.gameTitleId,
    gameWinningGoals: sql<number>`sum(${playerMatchStats.gameWinningGoals})::int`.as('is_gwg'),
    pkClearZone: sql<number>`sum(${playerMatchStats.pkClearZone})::int`.as('is_pkc'),
  })
  .from(playerMatchStats)
  .innerJoin(matches, eq(matches.id, playerMatchStats.matchId))
  .where(eq(playerMatchStats.isGoalie, false))
  .groupBy(playerMatchStats.playerId, matches.gameTitleId)
  .as('in_skates')

/** `wing` is left wing + right wing, so it is never summed with them. */
const posSum = (c: PgColumn, name: string) =>
  sql<number>`coalesce(sum(${c}) filter (where ${playerPositionStats.position} <> 'wing'), 0)::int`.as(
    name,
  )
const posGp = (position: string, name: string) =>
  sql<number>`coalesce(sum(${playerPositionStats.gp}) filter (where ${playerPositionStats.position} = ${sql.raw(`'${position}'`)}), 0)::int`.as(
    name,
  )

/** The skater counts that only the per-position table stores, summed over the positions. */
const asSkater = db
  .select({
    playerId: playerPositionStats.playerId,
    gameTitleId: playerPositionStats.gameTitleId,
    lwGp: posGp('leftWing', 'sk_lw'),
    rwGp: posGp('rightWing', 'sk_rw'),
    cGp: posGp('center', 'sk_c'),
    dGp: posGp('defenseMen', 'sk_d'),
    ppGoals: posSum(playerPositionStats.ppGoals, 'sk_ppg'),
    shGoals: posSum(playerPositionStats.shGoals, 'sk_shg'),
    hatTricks: posSum(playerPositionStats.hatTricks, 'sk_hat'),
    passCompletions: posSum(playerPositionStats.passCompletions, 'sk_pc'),
    passAttempts: posSum(playerPositionStats.passAttempts, 'sk_pa'),
    faceoffWins: posSum(playerPositionStats.faceoffWins, 'sk_fow'),
    faceoffLosses: posSum(playerPositionStats.faceoffLosses, 'sk_fol'),
    blockedShots: posSum(playerPositionStats.blockedShots, 'sk_bs'),
    interceptions: posSum(playerPositionStats.interceptions, 'sk_int'),
    penaltiesDrawn: posSum(playerPositionStats.penaltiesDrawn, 'sk_pd'),
    possessionSeconds: posSum(playerPositionStats.possessionSeconds, 'sk_poss'),
    deflections: posSum(playerPositionStats.deflections, 'sk_defl'),
    saucerPasses: posSum(playerPositionStats.saucerPasses, 'sk_sauce'),
  })
  .from(playerPositionStats)
  .where(isNull(playerPositionStats.gameMode))
  .groupBy(playerPositionStats.playerId, playerPositionStats.gameTitleId)
  .as('as_skater')

const pg = playerGameTitleStats
/** The AI goalies' EA rows are already built from our games (ai-goalie-sync), so they stay. */
const isClub = sql`(${gameTitles.releaseOrder} >= ${sql.raw(String(FIRST_CLUB_ONLY_RELEASE_ORDER))} and ${players.aiGoalieSide} is null)`

type Src = PgColumn | SQL | SQL.Aliased
/** A count: the club's number (0 when the member has no club game), else EA's. */
const count = (own: Src, col: PgColumn) =>
  sql<number>`case when ${isClub} then coalesce(${own}, 0) else ${col} end`.as(`ms_${col.name}`)
/** A value that may be missing. */
const maybe = <T>(own: Src, col: PgColumn) =>
  sql<T | null>`case when ${isClub} then ${own} else ${col} end`.as(`ms_${col.name}`)
/**
 * A stat the game files do not have, so a club-only title still shows EA's own count, drop-ins
 * included (operator, 2026-12-27: until our own count from `ea_member_total_readings` replaces it).
 * Label it, and divide it by `eaGames`, never by the club games.
 */
const eaCounted = <T>(col: PgColumn) => sql<T | null>`${col}`.as(`ms_${col.name}`)
/** An EA-only value a club-only title does not show. */
const eaOnly = <T>(col: PgColumn) =>
  sql<T | null>`case when ${isClub} then null else ${col} end`.as(`ms_${col.name}`)
/** `num / den`, two decimals, null without a denominator. */
const ratio = (num: Src, den: Src, factor = 1) =>
  sql`round(${num} * ${sql.raw(factor.toFixed(1))} / nullif(${den}, 0), 2)`

const goalieOnly = (own: Src) => sql`case when ${pg.goalieGp} > 0 then coalesce(${own}, 0) end`
const skaterOnly = (all: PgColumn, goal: Src) => sql`(${all} - coalesce(${goal}, 0))`
const sWins = skaterOnly(pg.wins, inGoal.wins)
const sLosses = skaterOnly(pg.losses, inGoal.losses)
const sOtl = skaterOnly(pg.otl, inGoal.otl)

/**
 * One row per member and title, with the column names of `ea_member_season_stats`: EA's totals for
 * the older titles, club games only from `FIRST_CLUB_ONLY_RELEASE_ORDER` on. Read season totals
 * from here, not from the EA table. The row set (who is a member), favourite position and platform
 * always come from EA. `clubOnly` says which kind of row it is.
 */
export const memberSeasonStats = db
  .select({
    playerId: sql<number>`${ea.playerId}`.as('ms_player_id'),
    gameTitleId: sql<number>`${ea.gameTitleId}`.as('ms_game_title_id'),
    clubOnly: sql<boolean>`${isClub}`.as('ms_club_only'),
    favoritePosition: sql<string | null>`${ea.favoritePosition}`.as('ms_favorite_position'),
    clientPlatform: sql<string | null>`${ea.clientPlatform}`.as('ms_client_platform'),
    lastFetchedAt: sql<Date>`${ea.lastFetchedAt}`
      .mapWith(eaMemberSeasonStats.lastFetchedAt)
      .as('ms_last_fetched_at'),

    gamesPlayed: count(pg.gamesPlayed, ea.gamesPlayed),
    gamesCompleted: eaOnly<number>(ea.gamesCompleted),
    gamesCompletedFc: eaOnly<number>(ea.gamesCompletedFc),
    playerQuitDisc: eaOnly<number>(ea.playerQuitDisc),

    skaterGp: count(pg.skaterGp, ea.skaterGp),
    /** EA's skater games behind the `eaCounted` stats; null when the whole row is EA's. */
    eaGames: sql<number | null>`case when ${isClub} then ${ea.skaterGp} end`.as('ms_ea_games'),
    lwGp: count(asSkater.lwGp, ea.lwGp),
    rwGp: count(asSkater.rwGp, ea.rwGp),
    cGp: count(asSkater.cGp, ea.cGp),
    dGp: count(asSkater.dGp, ea.dGp),

    skaterWins: count(sWins, ea.skaterWins),
    skaterLosses: count(sLosses, ea.skaterLosses),
    skaterOtl: count(sOtl, ea.skaterOtl),
    skaterWinnerByDnf: eaOnly<number>(ea.skaterWinnerByDnf),
    skaterWinPct:
      sql<number>`(case when ${isClub} then coalesce(${ratio(sWins, sql`(${sWins} + ${sLosses} + ${sOtl})`, 100)}, 0) else ${ea.skaterWinPct} end)::float8`.as(
        'ms_skater_win_pct',
      ),
    skaterDnf: count(sql`(${pg.skaterGp} - ${sWins} - ${sLosses} - ${sOtl})`, ea.skaterDnf),

    goals: count(pg.goals, ea.goals),
    assists: count(pg.assists, ea.assists),
    points: count(pg.points, ea.points),
    pointsPerGame: maybe<string>(ratio(pg.points, pg.skaterGp), ea.pointsPerGame),
    powerPlayGoals: count(asSkater.ppGoals, ea.powerPlayGoals),
    shortHandedGoals: count(asSkater.shGoals, ea.shortHandedGoals),
    gameWinningGoals: count(inSkates.gameWinningGoals, ea.gameWinningGoals),
    hatTricks: count(asSkater.hatTricks, ea.hatTricks),
    plusMinus: count(pg.plusMinus, ea.plusMinus),
    pim: count(pg.pim, ea.pim),
    prevGoals: eaOnly<number>(ea.prevGoals),
    prevAssists: eaOnly<number>(ea.prevAssists),

    shots: count(pg.shots, ea.shots),
    shotPct: maybe<string>(ratio(pg.goals, pg.shots, 100), ea.shotPct),
    shotsPerGame: maybe<string>(ratio(pg.shots, pg.skaterGp), ea.shotsPerGame),
    shotAttempts: count(pg.shotAttempts, ea.shotAttempts),
    shotOnNetPct: maybe<string>(ratio(pg.shots, pg.shotAttempts, 100), ea.shotOnNetPct),
    breakaways: eaCounted<number>(ea.breakaways),
    breakawayGoals: eaCounted<number>(ea.breakawayGoals),
    breakawayPct: eaCounted<string>(ea.breakawayPct),

    passes: count(asSkater.passCompletions, ea.passes),
    passAttempts: count(asSkater.passAttempts, ea.passAttempts),
    passPct: maybe<string>(pg.passPct, ea.passPct),
    interceptions: count(asSkater.interceptions, ea.interceptions),
    dekes: eaCounted<number>(ea.dekes),
    dekesMade: eaCounted<number>(ea.dekesMade),
    deflections: count(asSkater.deflections, ea.deflections),
    saucerPasses: count(asSkater.saucerPasses, ea.saucerPasses),
    screenChances: eaCounted<number>(ea.screenChances),
    screenGoals: eaCounted<number>(ea.screenGoals),
    possessionSeconds: count(asSkater.possessionSeconds, ea.possessionSeconds),
    xfactorZoneUsed: eaOnly<number>(ea.xfactorZoneUsed),

    hits: count(pg.hits, ea.hits),
    hitsPerGame: maybe<string>(ratio(pg.hits, pg.skaterGp), ea.hitsPerGame),
    fights: eaCounted<number>(ea.fights),
    fightsWon: eaCounted<number>(ea.fightsWon),
    blockedShots: count(asSkater.blockedShots, ea.blockedShots),
    pkClearZone: count(inSkates.pkClearZone, ea.pkClearZone),
    offsides: eaCounted<number>(ea.offsides),
    offsidesPerGame: eaCounted<string>(ea.offsidesPerGame),
    penaltiesDrawn: count(asSkater.penaltiesDrawn, ea.penaltiesDrawn),
    takeaways: count(pg.takeaways, ea.takeaways),
    giveaways: count(pg.giveaways, ea.giveaways),

    faceoffTotal: count(
      sql`(${asSkater.faceoffWins} + ${asSkater.faceoffLosses})`,
      ea.faceoffTotal,
    ),
    faceoffWins: count(asSkater.faceoffWins, ea.faceoffWins),
    faceoffLosses: count(asSkater.faceoffLosses, ea.faceoffLosses),
    faceoffPct: maybe<string>(pg.faceoffPct, ea.faceoffPct),
    penaltyShotAttempts: eaCounted<number>(ea.penaltyShotAttempts),
    penaltyShotGoals: eaCounted<number>(ea.penaltyShotGoals),
    penaltyShotPct: eaCounted<string>(ea.penaltyShotPct),
    toiSeconds: maybe<number>(pg.skaterToiSeconds, ea.toiSeconds),

    goalieGp: count(pg.goalieGp, ea.goalieGp),
    goalieWins: maybe<number>(goalieOnly(inGoal.wins), ea.goalieWins),
    goalieLosses: maybe<number>(goalieOnly(inGoal.losses), ea.goalieLosses),
    goalieOtl: maybe<number>(goalieOnly(inGoal.otl), ea.goalieOtl),
    goalieSavePct: maybe<string>(pg.savePct, ea.goalieSavePct),
    goalieGaa: maybe<string>(pg.gaa, ea.goalieGaa),
    goalieShutouts: maybe<number>(pg.shutouts, ea.goalieShutouts),
    goalieSaves: maybe<number>(pg.totalSaves, ea.goalieSaves),
    goalieShots: maybe<number>(pg.totalShotsAgainst, ea.goalieShots),
    goalieGoalsAgainst: maybe<number>(pg.totalGoalsAgainst, ea.goalieGoalsAgainst),
    goalieToiSeconds: maybe<number>(pg.goalieToiSeconds, ea.goalieToiSeconds),

    goalieGamesCompleted: eaOnly<number>(ea.goalieGamesCompleted),
    goalieGamesCompletedFc: eaOnly<number>(ea.goalieGamesCompletedFc),
    goalieDnf: maybe<number>(
      goalieOnly(sql`(${pg.goalieGp} - ${inGoal.wins} - ${inGoal.losses} - ${inGoal.otl})`),
      ea.goalieDnf,
    ),
    goalieDnfMm: eaOnly<number>(ea.goalieDnfMm),
    goalieWinnerByDnf: eaOnly<number>(ea.goalieWinnerByDnf),
    goalieQuitDisc: eaOnly<number>(ea.goalieQuitDisc),
    goalieWinPct: maybe<string>(
      ratio(inGoal.wins, sql`(${inGoal.wins} + ${inGoal.losses} + ${inGoal.otl})`, 100),
      ea.goalieWinPct,
    ),

    goalieDesperationSaves: maybe<number>(goalieOnly(inGoal.despSaves), ea.goalieDesperationSaves),
    goaliePokeChecks: maybe<number>(goalieOnly(inGoal.pokechecks), ea.goaliePokeChecks),
    goaliePkClearZone: maybe<number>(goalieOnly(inGoal.pkClearZone), ea.goaliePkClearZone),
    goalieShutoutPeriods: maybe<number>(goalieOnly(inGoal.shutoutPeriods), ea.goalieShutoutPeriods),

    goaliePenShots: maybe<number>(goalieOnly(inGoal.penShots), ea.goaliePenShots),
    goaliePenSaves: maybe<number>(goalieOnly(inGoal.penSaves), ea.goaliePenSaves),
    goaliePenSavePct: maybe<string>(
      ratio(inGoal.penSaves, inGoal.penShots, 100),
      ea.goaliePenSavePct,
    ),

    goalieBrkShots: maybe<number>(goalieOnly(inGoal.brkShots), ea.goalieBrkShots),
    goalieBrkSaves: maybe<number>(goalieOnly(inGoal.brkSaves), ea.goalieBrkSaves),
    goalieBrkSavePct: maybe<string>(
      ratio(inGoal.brkSaves, inGoal.brkShots, 100),
      ea.goalieBrkSavePct,
    ),

    goalieSoShots: eaOnly<number>(ea.goalieSoShots),
    goalieSoSaves: eaOnly<number>(ea.goalieSoSaves),
    goalieSoSavePct: eaOnly<string>(ea.goalieSoSavePct),

    goaliePrevWins: eaOnly<number>(ea.goaliePrevWins),
    goaliePrevShutouts: eaOnly<number>(ea.goaliePrevShutouts),
  })
  .from(eaMemberSeasonStats)
  .innerJoin(players, eq(players.id, eaMemberSeasonStats.playerId))
  .innerJoin(gameTitles, eq(gameTitles.id, eaMemberSeasonStats.gameTitleId))
  .leftJoin(
    playerGameTitleStats,
    and(
      eq(playerGameTitleStats.playerId, eaMemberSeasonStats.playerId),
      eq(playerGameTitleStats.gameTitleId, eaMemberSeasonStats.gameTitleId),
      isNull(playerGameTitleStats.gameMode),
    ),
  )
  .leftJoin(
    inGoal,
    and(
      eq(inGoal.playerId, eaMemberSeasonStats.playerId),
      eq(inGoal.gameTitleId, eaMemberSeasonStats.gameTitleId),
    ),
  )
  .leftJoin(
    inSkates,
    and(
      eq(inSkates.playerId, eaMemberSeasonStats.playerId),
      eq(inSkates.gameTitleId, eaMemberSeasonStats.gameTitleId),
    ),
  )
  .leftJoin(
    asSkater,
    and(
      eq(asSkater.playerId, eaMemberSeasonStats.playerId),
      eq(asSkater.gameTitleId, eaMemberSeasonStats.gameTitleId),
    ),
  )
  .as('member_season')
