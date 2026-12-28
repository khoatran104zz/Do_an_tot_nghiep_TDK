import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { Role } from '@prisma/client';
import { prisma } from '../src/lib/prisma';
import { hasPermission, can, isManager } from '../src/lib/permissions';
import {
  authorizeBuildingAccess,
  authorizeApartmentAccess,
  authorizeInvoiceAccess,
  authorizeFeedbackAccess,
  authorizeResidentProfileAccess,
  authorizeVehicleAccess,
  SessionUser,
} from '../src/lib/authorization';

describe('Manager & 5-Role RBAC, Scope Enforcement & IDOR Protection Tests', () => {
  let masterBuilding: any;
  let managerUser: SessionUser;
  let residentUser: SessionUser;
  let otherResidentUser: SessionUser;
  let sampleApartment: any;

  before(async () => {
    masterBuilding = await prisma.building.findFirst({ orderBy: { createdAt: 'asc' } });
    assert.ok(masterBuilding, 'Primary building must exist');

    sampleApartment = await prisma.apartment.findFirst({
      where: { buildingId: masterBuilding.id },
    });
    assert.ok(sampleApartment, 'Sample apartment must exist');

    managerUser = {
      id: 'manager-a-id',
      role: Role.MANAGER,
      email: 'manager@building.com',
    };

    residentUser = {
      id: 'resident-user-id',
      role: Role.RESIDENT,
      email: 'resident@building.com',
      apartmentId: sampleApartment.id,
    };

    otherResidentUser = {
      id: 'other-resident-id',
      role: Role.RESIDENT,
      email: 'other@building.com',
    };
  });

  describe('1. Role Hierarchy & Permission Matrix Checks', () => {
    it('MUST verify role classification helpers in 5-role model', () => {
      assert.equal(isManager(Role.MANAGER), true);
      assert.equal(isManager(Role.RESIDENT), false);
      assert.equal(isManager(Role.STAFF_TECHNICIAN), false);
    });

    it('MUST deny legacy ADMIN role string completely', () => {
      assert.equal(hasPermission('ADMIN', 'building:read'), false);
      assert.equal(can('ADMIN', 'building:create'), false);
      assert.equal(can('ADMIN', 'system:manage'), false);
    });

    it('MUST grant MANAGER operational permissions in single-complex mode', () => {
      assert.equal(can(Role.MANAGER, 'apartment:read'), true);
      assert.equal(can(Role.MANAGER, 'apartment:update'), true);
      assert.equal(can(Role.MANAGER, 'invoice:generate'), true);
      assert.equal(can(Role.MANAGER, 'resident:read'), true);
      assert.equal(can(Role.MANAGER, 'feedback:assign'), true);
      assert.equal(can(Role.MANAGER, 'building:read'), true);
      assert.equal(can(Role.MANAGER, 'staff:delete'), true);
      assert.equal(can(Role.MANAGER, 'building:create'), false);
      assert.equal(can(Role.MANAGER, 'building:delete'), false);
      assert.equal(can(Role.MANAGER, 'system:manage'), false);
    });
  });

  describe('2. Building & Apartment Access', () => {
    it('MUST ALLOW MANAGER to access primary building', async () => {
      const check = await authorizeBuildingAccess(managerUser, masterBuilding.id);
      assert.equal(check.allowed, true);
    });

    it('MUST DENY non-manager from building management', async () => {
      const check = await authorizeBuildingAccess(residentUser, masterBuilding.id);
      assert.equal(check.allowed, false);
      assert.equal(check.statusCode, 403);
    });

    it('MUST ALLOW MANAGER to access apartment in complex', async () => {
      const check = await authorizeApartmentAccess(managerUser, sampleApartment.id);
      assert.equal(check.allowed, true);
    });

    it('MUST DENY unlinked resident from accessing apartment', async () => {
      const check = await authorizeApartmentAccess(otherResidentUser, sampleApartment.id);
      assert.equal(check.allowed, false);
      assert.equal(check.statusCode, 403);
    });
  });

  describe('3. Resource Authorization (Invoice, Feedback, Resident, Vehicle)', () => {
    it('MUST ALLOW MANAGER to access invoices, feedback, resident profiles, and vehicles', async () => {
      assert.equal((await authorizeInvoiceAccess(managerUser, sampleApartment.id)).allowed, true);
      assert.equal((await authorizeFeedbackAccess(managerUser, { apartmentId: sampleApartment.id })).allowed, true);
      assert.equal(
        (await authorizeResidentProfileAccess(managerUser, { id: 'res-1', apartmentId: sampleApartment.id })).allowed,
        true
      );
      assert.equal((await authorizeVehicleAccess(managerUser, sampleApartment.id)).allowed, true);
    });
  });
});
