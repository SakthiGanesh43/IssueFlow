-- Minimal additive migration to support real issue start dates on Project Timeline
ALTER TABLE "issues" ADD COLUMN IF NOT EXISTS "start_date" DATE;
