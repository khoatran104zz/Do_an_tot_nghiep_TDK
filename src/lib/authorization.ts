import { prisma } from '@/lib/prisma';
import { Role } from '@prisma/client';
import {
  Permission,
  hasPermission,
  isFinancialRole,
  isTechnicalRole,
  isSecurityRole,
  isManagementRole,
} from './permissions';

export interface SessionUser {
  id: string;
  role: Role | string;
  residentId?: string | null;
  apartmentId?: string | null;
  email?: string | null;
  name?: string | null;
}

export interface AuthorizationResult {
  allowed: boolean;
  error?: string;
  statusCode?: number;
}

/**
 * Check if the user has one of the allowed roles
 */
export function requireRole(
  user: SessionUser,
  allowedRoles: Array<Role | string>
): AuthorizationResult {
  if (!allowedRoles.includes(user.role)) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Bạn không có quyền thực hiện thao tác này',
    };
  }
  return { allowed: true };
}

/**
 * Check if the user has a specific granular permission
 */
export function requirePermission(
  user: SessionUser,
  permission: Permission
): AuthorizationResult {
  if (!hasPermission(user.role, permission)) {
    return {
      allowed: false,
      statusCode: 403,
      error: `Tài khoản (${user.role}) không có quyền thực hiện hành động này (${permission})`,
    };
  }
  return { allowed: true };
}

/**
 * Helper to securely resolve resident profile & apartment ID from database
 * (Never trusts client-supplied query/body parameters)
 */
export async function getVerifiedResidentInfo(
  userId: string,
  prismaClient: any = prisma
): Promise<{ id: string; apartmentId: string | null } | null> {
  if (!prismaClient?.resident?.findUnique) {
    return null;
  }
  const resident = await prismaClient.resident.findUnique({
    where: { userId },
    select: {
      id: true,
      occupancies: {
        where: { isLivingHere: true },
        select: { apartmentId: true },
        take: 1,
      },
      ownedApartments: {
        where: { isCurrent: true },
        select: { apartmentId: true },
        take: 1,
      },
    },
  });

  if (!resident) return null;

  const currentApartmentId =
    resident.occupancies?.[0]?.apartmentId ||
    resident.ownedApartments?.[0]?.apartmentId ||
    null;

  return { id: resident.id, apartmentId: currentApartmentId };
}

/**
 * Single-complex mode: returns all building IDs (typically the single complex building).
 */
export async function getManagerAssignedBuildingIds(
  _userId: string,
  prismaClient: any = prisma
): Promise<string[]> {
  if (!prismaClient?.building?.findMany) {
    return [];
  }
  const buildings = await prismaClient.building.findMany({
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });
  return buildings.map((b: { id: string }) => b.id);
}

/**
 * Authorize building resource access (single-complex mode: MANAGER has access to the complex).
 */
export async function authorizeBuildingAccess(
  user: SessionUser,
  _buildingId: string,
  _prismaClient: any = prisma
): Promise<AuthorizationResult> {
  if (user.role === Role.MANAGER || user.role === 'MANAGER') {
    return { allowed: true };
  }

  return {
    allowed: false,
    statusCode: 403,
    error: 'Bạn không có quyền quản lý tòa nhà này',
  };
}

/**
 * Resolve buildingId for an apartment
 */
export async function resolveApartmentBuildingId(
  apartmentId: string,
  prismaClient: any = prisma
): Promise<string | null> {
  if (!prismaClient?.apartment?.findUnique) {
    return null;
  }
  const apt = await prismaClient.apartment.findUnique({
    where: { id: apartmentId },
    select: {
      buildingId: true,
      block: { select: { buildingId: true } },
    },
  });
  return apt?.buildingId || apt?.block?.buildingId || null;
}

/**
 * Authorize apartment resource access.
 * - Resident can ONLY access their own apartment.
 * - Manager can access apartments in the complex (fail-closed if apartment has no buildingId).
 */
export async function authorizeApartmentAccess(
  user: SessionUser,
  targetApartmentId: string,
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  if (user.role === Role.RESIDENT || user.role === 'RESIDENT') {
    const resident = await getVerifiedResidentInfo(user.id, prismaClient);

    if (!resident || resident.apartmentId !== targetApartmentId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Bạn không có quyền truy cập thông tin căn hộ khác',
      };
    }
    return { allowed: true };
  }

  if (user.role === Role.MANAGER || user.role === 'MANAGER') {
    const buildingId = await resolveApartmentBuildingId(targetApartmentId, prismaClient);
    if (!buildingId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Căn hộ không tồn tại hoặc chưa được phân bổ tòa nhà hợp lệ',
      };
    }
    return { allowed: true };
  }

  return {
    allowed: false,
    statusCode: 403,
    error: 'Bạn không có quyền truy cập thông tin căn hộ này',
  };
}

/**
 * Authorize invoice resource access.
 * - Resident can ONLY view and pay invoices belonging to their own apartment.
 * - MANAGER has financial management access (fail-closed if apartment has no buildingId).
 * - Operational staff (Technician, Security, Receptionist) are FORBIDDEN.
 */
export async function authorizeInvoiceAccess(
  user: SessionUser,
  invoiceApartmentId: string,
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  if (user.role === Role.RESIDENT || user.role === 'RESIDENT') {
    const resident = await getVerifiedResidentInfo(user.id, prismaClient);

    if (!resident || resident.apartmentId !== invoiceApartmentId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Bạn không có quyền truy cập hóa đơn của căn hộ khác',
      };
    }
    return { allowed: true };
  }

  if (!isFinancialRole(user.role)) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Nhân viên vận hành không có quyền truy cập hóa đơn tài chính',
    };
  }

  const buildingId = await resolveApartmentBuildingId(invoiceApartmentId, prismaClient);
  if (!buildingId) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Hóa đơn căn hộ không hợp lệ hoặc chưa được gắn với tòa nhà',
    };
  }
  return { allowed: true };
}

