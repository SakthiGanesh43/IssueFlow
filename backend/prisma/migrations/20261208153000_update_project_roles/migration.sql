-- Safe migration of ProjectRole enum: LEAD/MEMBER -> PROJECT_MANAGER/LEAD/DEVELOPER
CREATE TYPE "ProjectRole_new" AS ENUM ('PROJECT_MANAGER', 'LEAD', 'DEVELOPER');

ALTER TABLE "project_members" ALTER COLUMN "project_role" DROP DEFAULT;

ALTER TABLE "project_members"
  ALTER COLUMN "project_role" TYPE "ProjectRole_new"
  USING (
    CASE "project_role"::text
      WHEN 'MEMBER' THEN 'DEVELOPER'::"ProjectRole_new"
      WHEN 'LEAD' THEN 'LEAD'::"ProjectRole_new"
      ELSE 'DEVELOPER'::"ProjectRole_new"
    END
  );

DROP TYPE "ProjectRole";
ALTER TYPE "ProjectRole_new" RENAME TO "ProjectRole";

ALTER TABLE "project_members" ALTER COLUMN "project_role" SET DEFAULT 'DEVELOPER';
