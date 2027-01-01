import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { costUsd, type Usage } from './cost.ts'

/**
 * Test runs use the same Claude workspace as the live bots, so they use up the same monthly limit
 * (December 2026: about $25 of tests that no counter saw). Every paid call made on the operator's PC
 * adds one line to a ledger file; `test-spend` turns the ledger into `news_ai_usage` rows.
 *
 * The ledger is on only where its folder exists (`~/.config/eanhl`, the PC). The containers do not
 * have it: there each call is already a database row.
 */
export const TEST_MODEL_PREFIX = 'test:'

export interface TestSpendLine {
  at: string
  model: string
  usd: number
  usage: Usage
}

/** The ledger file, or null where calls are not test calls (a container, a unit test). */
export function ledgerPath(
  env: Record<string, string | undefined> = process.env,
  home: string = homedir(),
): string | null {
  if (env['NODE_TEST_CONTEXT'] !== undefined) return null
  const dir = join(home, '.config', 'eanhl')
  return existsSync(dir) ? join(dir, 'ai-test-spend.jsonl') : null
}

/** Adds one call. It never throws: a full disk must not lose a paid answer. */
export function noteTestSpend(
  model: string,
  usage: Usage,
  path: string | null = ledgerPath(),
  now: Date = new Date(),
): void {
  if (path === null) return
  const line: TestSpendLine = {
    at: now.toISOString(),
    model,
    usd: Math.round(costUsd(model, usage) * 1e6) / 1e6,
    usage,
  }
  try {
    appendFileSync(path, `${JSON.stringify(line)}\n`, { mode: 0o600 })
  } catch (e) {
    console.error(`test spend not noted: ${e instanceof Error ? e.message : String(e)}`)
  }
}

export function readLedger(path: string): TestSpendLine[] {
  if (!existsSync(path)) return []
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l, i) => {
      const v = JSON.parse(l) as TestSpendLine
      const ok =
        /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v.at) &&
        /^[a-z0-9.-]+$/.test(v.model) &&
        Number.isFinite(v.usd) &&
        v.usd >= 0
      if (!ok) throw new Error(`ledger line ${String(i + 1)} is not valid`)
      return v
    })
}

/**
 * The SQL that makes the database equal to the ledger for the UTC month of `now`: one row per day
 * and model. It replaces only its own `test:` rows, so running it again changes nothing.
 */
export function ledgerSql(lines: readonly TestSpendLine[], now: Date): string {
  const month = now.toISOString().slice(0, 7)
  const groups = new Map<string, { day: string; model: string; usd: number; u: number[] }>()
  for (const l of lines) {
    if (l.at.slice(0, 7) !== month) continue
    const day = l.at.slice(0, 10)
    const g = groups.get(`${day} ${l.model}`) ?? { day, model: l.model, usd: 0, u: [0, 0, 0, 0] }
    g.usd += l.usd
    const parts = [
      l.usage.input_tokens,
      l.usage.output_tokens,
      l.usage.cache_read_input_tokens ?? 0,
      l.usage.cache_creation_input_tokens ?? 0,
    ]
    g.u = g.u.map((n, i) => n + Math.trunc(Number(parts[i])))
    groups.set(`${day} ${l.model}`, g)
  }
  const rows = [...groups.values()].map(
    (g) =>
      `('write', '${TEST_MODEL_PREFIX}${g.model}', ${g.u.join(', ')}, ${g.usd.toFixed(6)}, '${g.day}T12:00:00Z')`,
  )
  return [
    'BEGIN;',
    `DELETE FROM news_ai_usage WHERE model LIKE '${TEST_MODEL_PREFIX}%' AND created_at >= '${month}-01T00:00:00Z'::timestamptz AND created_at < '${month}-01T00:00:00Z'::timestamptz + interval '31 days' AND to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM') = '${month}';`,
    ...(rows.length === 0
      ? []
      : [
          `INSERT INTO news_ai_usage (purpose, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, cost_usd, created_at) VALUES\n${rows.join(',\n')};`,
        ]),
    'COMMIT;',
    '',
  ].join('\n')
}
