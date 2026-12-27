import test from 'node:test'
import assert from 'node:assert/strict'
import { changedMembers, memberHash } from './member-readings.js'

void test('a member is saved only when the totals changed', () => {
  const a = { name: 'A', skfights: '1', skgp: '10' }
  const last = new Map([['A', memberHash(a)]])
  assert.deepEqual(changedMembers([a], last), [])
  assert.deepEqual(changedMembers([{ skgp: '10', skfights: '1', name: 'A' }], last), [])
  const next = { ...a, skfights: '2' }
  assert.deepEqual(changedMembers([next, { skgp: '1' }], last), [
    { gamertag: 'A', payloadHash: memberHash(next), payload: next },
  ])
  assert.equal(changedMembers([{ name: 'B' }], last).length, 1)
})
