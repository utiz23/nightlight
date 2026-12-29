import assert from 'node:assert/strict'
import test from 'node:test'
import type { NewsFacts } from '@eanhl/db/news'
import {
  GOALIE_PICK_SCHEMA,
  GOALIE_QUOTES_SCHEMA,
  goalieLineProblem,
  writeGoalieQuote,
} from './goalie-quote.ts'
import { oct12Response } from './test-fixtures.ts'
import type { ModelCall } from './writer.ts'

const people = { people: [{ playerId: 1, name: 'Silky', pressLevel: 'full' as const }] }
const problem = (line: string, recent: string[] = []) =>
  goalieLineProblem(line, people, ['Hidden Guy'], recent)

void test('goalieLineProblem: clean lines pass; numbers, names, quotes and repeats do not', () => {
  assert.equal(problem('It went well. Please do not make a thing of it.'), null)
  assert.equal(problem('I stopped 12 of them.'), 'numbers')
  assert.equal(problem('Silky owes me a coffee.'), 'names a player')
  assert.equal(problem('Ask hidden guy.'), 'names a player')
  assert.equal(problem('He said "no".'), 'format')
  assert.equal(problem('x'.repeat(161)), 'too long')
  assert.equal(
    problem('Somebody clapped again. I asked them to stop.', [
      'Somebody clapped. I asked them to stop.',
    ]),
    'repeats a recent line',
  )
})

void test('goalieLineProblem: a pet subject is fine once, then it rests for four quotes', () => {
  assert.equal(problem('The hotel had good coffee.'), null)
  assert.equal(problem('The hotel was quiet.', ['I missed the bus.']), 'travel again')
  assert.equal(problem('I went to bed.', ['Noted.', 'I slept well.']), 'bed again')
  assert.equal(problem('I went to bed.', ['A', 'B', 'C', 'D', 'I slept well.']), null)
})

function nightFacts(name: string | null): NewsFacts {
  const f = oct12Response('night').facts
  return {
    ...f,
    games: f.games.map((g) => ({
      ...g,
      aiGoalieInNet: name !== null,
      aiGoalie:
        name === null
          ? null
          : { name, saves: 9, shotsAgainst: 10, goalsAgainst: 1, savePct: 90, label: null },
    })),
  }
}

function run(name: string | null, lines: unknown, pick: unknown) {
  const calls: string[] = []
  const call: ModelCall = (req) => {
    calls.push(req.purpose)
    const json = req.schema === GOALIE_QUOTES_SCHEMA ? { lines } : { pick }
    assert.ok(req.schema === GOALIE_QUOTES_SCHEMA || req.schema === GOALIE_PICK_SCHEMA)
    return Promise.resolve({
      json,
      refused: false,
      model: 'claude-opus-5-5',
      usage: { input_tokens: 1, output_tokens: 1 },
    })
  }
  return writeGoalieQuote({
    call,
    facts: nightFacts(name),
    forbiddenNames: [],
    recent: () => Promise.resolve([]),
    record: () => Promise.resolve(),
  }).then((r) => ({ ...r, calls }))
}

void test('writeGoalieQuote: the pick counts only the lines that passed', async () => {
  const r = await run('Jonas Wagner', ['Three goals.', 'It went well.', 'Noted.'], 2)
  assert.match(r.paragraph!, /^From the crease: AI goalie Jonas Wagner made .* "Noted\."$/)
  assert.deepEqual(r.calls, ['write', 'review'])
})

void test('writeGoalieQuote: no goalie, no usable line or no pick = no quote', async () => {
  assert.deepEqual((await run(null, [], 1)).calls, [])
  assert.equal((await run('Jonas Wagner', ['Three goals.'], 1)).paragraph, null)
  assert.equal((await run('Jonas Wagner', ['Noted.'], 0)).paragraph, null)
  assert.equal((await run('Jonas Wagner', 'nope', 1)).paragraph, null)
  assert.equal((await run('Some Body', ['Noted.'], 1)).paragraph, null)
})
