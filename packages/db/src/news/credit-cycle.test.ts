import assert from 'node:assert/strict'
import { test } from 'node:test'
import { creditCycle, extrasStopUsd } from './credit-cycle.js'

void test('the credit month runs from the 16th to the 16th, also over New Year', () => {
  const c = creditCycle(new Date('2027-01-01T03:00:00Z'))
  assert.equal(c.start.toISOString(), '2026-12-16T00:00:00.000Z')
  assert.equal(c.end.toISOString(), '2027-01-16T00:00:00.000Z')
  assert.equal(c.daysLeft, 15)
  assert.equal(
    creditCycle(new Date('2027-01-16T00:00:00Z')).start.toISOString(),
    '2027-01-16T00:00:00.000Z',
  )
  assert.equal(creditCycle(new Date('2027-01-15T23:59:59Z')).daysLeft, 1)
})

void test('the extras stop rises every day and never goes below 0', () => {
  assert.equal(extrasStopUsd(100, new Date('2026-12-16T00:00:00Z')), 38)
  assert.equal(extrasStopUsd(100, new Date('2026-12-28T20:00:00Z')), 62)
  assert.equal(extrasStopUsd(100, new Date('2027-01-15T12:00:00Z')), 98)
  assert.equal(extrasStopUsd(0, new Date('2027-01-15T12:00:00Z')), 0)
})
