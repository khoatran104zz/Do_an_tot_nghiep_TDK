import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { Role } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import { hasPermission, isManager } from '../src/lib/permissions';
import { authorizeBuildingAccess, authorizeApartmentAccess, SessionUser } from '../src/lib/authorization';

describe('Single-Complex Security & RBAC Verification (Multi-Tenant Removed)', () => {
  let primaryBuilding: any;
  let sampleApartment: any;
  let managerUser: SessionUser;
  let residentUser: SessionUser;

  before(async () => {
    primaryBuilding = await prisma.building.findFirst({ orderBy: { createdAt: 'asc' } });
    assert.ok(primaryBuilding, 'Primary building must exist');

    sampleApartment = await prisma.apartment.findFirst({
      where: { buildingId: primaryBuilding.id },
    });
    assert.ok(sampleApartment, 'Sample apartment must exist');

    managerUser = {
      id: 'manager-1',
      role: Role.MANAGER,
      email: 'manager@building.com',
    };

    residentUser = {
      id: 'resident-1',
      role: Role.RESIDENT,
      email: 'resident@building.com',
    };
  });

  it('Legacy ADMIN role is completely denied', () => {
    assert.equal(hasPermission('ADMIN', 'building:read'), false);
    assert.equal(hasPermission('ADMIN', 'building:create'), false);
  });

  it('MANAGER has operational access to the complex but NOT platform admin rights', () => {
    assert.equal(isManager(managerUser.role), true);
    assert.equal(hasPermission(managerUser.role, 'building:read'), true);
    assert.equal(hasPermission(managerUser.role, 'apartment:read'), true);
    assert.equal(hasPermission(managerUser.role, 'invoice:create'), true);
    assert.equal(hasPermission(managerUser.role, 'building:create'), false);
    assert.equal(hasPermission(managerUser.role, 'system:manage'), false);
  });

  it('MANAGER can access primary building and apartment', async () => {
    assert.equal((await authorizeBuildingAccess(managerUser, primaryBuilding.id)).allowed, true);
    assert.equal((await authorizeApartmentAccess(managerUser, sampleApartment.id)).allowed, true);
  });

  it('RESIDENT cannot manage building or access unlinked apartment', async () => {
    assert.equal((await authorizeBuildingAccess(residentUser, primaryBuilding.id)).allowed, false);
    assert.equal((await authorizeApartmentAccess(residentUser, sampleApartment.id)).allowed, false);
  });
});
