-- Additive non-destructive migration for persisting user & workspace settings
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "preferences" JSONB DEFAULT '{}';

CREATE TABLE IF NOT EXISTS "workspace_settings" (
    "id" VARCHAR(40) NOT NULL DEFAULT 'default',
    "workspace_name" VARCHAR(120) NOT NULL DEFAULT 'IssueFlow Engineering',
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workspace_settings_pkey" PRIMARY KEY ("id")
);
