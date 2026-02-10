-- Migration: Switch from clickup_user_id to email-based matching
-- Run this if you already have the original schema deployed.

-- 1. People table: drop clickup_user_id column and index
DROP INDEX IF EXISTS idx_people_clickup_user_id;
ALTER TABLE people DROP COLUMN IF EXISTS clickup_user_id;
CREATE INDEX IF NOT EXISTS idx_people_email ON people(email);

-- 2. Time entries: rename clickup_user_id to clickup_user_email
ALTER TABLE time_entries RENAME COLUMN clickup_user_id TO clickup_user_email;
