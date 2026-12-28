import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { apiSuccess, apiError, apiUnauthorized, apiForbidden, apiNotFound } from '@/lib/api-response';
import { prisma } from '@/lib/prisma';
import { isManager } from '@/lib/permissions';
import { z } from 'zod';

const updateManagerSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (!isManager(session.user.role)) return apiForbidden('Không có quyền truy cập');

    const { id } = await params;
    const manager = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    if (!manager) return apiNotFound('Không tìm thấy tài khoản quản lý');
    return apiSuccess(manager, 'Lấy thông tin quản lý thành công');
  } catch (error: any) {
    return apiError(error.message || 'Lỗi hệ thống', 'FETCH_FAILED', 500);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (!isManager(session.user.role)) return apiForbidden('Không có quyền cập nhật');

    const { id } = await params;
    const body = await req.json();
    const parsed = updateManagerSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id },
      data: parsed,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
      },
    });
    return apiSuccess(updated, 'Cập nhật tài khoản quản lý thành công');
  } catch (error: any) {
    return apiError(error.message || 'Cập nhật thất bại', 'UPDATE_FAILED', 400);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (!isManager(session.user.role)) return apiForbidden('Không có quyền thao tác');

    const { id } = await params;
    if (id === session.user.id) {
      return apiError('Không thể tự vô hiệu hóa chính mình', 'INVALID_ACTION', 400);
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, isActive: true },
    });
    return apiSuccess(updated, 'Đã vô hiệu hóa tài khoản quản lý');
  } catch (error: any) {
    return apiError(error.message || 'Thao tác thất bại', 'DELETE_FAILED', 400);
  }
}
