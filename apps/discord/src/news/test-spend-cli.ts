/**
 * Prints the SQL that puts this month's test runs in the spend counter (test-spend.ts). It writes
 * nothing itself. After a paid test run, with the operator's OK for the live database:
 *   node apps/discord/src/news/test-spend-cli.ts | ssh hotel-echo \
 *     'docker exec -i eanhl-team-website-db-1 psql -U eanhl -d eanhl -v ON_ERROR_STOP=1'
 */
import { ledgerPath, ledgerSql, readLedger } from './test-spend.ts'

const path = ledgerPath()
if (path === null) {
  console.error('no ledger folder (~/.config/eanhl) on this machine')
  process.exit(1)
}
const now = new Date()
const lines = readLedger(path)
const month = lines.filter((l) => l.at.slice(0, 7) === now.toISOString().slice(0, 7))
console.error(
  `this month: ${String(month.length)} test calls, $${month.reduce((n, l) => n + l.usd, 0).toFixed(2)}`,
)
process.stdout.write(ledgerSql(lines, now))
