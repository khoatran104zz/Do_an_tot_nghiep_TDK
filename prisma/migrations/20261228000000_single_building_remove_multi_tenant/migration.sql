-- Migration: Convert K-Home from multi-tenant / multi-building to single-building architecture
-- Drops tenants, manager_buildings, and tenantId columns while preserving all business records.

-- 1. Drop foreign keys and indexes referencing tenants
ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_tenantId_fkey";
ALTER TABLE "buildings" DROP CONSTRAINT IF EXISTS "buildings_tenantId_fkey";
ALTER TABLE "fee_categories" DROP CONSTRAINT IF EXISTS "fee_categories_tenantId_fkey";
ALTER TABLE "audit_logs" DROP CONSTRAINT IF EXISTS "audit_logs_tenantId_fkey";
ALTER TABLE "polls" DROP CONSTRAINT IF EXISTS "polls_tenantId_fkey";

DROP INDEX IF EXISTS "users_tenantId_idx";
DROP INDEX IF EXISTS "buildings_tenantId_idx";
DROP INDEX IF EXISTS "fee_categories_tenantId_idx";
DROP INDEX IF EXISTS "fee_categories_tenantId_code_key";
DROP INDEX IF EXISTS "audit_logs_tenantId_idx";
DROP INDEX IF EXISTS "polls_tenantId_idx";

-- 2. Drop tenantId columns
ALTER TABLE "users" DROP COLUMN IF EXISTS "tenantId";
ALTER TABLE "buildings" DROP COLUMN IF EXISTS "tenantId";
ALTER TABLE "fee_categories" DROP COLUMN IF EXISTS "tenantId";
ALTER TABLE "audit_logs" DROP COLUMN IF EXISTS "tenantId";
ALTER TABLE "polls" DROP COLUMN IF EXISTS "tenantId";

-- 3. Remove duplicate fee_categories by code before adding unique constraint (keep oldest)
DELETE FROM "fee_categories" a
USING "fee_categories" b
WHERE a."id" > b."id"
  AND a."code" = b."code";

CREATE UNIQUE INDEX IF NOT EXISTS "fee_categories_code_key" ON "fee_categories"("code");

-- 4. Drop manager_buildings and tenants tables
DROP TABLE IF EXISTS "manager_buildings";
DROP TABLE IF EXISTS "tenants";
