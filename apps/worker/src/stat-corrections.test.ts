import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withCorrections } from './stat-corrections.js'

const c = (playerId: number, delta: number) => ({ playerId, stat: 'assists' as const, delta })

void test('adds the correction to EA’s assists and leaves the rest alone', () => {
  const ea = { goals: 0, assists: 2, shots: 3 }
  assert.deepEqual(withCorrections(ea, 2, [c(2, 1), c(1, 1)]), { goals: 0, assists: 3, shots: 3 })
  assert.equal(ea.assists, 2, 'EA’s line is not changed, so a second run gives the same number')
})

void test('a player without a correction keeps the same line', () => {
  const ea = { assists: 1 }
  assert.equal(withCorrections(ea, 300, [c(2, 1)]), ea)
  assert.equal(withCorrections(ea, 300, []), ea)
})

void test('never goes below zero', () => {
  assert.equal(withCorrections({ assists: 0 }, 2, [c(2, -1)]).assists, 0)
})
