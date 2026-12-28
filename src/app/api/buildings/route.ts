import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { apiSuccess, apiError, apiUnauthorized, apiForbidden } from '@/lib/api-response';
import { prisma } from '@/lib/prisma';
import { isManager, isStaffRole } from '@/lib/permissions';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const user = session.user;
    const { searchParams } = new URL(req.url);
    const namesOnly = searchParams.get('namesOnly') === 'true';

    // Single-complex mode: Manager and operational staff can read the complex building info
    if (isManager(user.role)) {
      const buildings = await prisma.building.findMany({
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
        orderBy: { createdAt: 'asc' },
      });

      if (namesOnly) {
        return apiSuccess(
          buildings.map((b) => b.name),
          'Lấy danh sách tên tòa nhà thành công'
        );
      }

      return apiSuccess(buildings, 'Lấy thông tin khu chung cư thành công');
    }

    if (isStaffRole(user.role)) {
      const buildings = await prisma.building.findMany({
        select: {
          id: true,
          code: true,
          name: true,
          address: true,
        },
        orderBy: { createdAt: 'asc' },
      });

      if (namesOnly) {
        return apiSuccess(
          buildings.map((b) => b.name),
          'Lấy danh sách tên tòa nhà thành công'
        );
      }

      return apiSuccess(buildings, 'Lấy thông tin khu chung cư thành công');
    }

    return apiForbidden('Bạn không có quyền truy cập danh mục tòa nhà');
  } catch (error: any) {
    return apiError(error.message || 'Lỗi khi tải thông tin tòa nhà', 'FETCH_FAILED', 500);
  }
}

export async function POST(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return apiUnauthorized();

  return apiForbidden('Hệ thống vận hành theo mô hình 1 khu chung cư duy nhất, không hỗ trợ tạo thêm tòa nhà mới');
}
