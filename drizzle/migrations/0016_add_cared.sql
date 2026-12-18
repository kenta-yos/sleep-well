-- ポジティブ・データ・ログ（2026-12〜）: その日、誰かが自分に気持ちや時間を向けてくれたこと。
-- null はまだ答えていない、空文字は「今日はなし」で答えたもの。
ALTER TABLE "daily_logs" ADD COLUMN IF NOT EXISTS "cared" text;
