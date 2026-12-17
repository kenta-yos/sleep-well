-- 楽観トレーニングをやめたので、記録ごと消す（2026-12-17）。消す前の8件（2026-12-01〜12-09）は読み出して確認済み。
ALTER TABLE "daily_logs" DROP COLUMN IF EXISTS "reflection";
