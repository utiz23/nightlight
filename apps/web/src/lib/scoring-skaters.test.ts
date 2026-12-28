import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { scoringSkaters } from './scoring-skaters.ts'

void test('a top scorer whose latest game was in goal stays; a pure goalie does not', () => {
  const roster = [
    { id: 1, position: 'goalie', skaterGp: 242 },
    { id: 2, position: 'center', skaterGp: 230 },
    { id: 3, position: 'goalie', skaterGp: 0 },
  ]
  assert.deepEqual(
    scoringSkaters(roster).map((r) => r.id),
    [1, 2],
  )
})
