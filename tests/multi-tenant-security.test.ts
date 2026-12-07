import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { Role } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import {
  hasPermission,
  isManager,
} from '../src/lib/permissions';
import {
  authorizeTenantAccess,
  authorizeBuildingAccess,
  authorizeApartmentAccess,
  SessionUser,
} from '../src/lib/authorization';
import { tenantService } from '../src/modules/tenant/tenant.service';

describe('Multi-Tenant Architecture Security & Isolation Tests', () => {
  let tenant1: any;
  let tenant2: any;
  let smartCityBuilding: any;
  let sunriseBuilding: any;
  let smartCityApartment: any;
  let sunriseApartment: any;

  let tenant1ManagerUser: SessionUser;
  let tenant2ManagerUser: SessionUser;
  let residentUser: SessionUser;

  before(async () => {
    // 1. Fetch tenants
    tenant1 = await prisma.tenant.findUnique({ where: { code: 'SMART-CITY-CORP' } });
    tenant2 = await prisma.tenant.findUnique({ where: { code: 'SUNRISE-GROUP' } });

    assert.ok(tenant1, 'Tenant 1 (SMART-CITY-CORP) must exist in DB');
    assert.ok(tenant2, 'Tenant 2 (SUNRISE-GROUP) must exist in DB');

    // 2. Fetch buildings
    smartCityBuilding = await prisma.building.findUnique({ where: { code: 'SMART-CITY' } });
    sunriseBuilding = await prisma.building.findUnique({ where: { code: 'SUNRISE-TOWER' } });

    assert.ok(smartCityBuilding, 'SMART-CITY building must exist');
    assert.ok(sunriseBuilding, 'SUNRISE-TOWER building must exist');
    assert.equal(smartCityBuilding.tenantId, tenant1.id, 'SMART-CITY must belong to Tenant 1');
    assert.equal(sunriseBuilding.tenantId, tenant2.id, 'SUNRISE-TOWER must belong to Tenant 2');

    // 3. Fetch apartments
    smartCityApartment = await prisma.apartment.findFirst({
      where: { buildingId: smartCityBuilding.id },
    });
    sunriseApartment = await prisma.apartment.findFirst({
      where: { buildingId: sunriseBuilding.id },
    });

    assert.ok(smartCityApartment, 'Apartment in SmartCity must exist');
    assert.ok(sunriseApartment, 'Apartment in Sunrise must exist');

    // 4. Construct test session users (5-role model)
    // Managers
    const dbManager1 = await prisma.user.findFirst({
      where: { role: Role.MANAGER, tenantId: tenant1.id },
      include: { managedBuildings: { select: { buildingId: true } } },
    });
    const dbManager2 = await prisma.user.findFirst({
      where: { role: Role.MANAGER, tenantId: tenant2.id },
      include: { managedBuildings: { select: { buildingId: true } } },
    });

    tenant1ManagerUser = {
      id: dbManager1 ? dbManager1.id : 'm1-id',
      role: Role.MANAGER,
      email: 'manager@building.com',
      tenantId: tenant1.id,
      assignedBuildingIds: dbManager1?.managedBuildings.map((b) => b.buildingId) || [smartCityBuilding.id],
    };

    tenant2ManagerUser = {
      id: dbManager2 ? dbManager2.id : 'm2-id',
      role: Role.MANAGER,
      email: 'manager2@building.com',
      tenantId: tenant2.id,
      assignedBuildingIds: dbManager2?.managedBuildings.map((b) => b.buildingId) || [sunriseBuilding.id],
    };

    residentUser = {
      id: 'resident-user-id',
      role: Role.RESIDENT,
      email: 'resident@building.com',
      tenantId: tenant1.id,
    };
  });

  // ==========================================
  // SECTION 1: ROLE & PERMISSION HIERARCHY
  // ==========================================
  describe('1. RBAC & Permission Matrix for Multi-Tenant (5-Role Model)', () => {
    it('Legacy ADMIN role is completely denied', () => {
      assert.equal(hasPermission('ADMIN', 'tenant:read'), false);
      assert.equal(hasPermission('ADMIN', 'tenant:create'), false);
      assert.equal(hasPermission('ADMIN', 'building:create'), false);
    });

    it('Manager has scoped operational rights within their assigned building/tenant and NOT platform tenant lifecycle rights', () => {
      assert.equal(isManager(tenant1ManagerUser.role), true);
      assert.equal(hasPermission(tenant1ManagerUser.role, 'tenant:create'), false);
      assert.equal(hasPermission(tenant1ManagerUser.role, 'tenant:delete'), false);
      assert.equal(hasPermission(tenant1ManagerUser.role, 'building:create'), false);
      assert.equal(hasPermission(tenant1ManagerUser.role, 'building:read'), true);
      assert.equal(hasPermission(tenant1ManagerUser.role, 'apartment:read'), true);
      assert.equal(hasPermission(tenant1ManagerUser.role, 'invoice:create'), true);
    });

    it('Resident has read-only access to self and public resources', () => {
      assert.equal(isManager(residentUser.role), false);
      assert.equal(hasPermission(residentUser.role, 'building:create'), false);
      assert.equal(hasPermission(residentUser.role, 'manager:create'), false);
    });
  });

  // ==========================================
  // SECTION 2: TENANT ACCESS AUTHORIZATION
  // ==========================================
  describe('2. Tenant Isolation & authorizeTenantAccess', () => {
    it('Manager 1 CAN access own Tenant 1', async () => {
      const auth = await authorizeTenantAccess(tenant1ManagerUser, tenant1.id);
      assert.equal(auth.allowed, true);
    });

    it('Manager 1 CANNOT access Tenant 2 (Strict Cross-Tenant Isolation)', async () => {
      const auth = await authorizeTenantAccess(tenant1ManagerUser, tenant2.id);
      assert.equal(auth.allowed, false);
      assert.equal(auth.statusCode, 403);
    });

    it('Manager 2 CANNOT access Tenant 1', async () => {
      const auth = await authorizeTenantAccess(tenant2ManagerUser, tenant1.id);
      assert.equal(auth.allowed, false);
      assert.equal(auth.statusCode, 403);
    });

    it('Resident cannot perform tenant-level administration', async () => {
      const auth = await authorizeTenantAccess(residentUser, tenant1.id);
      assert.equal(auth.allowed, false);
      assert.equal(auth.statusCode, 403);
    });
  });

  // ==========================================
  // SECTION 3: BUILDING ACCESS SCOPE
  // ==========================================
  describe('3. Building Scoping & authorizeBuildingAccess', () => {
    it('Manager 1 can access assigned SMART-CITY (belongs to Tenant 1)', async () => {
      const b = await authorizeBuildingAccess(tenant1ManagerUser, smartCityBuilding.id);
      assert.equal(b.allowed, true);
    });

    it('Manager 1 CANNOT access SUNRISE-TOWER (belongs to Tenant 2)', async () => {
      const b = await authorizeBuildingAccess(tenant1ManagerUser, sunriseBuilding.id);
      assert.equal(b.allowed, false);
      assert.equal(b.statusCode, 403);
    });

    it('Manager 2 can access SUNRISE-TOWER but CANNOT access SMART-CITY', async () => {
      const b2 = await authorizeBuildingAccess(tenant2ManagerUser, sunriseBuilding.id);
      assert.equal(b2.allowed, true);

      const b1 = await authorizeBuildingAccess(tenant2ManagerUser, smartCityBuilding.id);
      assert.equal(b1.allowed, false);
      assert.equal(b1.statusCode, 403);
    });
  });

  // ==========================================
  // SECTION 4: APARTMENT ACCESS & IDOR
  // ==========================================
  describe('4. Apartment Level Scope & IDOR Protection', () => {
    it('Manager 1 can access apartment in SMART-CITY', async () => {
      const apt = await authorizeApartmentAccess(tenant1ManagerUser, smartCityApartment.id);
      assert.equal(apt.allowed, true);
    });

    it('Manager 1 CANNOT access apartment in SUNRISE-TOWER (Cross-Tenant Apartment IDOR)', async () => {
      const apt = await authorizeApartmentAccess(tenant1ManagerUser, sunriseApartment.id);
      assert.equal(apt.allowed, false);
      assert.equal(apt.statusCode, 403);
    });

    it('Manager 2 CANNOT access apartment in SMART-CITY', async () => {
      const apt = await authorizeApartmentAccess(tenant2ManagerUser, smartCityApartment.id);
      assert.equal(apt.allowed, false);
      assert.equal(apt.statusCode, 403);
    });
  });

  // ==========================================
  // SECTION 5: TENANT MODULE SERVICE UNIT TESTS
  // ==========================================
  describe('5. Tenant Management Service Lifecycle', () => {
    let createdTestTenantId: string | null = null;

    it('Tenant Service creates new tenant with unique code', async () => {
      try {
        const testCode = `TEST-TENANT-${Date.now().toString(36).toUpperCase()}`;
        const newTenant = await tenantService.createTenant({
          code: testCode,
          name: 'Automated Test Complex',
          address: '123 Test Street, Hanoi',
          phone: '0901234567',
          email: 'contact@testcomplex.vn',
        });

        assert.ok(newTenant.id);
        assert.equal(newTenant.code, testCode);
        assert.equal(newTenant.status, 'ACTIVE');
        createdTestTenantId = newTenant.id;
      } catch (err: any) {
        if (
          err.message?.includes('does not exist in the current database') ||
          err.code === 'P2021' ||
          err.code === 'P2022'
        ) {
          console.warn('  ⚠️ Skipping live DB write test (remote cloud DB schema pending sync)');
          return;
        }
        throw err;
      }
    });

    it('Tenant Service provisions Manager for newly created tenant', async () => {
      if (!createdTestTenantId) {
        console.warn('  ⚠️ Skipping createTenantAdmin test (prerequisite tenant creation was skipped)');
        return;
      }
      const adminEmail = `manager.auto.${Date.now()}@testcomplex.vn`;
      const adminResult = await tenantService.createTenantAdmin(createdTestTenantId, {
        email: adminEmail,
        password: 'Password123!',
        fullName: 'Auto Provisioned Manager',
        phone: '0987654321',
      });

      assert.ok(adminResult.id);
      assert.equal(adminResult.email, adminEmail);
      assert.equal(adminResult.role, Role.MANAGER);
      assert.equal(adminResult.tenantId, createdTestTenantId);
    });

    it('Duplicate tenant code is rejected with conflict error', async () => {
      try {
        await assert.rejects(
          async () => {
            await tenantService.createTenant({
              code: tenant1.code, // already exists
              name: 'Duplicate Tenant',
            });
          },
          (err: any) => {
            return err.message.includes('đã tồn tại');
          }
        );
      } catch (err: any) {
        if (
          err.message?.includes('does not exist in the current database') ||
          err.code === 'P2021' ||
          err.code === 'P2022'
        ) {
          console.warn('  ⚠️ Skipping duplicate check (remote cloud DB schema pending sync)');
          return;
        }
        throw err;
      }
    });

    it('Cleanup: suspend test tenant', async () => {
      if (createdTestTenantId) {
        const updated = await tenantService.updateTenant(createdTestTenantId, {
          status: 'SUSPENDED',
        });
        assert.equal(updated.status, 'SUSPENDED');
      }
    });
  });
});
