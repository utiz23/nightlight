/**
 * Task contracts-a: the card's contract fields (cap hit on the front, panel on the second back).
 * Run (after `pnpm --filter @eanhl/db build`):
 *   node --test apps/web/src/components/cards/card-contract.test.ts
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { cardFromProfile, type CardProfileInput } from './card-adapters.ts'
import { cardContract } from './card-model.ts'

const deal = {
  state: 'contract-year' as const,
  capText: '$850K',
  typeText: '2-way deal',
  termText: '1 season',
  termCompact: '1 szn',
  yearsLeft: 1,
  signedShort: 'S2 NHL 27',
}

void test('front text: the plain cap hit, also in a contract year; FA for a free agent', () => {
  assert.equal(cardContract(deal).tagText, '$850K')
  assert.equal(cardContract({ ...deal, state: 'active', yearsLeft: 3 }).tagText, '$850K')
  assert.equal(
    cardContract({ ...deal, state: 'free-agent', yearsLeft: 0, capText: '$1.2M' }).tagText,
    'FA',
  )
})

void test('back panel facts: cap hit, type, term and where the deal stands', () => {
  const c = cardContract(deal)
  assert.deepEqual(
    { cap: c.capText, type: c.typeText, term: c.termText, note: c.stateText, signed: c.signedText },
    {
      cap: '$850K',
      type: '2-way',
      term: '1 szn',
      note: 'Contract year',
      signed: 'Signed S2 NHL 27',
    },
  )
  assert.equal(cardContract({ ...deal, state: 'active', yearsLeft: 3 }).stateText, '3 seasons left')
  assert.equal(cardContract({ ...deal, state: 'free-agent', yearsLeft: 0 }).stateText, 'Free agent')
})

const base: CardProfileInput = {
  player: {
    id: 8,
    gamertag: 'Ordinary_Samich',
    playerName: 'Beev',
    jerseyNumber: 14,
    nationality: 'US',
    position: 'leftWing',
    preferredPosition: null,
  },
  season: null,
  trendGames: [],
  career: [],
  role: 'skater',
  progress: null,
}

void test('profile card: contract fields only when an approved deal is given', () => {
  assert.equal(cardFromProfile(base).front.contract, undefined)
  assert.equal(cardFromProfile({ ...base, contract: null }).front.contract, undefined)
  const withDeal = cardFromProfile({ ...base, contract: deal })
  assert.equal(withDeal.front.contract?.tagText, '$850K')
  // The back reads the same fields from the front model; nothing else on the card changes.
  assert.deepEqual(
    { ...withDeal.front, contract: undefined },
    { ...cardFromProfile(base).front, contract: undefined },
  )
})
