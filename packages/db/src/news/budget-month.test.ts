import assert from 'node:assert/strict'
import { test } from 'node:test'
import { budgetMonth, extrasStopUsd } from './budget-month.js'

void test('the budget month is the calendar month in UTC, also over New Year', () => {
  const c = budgetMonth(new Date('2027-01-01T00:00:00Z'))
  assert.equal(c.start.toISOString(), '2027-01-01T00:00:00.000Z')
  assert.equal(c.end.toISOString(), '2027-02-01T00:00:00.000Z')
  assert.equal(c.daysLeft, 31)
  const last = budgetMonth(new Date('2026-12-31T23:59:59Z'))
  assert.equal(last.start.toISOString(), '2026-12-01T00:00:00.000Z')
  assert.equal(last.end.toISOString(), '2027-01-01T00:00:00.000Z')
  assert.equal(last.daysLeft, 1)
})

void test('the extras stop rises every day and never goes below 0', () => {
  assert.equal(extrasStopUsd(100, new Date('2027-01-01T00:00:00Z')), 38)
  assert.equal(extrasStopUsd(100, new Date('2027-01-16T12:00:00Z')), 68)
  assert.equal(extrasStopUsd(100, new Date('2027-01-31T12:00:00Z')), 98)
  assert.equal(extrasStopUsd(0, new Date('2027-01-31T12:00:00Z')), 0)
})
