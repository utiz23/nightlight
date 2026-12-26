import test from 'node:test'
import assert from 'node:assert/strict'
import { RECIPE_V1, type PositionGroup } from './recipe.js'
import { computeOveralls, startOverall, type CountedGame } from './overall.js'

/** Version 1 has no recency weight; the rule itself stays available. */
const HALF_60 = { ...RECIPE_V1, halfWeightGames: 60 }

/** One game where all three parts are `x`, so the mixed value is `x` too. */
function game(playerId: number, matchId: number, position: PositionGroup, x: number): CountedGame {
  return { playerId, matchId, position, offence: x, defence: x, possession: x }
}

function run(xs: number[], position: PositionGroup = 'W', playerId = 1): CountedGame[] {
  return xs.map((x, i) => game(playerId, i + 1, position, x))
}

const repeat = (x: number, n: number): number[] => Array.from({ length: n }, () => x)

void test('an average player is 70', () => {
  const [p] = computeOveralls(run(repeat(0, 30)), RECIPE_V1)
  assert.equal(p?.main?.overall, 70)
  assert.equal(p?.main?.offence, 70)
})

void test('one great night barely moves it', () => {
  const before = computeOveralls(run(repeat(0.5, 60)), RECIPE_V1)[0]?.main
  const after = computeOveralls(run([...repeat(0.5, 60), 3.0]), RECIPE_V1)[0]?.main
  assert.ok(before && after)
  assert.ok(after.overall - before.overall < 1.5, `${String(after.overall - before.overall)}`)
})

void test('15 pretend games', () => {
  const [p] = computeOveralls(run(repeat(1, 20), 'C'), RECIPE_V1)
  assert.equal(p?.main?.overall, 84.29)
})

void test('recent games count more with a half-weight; in version 1 all games count the same', () => {
  const rising = run([...repeat(0, 60), ...repeat(1, 60)])
  const falling = run([...repeat(1, 60), ...repeat(0, 60)])
  const a = computeOveralls(rising, HALF_60)[0]?.main?.overall
  const b = computeOveralls(falling, HALF_60)[0]?.main?.overall
  assert.ok(a !== undefined && b !== undefined && a > b)
  assert.equal(
    computeOveralls(rising, RECIPE_V1)[0]?.main?.overall,
    computeOveralls(falling, RECIPE_V1)[0]?.main?.overall,
  )
})

void test('minimums', () => {
  const few = computeOveralls(run(repeat(1, 19)), RECIPE_V1)[0]
  assert.equal(few?.games, 19)
  assert.equal(few?.main, null)
  assert.equal(few?.rank, null)

  const mixed = computeOveralls(
    [
      ...run(repeat(1, 12), 'C'),
      ...run(repeat(1, 8), 'W').map((g) => ({ ...g, matchId: g.matchId + 100 })),
    ],
    RECIPE_V1,
  )[0]
  assert.ok(mixed?.main)
  const byPosition = Object.fromEntries((mixed?.positions ?? []).map((p) => [p.position, p]))
  assert.ok(byPosition.C?.numbers)
  assert.equal(byPosition.C?.games, 12)
  assert.equal(byPosition.W?.numbers, null)
  assert.equal(byPosition.W?.games, 8)
})

void test('the starting Overall: 70 or the last Overall, moved by the games so far', () => {
  const past = { overall: 85, offence: 90, defence: 75, possession: 80 }
  assert.equal(startOverall([], null, RECIPE_V1).overall, 70)
  assert.deepEqual(startOverall([], past, RECIPE_V1), past)
  // 5 games of 1.0 (a steady 95) with 15 pretend games: (5 x 95 + 15 x 70) / 20 and the same from 85.
  const five = run(repeat(1, 5))
  assert.equal(startOverall(five, null, RECIPE_V1).overall, 76.25)
  assert.equal(startOverall(five, past, RECIPE_V1).overall, 87.5)
  // Two positions, weighted by games: 5 at C give 87.5, 15 at W give 90.
  const two = [...run(repeat(1, 5), 'C'), ...run(repeat(1, 15), 'W')]
  assert.equal(startOverall(two, past, RECIPE_V1).overall, 89.38)
})

void test('with no past, the start is what the normal Overall gives without the minimum: no jump at 20', () => {
  const games = run([0.4, -0.2, 1.3, 0.8, 0.1, -0.6], 'D')
  const noMinimum = { ...RECIPE_V1, minGames: { ...RECIPE_V1.minGames, main: 1 } }
  assert.deepEqual(startOverall(games, null, RECIPE_V1), computeOveralls(games, noMinimum)[0]?.main)
})

void test('limits', () => {
  assert.ok((computeOveralls(run(repeat(3, 400)), RECIPE_V1)[0]?.main?.overall ?? 100) <= 99)
  assert.ok((computeOveralls(run(repeat(-3, 400)), RECIPE_V1)[0]?.main?.overall ?? 0) >= 40)
})

/** 40 games that swing between `x - 0.5` and `x + 0.5`. */
const swing = (playerId: number, x: number): CountedGame[] =>
  Array.from({ length: 40 }, (_, i) => game(playerId, i + 1, 'W', x + (i % 2 === 0 ? 0.5 : -0.5)))

void test('two equal players share a rank, the third gets 3', () => {
  const out = computeOveralls([...swing(1, 0.5), ...swing(2, 0.5), ...swing(3, -1.0)], RECIPE_V1)
  assert.deepEqual(
    out.map((p) => [p.playerId, p.rank]),
    [
      [1, 1],
      [2, 1],
      [3, 3],
    ],
  )
})

void test('same input, same ranks; a new player with 5 games changes no other rank', () => {
  const base = [...swing(1, 0.5), ...swing(2, 0.5), ...swing(3, -1.0)]
  const a = computeOveralls(base, RECIPE_V1)
  const b = computeOveralls(base, RECIPE_V1)
  assert.deepEqual(a, b)
  const c = computeOveralls([...base, ...run(repeat(2, 5), 'C', 4)], RECIPE_V1)
  const ranks = (xs: typeof a) =>
    xs.filter((p) => p.playerId !== 4).map((p) => [p.playerId, p.rank])
  assert.deepEqual(ranks(c), ranks(a))
  assert.equal(c.at(-1)?.playerId, 4)
  assert.equal(c.at(-1)?.main, null)
})

void test('a game with a part that is not a number is left out', () => {
  const games = [...run(repeat(0, 25)), { ...game(1, 99, 'W', 0), offence: Number.NaN }]
  const [p] = computeOveralls(games, RECIPE_V1)
  assert.equal(p?.games, 25)
  assert.equal(p?.main?.overall, 70)
})
