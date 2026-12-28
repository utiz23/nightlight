-- Migration: match_stat_corrections (club corrections on top of EA's per-game player stats)
-- Task: docs/tasks/2026-12-28-worker-stat-corrections.md
--
-- What it does (hand-written, idempotent): one new table and its first two rows. EA's payload is
-- never changed. The worker adds each correction to EA's number when it saves a game, so a
-- reprocess keeps it.
--   First rows: game 3573 (EA match 5994195370050, 4-0 vs South Mountain Golers). The operator:
--   the 3rd goal was shown unassisted; it was assisted by silkyjoker85 and HenryTheBobJr.
--   No GRANT needed (default privileges, 0094). Apply as `eanhl`.
--
-- HOW TO APPLY - HAND-APPLIED (journal frozen at 0045; same form as 0101):
--   docker exec -i -e PGOPTIONS="-c lock_timeout=5s -c statement_timeout=30s" \
--     eanhl-team-website-db-1 psql -U eanhl -d <database> -v ON_ERROR_STOP=1 -f - \
--     < packages/db/migrations/0103_match_stat_corrections.sql
-- Needs 0094. Safe to run twice. DEPLOY ORDER: this migration FIRST, then `worker` and `web` (the
-- new worker reads the table for every game), then `reprocess --ea-match-id 5994195370050`.
--
-- ROLLBACK (after the code is rolled back): DROP TABLE IF EXISTS "match_stat_corrections"; then
--   reprocess the corrected games.

BEGIN;

SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS "match_stat_corrections" (
  "id" serial PRIMARY KEY,
  "match_id" bigint NOT NULL REFERENCES "matches" ("id") ON DELETE CASCADE,
  "player_id" integer NOT NULL REFERENCES "players" ("id") ON DELETE CASCADE,
  "stat" text NOT NULL,
  "delta" smallint NOT NULL,
  "note" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "match_stat_corrections_stat_check" CHECK ("stat" IN ('assists')),
  CONSTRAINT "match_stat_corrections_delta_check" CHECK ("delta" <> 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS "match_stat_corrections_uniq"
  ON "match_stat_corrections" ("match_id", "player_id", "stat");

INSERT INTO "match_stat_corrections" ("match_id", "player_id", "stat", "delta", "note")
SELECT m."id", p."id", 'assists', 1, v."note"
FROM (VALUES
  ('silkyjoker85', 'Primary assist on the 3rd goal'),
  ('HenryTheBobJr', 'Secondary assist on the 3rd goal')
) AS v ("gamertag", "note")
JOIN "players" p ON p."gamertag" = v."gamertag"
JOIN "matches" m ON m."ea_match_id" = '5994195370050'
ON CONFLICT ("match_id", "player_id", "stat") DO NOTHING;

COMMIT;

SELECT c."match_id", p."gamertag", c."stat", c."delta", c."note"
FROM "match_stat_corrections" c JOIN "players" p ON p."id" = c."player_id" ORDER BY c."id";
