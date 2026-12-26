/**
 * The Overall on the player card: what the stored profile becomes, and which cards carry it.
 * Run (after `pnpm --filter @eanhl/db build`):
 *   node --test apps/web/src/components/cards/card-overall.test.ts
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import type { TitleProfile } from '@eanhl/db/queries'
import { cardFromRosterRow, type CardRosterRow } from './card-adapters.ts'
import { cardOveralls } from './card-overall.ts'
import { EDGE_ON_MS, faceTurn, TURN_EASE, TURN_MS } from './card-turn.ts'

function profile(playerId: number, overall: number | null, rank: number | null, games = 100) {
  return {
    playerId,
    gamertag: `p${String(playerId)}`,
    games,
    detail: {
      overall: overall === null ? null : { overall, offence: 88.4, defence: 75.5, possession: 95 },
      rank,
      positions: [
        { position: 'C', games: 30, overall: 81.6 },
        { position: 'W', games: 70, overall: 88.9 },
        { position: 'D', games: 2, overall: null },
      ],
    },
  } as unknown as TitleProfile
}

void test('whole numbers, the shared rank and the positions come from the stored profile', () => {
  const m = cardOveralls([profile(1, 86.9, 1), profile(2, 86.8, 1), profile(3, 83, 3)])
  assert.deepEqual(m.get(1), {
    games: 100,
    minGames: 20,
    numbers: { overall: 87, offence: 88, defence: 76, possession: 95 },
    start: false,
    rankText: '1ST, SHARED',
    positions: [
      { position: 'C', overall: 82 },
      { position: 'W', overall: 89 },
      { position: 'D', overall: null },
    ],
  })
  assert.equal(m.get(3)?.rankText, '3RD')
})

void test('under the minimum: games so far, no numbers; no profile: no entry', () => {
  const m = cardOveralls([profile(1, null, null, 8)])
  assert.deepEqual([m.get(1)?.numbers, m.get(1)?.games, m.get(1)?.rankText], [null, 8, null])
  assert.equal(m.get(2), undefined)
})

void test('a stored start is shown as a start; a newcomer starts at his past Overall or 70', () => {
  const p = profile(1, null, null, 8)
  p.detail.start = { overall: 74.6, offence: 76, defence: 70.4, possession: 80 }
  const past = new Map([[3, { overall: 84.4, offence: 90, defence: 75, possession: 80 }]])
  const m = cardOveralls([p, profile(4, 90, 1)], { playerIds: [1, 2, 3, 4], past })
  const show = (id: number) => [m.get(id)?.numbers?.overall, m.get(id)?.start, m.get(id)?.games]
  assert.deepEqual(show(1), [75, true, 8])
  assert.deepEqual(show(2), [70, true, 0])
  assert.deepEqual(show(3), [84, true, 0])
  assert.deepEqual(show(4), [90, false, 100])
  assert.equal(m.get(1)?.rankText, null)
})

const row: CardRosterRow = {
  playerId: 1,
  gamertag: 'g',
  playerName: null,
  jerseyNumber: 96,
  position: 'leftWing',
  favoritePosition: null,
  preferredPosition: null,
  skaterWins: 1,
  skaterLosses: 1,
  skaterOtl: 0,
  goalieWins: null,
  goalieLosses: null,
  goalieOtl: null,
  skaterGp: 2,
  goalieGp: 0,
  goals: 1,
  assists: 1,
  points: 2,
  savePct: null,
  gaa: null,
  nationality: null,
  clientPlatform: null,
}

void test('a skater card carries the Overall; a goalie slot and a Discord card (no extras) do not', () => {
  const overall = cardOveralls([profile(1, 86.9, 1)]).get(1)
  assert.equal(cardFromRosterRow(row, undefined, 'LW', { overall }).front.overall, overall)
  assert.equal('overall' in cardFromRosterRow(row, undefined, 'G', { overall }).front, false)
  const plain = cardFromRosterRow(row).front
  assert.equal('overall' in plain || 'contract' in plain, false)
})

void test('three faces on a two-sided flip: the shown face and the next one are always on opposite sides', () => {
  for (let turn = 0; turn < 12; turn++) {
    const shown = faceTurn(turn % 3, turn)
    assert.equal(shown.shown, true)
    // The face just left stays on the side it was on, so it turns away in view.
    if (turn > 0) {
      const left = faceTurn((turn - 1) % 3, turn)
      assert.equal(left.shown, false)
      assert.notEqual(left.turned, shown.turned)
    }
    assert.equal(shown.turned, turn % 2 === 1)
  }
})

void test('the faces swap when the card is edge-on (90°), so none is ever seen from behind', () => {
  const [x1, y1, x2, y2] = TURN_EASE
  const at = (t: number, a: number, b: number) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3
  let t = 0
  while (at(t, y1, y2) < 0.5) t += 0.0001
  assert.ok(Math.abs(at(t, x1, x2) * TURN_MS - EDGE_ON_MS) < 2)
})
