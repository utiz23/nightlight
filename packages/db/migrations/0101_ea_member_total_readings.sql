-- Migration: ea_member_total_readings (every change of EA's member season totals)
-- Task: docs/tasks/2026-12-27-worker-ea-total-readings.md
--
-- What it does (hand-written, idempotent; no existing row or table changes): one new append-only
-- table. The worker adds a row when a member's EA totals differ from the last row. Reason: the game
-- files lack fights, dekes, breakaways and shot zones; the change between two readings has them.
--   No GRANT needed: eanhl_app gets the table AND its sequence through the default privileges set
--   by 0094. So apply this file as `eanhl`.
--
-- HOW TO APPLY - HAND-APPLIED (journal frozen at 0045; same form as 0098):
--   docker exec -i -e PGOPTIONS="-c lock_timeout=5s -c statement_timeout=30s" \
--     eanhl-team-website-db-1 psql -U eanhl -d <database> -v ON_ERROR_STOP=1 -f - \
--     < packages/db/migrations/0101_ea_member_total_readings.sql
-- Needs 0094. Safe to run twice. Take a fresh backup first. DEPLOY ORDER: this migration, then
-- `worker` (old code ignores the table).
--
-- ROLLBACK (run AFTER the code is rolled back; it deletes the readings):
--   DROP TABLE IF EXISTS "ea_member_total_readings";

BEGIN;

SET LOCAL lock_timeout = '5s';

CREATE TABLE IF NOT EXISTS "ea_member_total_readings" (
  "id" bigserial PRIMARY KEY,
  "game_title_id" integer NOT NULL REFERENCES "game_titles" ("id"),
  "gamertag" text NOT NULL,
  "read_at" timestamp with time zone NOT NULL,
  "payload_hash" text NOT NULL,
  "payload" jsonb NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "ea_member_total_readings_uniq"
  ON "ea_member_total_readings" ("game_title_id", "gamertag", "read_at");
CREATE INDEX IF NOT EXISTS "ea_member_total_readings_read_at_idx"
  ON "ea_member_total_readings" ("game_title_id", "read_at");

COMMIT;

SELECT to_regclass('public.ea_member_total_readings') IS NOT NULL AS "readings_table",
  (SELECT count(*) FROM "ea_member_total_readings") AS "readings";
