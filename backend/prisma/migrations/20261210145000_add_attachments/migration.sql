-- Additive non-destructive migration for project and issue file attachments
CREATE TABLE IF NOT EXISTS "attachments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "project_id" UUID,
  "issue_id" UUID,
  "uploader_id" UUID NOT NULL,
  "original_name" VARCHAR(255) NOT NULL,
  "stored_name" VARCHAR(255) NOT NULL,
  "mime_type" VARCHAR(120) NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "attachments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "attachments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "attachments_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "attachments_uploader_id_fkey" FOREIGN KEY ("uploader_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "attachments_project_id_created_at_idx" ON "attachments"("project_id", "created_at");
CREATE INDEX IF NOT EXISTS "attachments_issue_id_created_at_idx" ON "attachments"("issue_id", "created_at");
