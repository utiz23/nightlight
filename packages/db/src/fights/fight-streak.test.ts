import test from 'node:test'
import assert from 'node:assert/strict'
import { currentFightStreak, fightStreakText, type FightStep } from './fight-streak.js'

const AT = new Date('2026-12-30T03:00:00Z')
const s = (source: FightStep['source'], fights: number, won: number): FightStep => ({
  source,
  fights,
  won,
  lastGameAt: source === 'dropIn' ? null : AT,
})
const text = (steps: FightStep[], before = 0) => fightStreakText(currentFightStreak(steps, before))

void test('wins in a row; a loss ends it exactly', () => {
  assert.equal(text([s('club', 1, 0), s('club', 1, 1), s('club', 2, 2)]), '3')
  assert.equal(text([s('club', 1, 1), s('club', 1, 0)]), '0')
  assert.equal(text([]), '0')
})

void test('one of two won in one stretch: the order is unknown', () => {
  assert.equal(text([s('club', 2, 1), s('club', 1, 1)]), '1+')
})

void test('a drop-in never counts and never breaks', () => {
  assert.equal(text([s('club', 1, 0), s('club', 1, 1), s('dropIn', 1, 0), s('club', 1, 1)]), '2')
})

void test('an unproven stretch: all won is passed, a loss stops, both leave a +', () => {
  assert.equal(text([s('club', 1, 0), s('unknown', 2, 2), s('club', 1, 1)]), '1+')
  assert.equal(text([s('club', 3, 3), s('unknown', 3, 2), s('club', 1, 1)]), '1+')
})

void test('fights from before the first reading leave a +', () => {
  assert.equal(text([s('club', 1, 1)], 8), '1+')
  assert.equal(text([s('club', 1, 1)], 0), '1')
})
