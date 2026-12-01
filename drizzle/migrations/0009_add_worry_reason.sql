-- 心配ごと: what made me think so (e.g. something said on LINE), so the worry
-- can still be understood when it is looked back on.
ALTER TABLE "worries" ADD COLUMN IF NOT EXISTS "reason" text NOT NULL DEFAULT '';
