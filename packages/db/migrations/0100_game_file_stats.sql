-- Migration: game_file_stats (three stats that the saved game files have and the tables did not)
-- Task: docs/tasks/2026-12-27-worker-game-file-stats.md
--
-- What it does (hand-written, idempotent):
--   1. player_match_stats: adds game_winning_goals (EA skgwg), pk_clear_zone (EA skpkclearzone, or
--      glpkclearzone for a goalie) and shutout_periods (EA glsoperiods, goalies only). Nullable:
--      null = not read from a game file (AI goalies have no line in the file).
--   2. Fills them for every saved game from raw_match_payloads, matched on the game and any gamertag
--      the player has had. No other column changes. A line that matches two players in the file
--      stops the migration.
--   No GRANT needed: new columns of an existing table are covered. So apply this file as `eanhl`.
--
-- HOW TO APPLY - HAND-APPLIED (journal frozen at 0045; same form as 0098):
--   docker exec -i -e PGOPTIONS="-c lock_timeout=5s -c statement_timeout=30s" \
--     eanhl-team-website-db-1 psql -U eanhl -d <database> -v ON_ERROR_STOP=1 -f - \
--     < packages/db/migrations/0100_game_file_stats.sql
-- Safe to run twice. Take a fresh backup first. Do a BEGIN ... ROLLBACK run before the real apply
-- (rollout, operator's OK). DEPLOY ORDER: this migration, then `worker`, then `web`. A game saved
-- between the migration and the new worker has nulls: run this file again after the worker deploy.
-- Do not apply it during a game night.
--
-- ROLLBACK (run AFTER the code is rolled back; it removes only what 0100 added):
--   ALTER TABLE "player_match_stats" DROP COLUMN IF EXISTS "game_winning_goals",
--     DROP COLUMN IF EXISTS "pk_clear_zone", DROP COLUMN IF EXISTS "shutout_periods";

BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER TABLE "player_match_stats"
  ADD COLUMN IF NOT EXISTS "game_winning_goals" integer,
  ADD COLUMN IF NOT EXISTS "pk_clear_zone" integer,
  ADD COLUMN IF NOT EXISTS "shutout_periods" integer;

CREATE TEMP TABLE "file_lines" ON COMMIT DROP AS
WITH "file" AS (
  SELECT m."id" AS "match_id", lower(p.value ->> 'playername') AS "tag", p.value AS "v"
  FROM "raw_match_payloads" r
  JOIN "matches" m ON m."game_title_id" = r."game_title_id" AND m."ea_match_id" = r."ea_match_id"
  CROSS JOIN LATERAL jsonb_each(r."payload" -> 'players') c
  CROSS JOIN LATERAL jsonb_each(c.value) p
), "tags" AS (
  SELECT "id" AS "player_id", lower("gamertag") AS "tag" FROM "players"
  UNION
  SELECT "player_id", lower("gamertag") FROM "player_gamertag_history"
)
SELECT DISTINCT s."id", s."is_goalie", f."v"
FROM "player_match_stats" s
JOIN "tags" t ON t."player_id" = s."player_id"
JOIN "file" f ON f."match_id" = s."match_id" AND f."tag" = t."tag";

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "file_lines" GROUP BY "id" HAVING count(*) > 1) THEN
    RAISE EXCEPTION '0100: a saved line matches two players in its game file';
  END IF;
END $$;

UPDATE "player_match_stats" s
SET "game_winning_goals" = (f."v" ->> 'skgwg')::integer,
    "pk_clear_zone" = (f."v" ->> CASE WHEN f."is_goalie" THEN 'glpkclearzone' ELSE 'skpkclearzone' END)::integer,
    "shutout_periods" = CASE WHEN f."is_goalie" THEN (f."v" ->> 'glsoperiods')::integer END
FROM "file_lines" f
WHERE f."id" = s."id";

COMMIT;

SELECT m."game_title_id", count(*) AS "lines", count(s."game_winning_goals") AS "filled",
  sum(s."game_winning_goals") AS "gwg", sum(s."pk_clear_zone") AS "pk_clears",
  sum(s."shutout_periods") AS "so_periods"
FROM "player_match_stats" s JOIN "matches" m ON m."id" = s."match_id"
GROUP BY 1 ORDER BY 1;
