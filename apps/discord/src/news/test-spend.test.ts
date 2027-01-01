import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { ledgerPath, ledgerSql, noteTestSpend, readLedger } from './test-spend.ts'

const usage = { input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: null }

void test('the ledger is on only where the folder exists, and never in a unit test', () => {
  const home = mkdtempSync(join(tmpdir(), 'spend-'))
  try {
    assert.equal(ledgerPath({}, home), null)
    mkdirSync(join(home, '.config', 'eanhl'), { recursive: true })
    assert.equal(ledgerPath({}, home), join(home, '.config', 'eanhl', 'ai-test-spend.jsonl'))
    assert.equal(ledgerPath({ NODE_TEST_CONTEXT: 'child-v8' }, home), null)
    assert.equal(ledgerPath(), null)
  } finally {
    rmSync(home, { recursive: true })
  }
})

void test('calls become one row per day and model of this month; the SQL replaces only test rows', () => {
  const dir = mkdtempSync(join(tmpdir(), 'spend-'))
  const p = join(dir, 'l.jsonl')
  try {
    assert.deepEqual(readLedger(p), [])
    noteTestSpend('claude-opus-5-5', usage, p, new Date('2026-12-31T23:59:00Z'))
    noteTestSpend('claude-opus-5-5', usage, p, new Date('2027-01-02T01:00:00Z'))
    noteTestSpend('claude-opus-5-5', usage, p, new Date('2027-01-02T02:00:00Z'))
    noteTestSpend('claude-haiku-5-5', usage, p, new Date('2027-01-03T02:00:00Z'))
    const lines = readLedger(p)
    assert.equal(lines.length, 4)
    const sql = ledgerSql(lines, new Date('2027-01-05T00:00:00Z'))
    assert.match(
      sql,
      /\('write', 'test:claude-opus-5-5', 2000, 200, 0, 0, 0\.012000, '2027-01-02T12:00:00Z'\)/,
    )
    assert.match(sql, /'test:claude-haiku-5-5'/)
    assert.doesNotMatch(sql, /2026-12/)
    assert.match(sql, /DELETE FROM news_ai_usage WHERE model LIKE 'test:%' AND/)
    assert.doesNotMatch(ledgerSql([], new Date('2027-01-05T00:00:00Z')), /INSERT/)
  } finally {
    rmSync(dir, { recursive: true })
  }
})

void test('a write error does not throw, and a broken line is refused', () => {
  const dir = mkdtempSync(join(tmpdir(), 'spend-'))
  try {
    assert.doesNotThrow(() => noteTestSpend('claude-opus-5-5', usage, join(dir, 'no', 'x')))
    const p = join(dir, 'l')
    noteTestSpend("x'; drop table a; --", usage, p)
    assert.throws(() => readLedger(p), /line 1 is not valid/)
  } finally {
    rmSync(dir, { recursive: true })
  }
})
