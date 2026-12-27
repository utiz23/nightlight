/**
 * The club-games-only season source (member-season.ts): the SQL it builds. DB-free; the
 * closed-port URL is never dialled.
 */
import test from 'node:test'
import assert from 'node:assert/strict'

process.env.DATABASE_URL = 'postgresql://member-season-test:unused@127.0.0.1:1/unused'

const { db } = await import('../../client.js')
const { FIRST_CLUB_ONLY_RELEASE_ORDER, memberSeasonStats } = await import('../member-season.js')

const text = db.select().from(memberSeasonStats).toSQL().sql
/** The `case` of one output column. */
const caseOf = (column: string): string => {
  const end = text.indexOf(` as "ms_${column}"`)
  assert.ok(end > 0, `no column ${column}`)
  return text.slice(text.lastIndexOf('case when ("game_titles"', end), end)
}

void test('club games only starts at NHL 27 and never touches the AI goalies', () => {
  assert.equal(FIRST_CLUB_ONLY_RELEASE_ORDER, 27)
  assert.match(
    caseOf('points'),
    /"game_titles"\."release_order" >= 27 and "players"\."ai_goalie_side" is null/,
  )
})

void test('totals come from the saved games, else from EA', () => {
  assert.match(
    caseOf('points'),
    /then coalesce\("player_game_title_stats"\."points", 0\) else "ea_member_season_stats"\."points" end/,
  )
})

void test('a stat the game files lack is EA’s own count, with EA’s games next to it', () => {
  for (const c of ['dekes', 'fights_won', 'breakaways', 'offsides', 'penalty_shot_goals']) {
    assert.ok(text.includes(`"ea_member_season_stats"."${c}" as "ms_${c}"`), c)
  }
  assert.match(caseOf('ea_games'), /then "ea_member_season_stats"\."skater_gp" end/)
  assert.match(caseOf('prev_goals'), /then null else "ea_member_season_stats"/)
})

void test('game winners, clears and shutout periods come from the saved games', () => {
  assert.match(caseOf('game_winning_goals'), /then coalesce\("is_gwg", 0\) else/)
  assert.match(caseOf('pk_clear_zone'), /then coalesce\("is_pkc", 0\) else/)
  assert.match(caseOf('goalie_shutout_periods'), /"ig_so_periods"/)
  assert.match(caseOf('goalie_pk_clear_zone'), /"ig_pkc"/)
})

void test('the wing total is not added to left wing and right wing', () => {
  assert.match(text, /"position" <> 'wing'/)
})
