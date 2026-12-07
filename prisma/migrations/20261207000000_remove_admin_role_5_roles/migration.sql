-- Migration: Remove ADMIN role and enforce 5-role RBAC model
-- Safe migration preserving all users, audit logs, invoices, contracts, and business records.

-- 1. Deactivate platform-level ADMIN accounts that have no assigned Tenant/Building scope
UPDATE "users"
SET "isActive" = false
WHERE "role"::text = 'ADMIN'
  AND "tenantId" IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM "manager_buildings" mb WHERE mb."managerId" = "users"."id"
  );

-- 2. For ADMIN accounts scoped to a Tenant, assign them to that Tenant's buildings if not already assigned
INSERT INTO "manager_buildings" ("id", "managerId", "buildingId", "assignedAt")
SELECT
  'mb_' || md5(u."id" || '_' || b."id"),
  u."id",
  b."id",
  NOW()
FROM "users" u
JOIN "buildings" b ON b."tenantId" = u."tenantId"
WHERE u."role"::text = 'ADMIN'
  AND u."tenantId" IS NOT NULL
ON CONFLICT ("managerId", "buildingId") DO NOTHING;

-- 3. Convert remaining ADMIN enum values to MANAGER (platform admins remain isActive = false)
UPDATE "users"
SET "role" = 'MANAGER'
WHERE "role"::text = 'ADMIN';

UPDATE "notifications"
SET "targetRole" = 'MANAGER'
WHERE "targetRole"::text = 'ADMIN';

-- 4. Recreate Role enum with strictly 5 roles
CREATE TYPE "Role_new" AS ENUM (
  'MANAGER',
  'STAFF_TECHNICIAN',
  'STAFF_SECURITY',
  'STAFF_RECEPTIONIST',
  'RESIDENT'
);

ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TABLE "notifications" ALTER COLUMN "targetRole" TYPE "Role_new" USING ("targetRole"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'RESIDENT';
