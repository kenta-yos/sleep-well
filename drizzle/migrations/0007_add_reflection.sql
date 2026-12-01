-- Night check-in step 4 (ふりかえり): one exercise a night.
-- good / bad: Seligman's explanatory style. The cause of the day's best or
-- worst event is rated on permanence, pervasiveness and personalization,
-- each 1-5 with 5 = optimistic for both (the bad tab flips its anchors).
-- future: Reivich & Shatté's "putting it in perspective" (worst / best /
-- most likely / what to do). Empty tabs are omitted from the object.
ALTER TABLE "daily_logs" ADD COLUMN IF NOT EXISTS "reflection" json;