/**
 * Authorize feedback / maintenance ticket resource access.
 * - Resident can ONLY view tickets created by themselves or for their apartment.
 * - Technical Staff & Manager have maintenance access.
 */
export async function authorizeFeedbackAccess(
  user: SessionUser,
  feedback: { residentId?: string | null; apartmentId?: string | null },
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  if (user.role === Role.RESIDENT || user.role === 'RESIDENT') {
    const resident = await getVerifiedResidentInfo(user.id, prismaClient);

    if (
      !resident ||
      (feedback.residentId !== resident.id && feedback.apartmentId !== resident.apartmentId)
    ) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Bạn không có quyền truy cập phản ánh sự cố của người khác',
      };
    }
    return { allowed: true };
  }

  if (!isTechnicalRole(user.role)) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Vị trí công việc của bạn không có quyền xử lý sự cố kỹ thuật',
    };
  }

  return { allowed: true };
}

/**
 * Authorize contract resource access.
 * - Resident can ONLY view contracts belonging to their own apartment.
 * - Manager has management access (fail-closed if apartment has no buildingId).
 */
export async function authorizeContractAccess(
  user: SessionUser,
  contractApartmentId: string,
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  if (user.role === Role.RESIDENT || user.role === 'RESIDENT') {
    const resident = await getVerifiedResidentInfo(user.id, prismaClient);

    if (!resident || resident.apartmentId !== contractApartmentId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Bạn không có quyền truy cập hợp đồng của căn hộ khác',
      };
    }
    return { allowed: true };
  }

  if (!isManagementRole(user.role)) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Nhân viên vận hành không có quyền truy cập hồ sơ hợp đồng pháp lý',
    };
  }

  const buildingId = await resolveApartmentBuildingId(contractApartmentId, prismaClient);
  if (!buildingId) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Hợp đồng căn hộ không hợp lệ hoặc chưa được gắn với tòa nhà',
    };
  }
  return { allowed: true };
}

/**
 * Authorize resident profile access.
 * - Resident can ONLY view their own profile or fellow members in same apartment.
 * - Manager has access to residents in the complex.
 * - Security/Technician are denied full sensitive resident profiles.
 */
export async function authorizeResidentProfileAccess(
  user: SessionUser,
  targetResident: { id: string; apartmentId?: string | null },
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  if (user.role === Role.RESIDENT || user.role === 'RESIDENT') {
    const ownResident = await getVerifiedResidentInfo(user.id, prismaClient);

    if (!ownResident) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Tài khoản chưa được kích hoạt hồ sơ cư dân',
      };
    }

    const isSelf = ownResident.id === targetResident.id;
    const isCoResident =
      Boolean(ownResident.apartmentId) && ownResident.apartmentId === targetResident.apartmentId;

    if (!isSelf && !isCoResident) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Bạn không có quyền truy cập thông tin cư dân khác',
      };
    }
    return { allowed: true };
  }

  if (user.role === Role.STAFF_SECURITY || user.role === Role.STAFF_TECHNICIAN) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Vị trí công việc của bạn không có quyền xem hồ sơ cư dân chi tiết',
    };
  }

  if (user.role === Role.MANAGER || user.role === 'MANAGER') {
    if (!targetResident.apartmentId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Không xác định được căn hộ của cư dân',
      };
    }
    const buildingId = await resolveApartmentBuildingId(targetResident.apartmentId, prismaClient);
    if (!buildingId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Cư dân thuộc căn hộ chưa được gắn với tòa nhà hợp lệ',
      };
    }
    return { allowed: true };
  }

  return { allowed: true };
}

/**
 * Authorize vehicle & parking card resource access.
 * - Resident can ONLY view/manage vehicles belonging to their own apartment.
 * - Manager and Security have access.
 */
export async function authorizeVehicleAccess(
  user: SessionUser,
  vehicleApartmentId: string,
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  if (user.role === Role.RESIDENT || user.role === 'RESIDENT') {
    const resident = await getVerifiedResidentInfo(user.id, prismaClient);

    if (!resident || !resident.apartmentId || resident.apartmentId !== vehicleApartmentId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'Bạn không có quyền truy cập phương tiện của căn hộ khác',
      };
    }
    return { allowed: true };
  }

  if (!isSecurityRole(user.role)) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'Chỉ nhân viên an ninh và BQL mới có quyền quản lý phương tiện & thẻ xe',
    };
  }

  return { allowed: true };
}

/**
 * Authorize access to a Parking Area
 */
export async function authorizeParkingAreaAccess(
  user: SessionUser,
  areaId: string,
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  const area = await prismaClient.parkingArea.findUnique({
    where: { id: areaId },
    select: { buildingId: true },
  });

  if (!area) {
    return { allowed: false, statusCode: 404, error: 'Không tìm thấy khu vực đỗ xe' };
  }

  if (user.role === Role.MANAGER || user.role === 'MANAGER') {
    return { allowed: true };
  }

  return { allowed: true };
}

/**
 * Authorize access to a Parking Slot
 */
export async function authorizeParkingSlotAccess(
  user: SessionUser,
  slotId: string,
  prismaClient: any = prisma
): Promise<AuthorizationResult> {
  const slot = await prismaClient.parkingSlot.findUnique({
    where: { id: slotId },
    include: {
      area: { select: { buildingId: true } },
    },
  });

  if (!slot) {
    return { allowed: false, statusCode: 404, error: 'Không tìm thấy vị trí đỗ xe' };
  }

  if (user.role === Role.MANAGER || user.role === 'MANAGER') {
    return { allowed: true };
  }

  return { allowed: true };
}
