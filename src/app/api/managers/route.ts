import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { apiSuccess, apiError, apiUnauthorized, apiForbidden } from '@/lib/api-response';
import { prisma } from '@/lib/prisma';
import { isManager } from '@/lib/permissions';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const createManagerSchema = z.object({
  email: z.string().email('Email không đúng định dạng'),
  fullName: z.string().min(2, 'Họ và tên tối thiểu 2 ký tự'),
  phone: z.string().min(9, 'Số điện thoại không hợp lệ').optional().nullable(),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

export async function GET(_req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    if (!isManager(session.user.role)) {
      return apiForbidden('Chỉ Quản lý vận hành (Manager) mới có quyền xem danh sách nhân sự quản lý');
    }

    const [managers, primaryBuilding] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'MANAGER' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          avatarUrl: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.building.findFirst({
        select: { id: true, code: true, name: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const formatted = managers.map((m) => ({
      ...m,
      assignedBuildings: primaryBuilding ? [primaryBuilding] : [],
    }));

    return apiSuccess(formatted, 'Lấy danh sách Quản lý chung cư thành công');
  } catch (error: any) {
    return apiError(error.message || 'Lỗi khi tải danh sách quản lý', 'FETCH_FAILED', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    if (!isManager(session.user.role)) {
      return apiForbidden('Chỉ Quản lý vận hành (Manager) mới có quyền tạo tài khoản quản lý');
    }

    const body = await req.json();
    const parsed = createManagerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: parsed.email.toLowerCase().trim() },
    });
    if (existing) {
      return apiError('Email đã tồn tại trong hệ thống', 'EMAIL_EXISTS', 409);
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const manager = await prisma.user.create({
      data: {
        email: parsed.email.toLowerCase().trim(),
        fullName: parsed.fullName.trim(),
        phone: parsed.phone || null,
        passwordHash,
        role: 'MANAGER',
        isActive: true,
      },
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

    return apiSuccess(manager, 'Tạo tài khoản Quản lý thành công', undefined, 201);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return apiError(error.errors[0]?.message || 'Dữ liệu không hợp lệ', 'VALIDATION_ERROR', 400);
    }
    return apiError(error.message || 'Lỗi khi tạo tài khoản quản lý', 'CREATE_FAILED', 400);
  }
}
