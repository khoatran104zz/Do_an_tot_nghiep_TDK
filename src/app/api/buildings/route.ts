import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { apiSuccess, apiError, apiUnauthorized, apiForbidden } from '@/lib/api-response';
import { apartmentService } from '@/modules/apartment/apartment.service';
import { buildingSchema } from '@/modules/apartment/apartment.schema';
import { prisma } from '@/lib/prisma';
import { isManager, isStaffRole } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const user = session.user;
    const { searchParams } = new URL(req.url);
    const namesOnly = searchParams.get('namesOnly') === 'true';

    // MANAGER: Strictly limited to assigned buildings within their tenant
    if (isManager(user.role)) {
      const whereClause: any = {
        managers: {
          some: { managerId: user.id },
        },
      };
      if (user.tenantId) {
        whereClause.tenantId = user.tenantId;
      }

      const assignedBuildings = await prisma.building.findMany({
        where: whereClause,
        include: {
          blocks: {
            include: {
              _count: { select: { floors: true, apartments: true } },
            },
          },
          _count: {
            select: { apartments: true, facilities: true, assets: true },
          },
        },
        orderBy: { name: 'asc' },
      });

      if (namesOnly) {
        const names = assignedBuildings.map((b) => b.name);
        return apiSuccess(names, 'Lấy danh sách tên tòa nhà thành công');
      }

      return apiSuccess(assignedBuildings, 'Lấy danh sách tòa nhà phân công thành công');
    }

    // Operational staff: read-only list of buildings within their assigned tenant
    if (isStaffRole(user.role)) {
      if (!user.tenantId) {
        return apiSuccess([], 'Chưa phân công tòa nhà');
      }
      const staffBuildings = await prisma.building.findMany({
        where: { tenantId: user.tenantId },
        select: {
          id: true,
          code: true,
          name: true,
          address: true,
        },
        orderBy: { name: 'asc' },
      });

      if (namesOnly) {
        return apiSuccess(
          staffBuildings.map((b) => b.name),
          'Lấy danh sách tên tòa nhà thành công'
        );
      }
      return apiSuccess(staffBuildings, 'Lấy danh sách tòa nhà làm việc thành công');
    }

    // Resident or unauthorized role trying to query building list
    return apiForbidden('Bạn không có quyền truy cập danh mục tòa nhà');
  } catch (error: any) {
    return apiError(error.message || 'Lỗi khi tải danh sách tòa nhà', 'FETCH_FAILED', 500);
  }
}

export async function POST(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return apiUnauthorized();

  return apiForbidden('Quản lý vận hành (MANAGER) không có quyền khởi tạo tòa nhà mới ở cấp nền tảng');
}
