-- 0102: allow the Clutch badge (game winners) in player_badge_levels.
-- Task docs/tasks/2026-12-27-web-game-winner-clutch.md. Hand-written (the drizzle journal is
-- frozen at 0045). It changes one CHECK and no rows. Apply as the owner:
--   docker exec -i eanhl-team-website-db-1 psql -U eanhl -d <database> -v ON_ERROR_STOP=1 -f - \
--     < packages/db/migrations/0102_clutch_badge.sql
-- Needs 0060 and 0100. Safe to run twice. DEPLOY ORDER: this migration FIRST, then worker and web:
-- the new worker writes 'pgwg' rows in every cycle and the old CHECK refuses them.
--
-- ROLLBACK (after the code is rolled back):
--   DELETE FROM "player_badge_levels" WHERE "family_id" = 'pgwg';
--   then put back the CHECK without 'pgwg' (see 0060).

BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER TABLE "player_badge_levels" DROP CONSTRAINT IF EXISTS "player_badge_levels_family_check";
ALTER TABLE "player_badge_levels" ADD CONSTRAINT "player_badge_levels_family_check"
  CHECK ("family_id" IN (
    'p3v3', 'p6v6', 'p6g', 'pwins', 'pgoals', 'pasts', 'pshots', 'pdekes', 'pht', 'pgwg', 'pbrk',
    'phits', 'pfo', 'ptka', 'pblk', 'pfight', 'gg', 'gw', 'gsv', 'gdsv', 'gpoke', 'gso'
  ));

COMMIT;

SELECT pg_get_constraintdef(oid) LIKE '%pgwg%' AS "clutch_allowed"
FROM pg_constraint WHERE conname = 'player_badge_levels_family_check';
