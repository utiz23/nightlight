import assert from 'node:assert/strict'
import test from 'node:test'
import type { NewsFacts } from './contract.js'
import { goalieOfNight, goalieParagraph, goalieQuoteOf } from './goalie-line.js'

const game = (name: string | null, saves: number, shotsAgainst: number, inNet = name !== null) => ({
  opponentName: 'X',
  result: 'WIN',
  scoreFor: 3,
  scoreAgainst: shotsAgainst - saves,
  gameMode: '6s',
  aiGoalieInNet: inNet,
  aiGoalie:
    name === null ? null : { name, saves, shotsAgainst, goalsAgainst: shotsAgainst - saves },
})
const facts = (...games: ReturnType<typeof game>[]) => ({ games }) as unknown as NewsFacts

void test('goalieOfNight: nobody when a human played every game', () => {
  assert.equal(goalieOfNight(facts(game(null, 0, 0), game(null, 0, 0))), null)
})

void test('goalieOfNight: most games wins, a tie goes to the one who played last; early ends do not count as human games', () => {
  const most = goalieOfNight(
    facts(
      game('A', 9, 10),
      game('A', 5, 6),
      game('B', 1, 1),
      game(null, 0, 0),
      game(null, 0, 0, true),
    ),
  )!
  assert.deepEqual(
    [most.name, most.saves, most.shotsAgainst, most.goalsAgainst, most.otherGames],
    ['A', 14, 16, 2, 1],
  )
  assert.equal(goalieOfNight(facts(game('B', 1, 1), game('A', 1, 1)))!.name, 'A')
  assert.equal(goalieOfNight(facts(game('A', 1, 1), game('B', 1, 1)))!.name, 'B')
})

void test('goalieParagraph: his numbers, and the quote reads back for the same goalie only', () => {
  const n = goalieOfNight(facts(game('Jonas Wagner', 9, 10), game('Jonas Wagner', 5, 6)))!
  const p = goalieParagraph(n, 'It went well.')
  assert.equal(
    p,
    'From the crease: AI goalie Jonas Wagner made 14 saves on 16 shots over 2 games. "It went well."',
  )
  assert.equal(goalieQuoteOf(`One.\n\n${p}`, 'Jonas Wagner'), 'It went well.')
  assert.equal(goalieQuoteOf(`One.\n\n${p}`, 'Matteo Lehmann'), null)
  const one = goalieOfNight(facts(game('Jonas Wagner', 1, 1)))!
  assert.match(goalieParagraph(one, 'x'), /made 1 save on 1 shot\. "x"$/)
})
