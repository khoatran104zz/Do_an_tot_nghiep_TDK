import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Role } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  apiSuccess,
  apiError,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
} from '@/lib/api-response';

const provisionAccountSchema = z.object({
  email: z.string().trim().email('Email không đúng định dạng'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

const updateAccountSchema = z
  .object({
    isActive: z.boolean().optional(),
    newPassword: z.string().min(6, 'Mật khẩu mới tối thiểu 6 ký tự').optional(),
  })
  .refine((data) => data.isActive !== undefined || data.newPassword !== undefined, {
    message: 'Cần cung cấp trạng thái khóa/mở hoặc mật khẩu mới',
  });

/**
 * POST /api/residents/[id]/account
 * Cấp tài khoản đăng nhập cổng cư dân (Role.RESIDENT) cho hồ sơ cư dân chưa có tài khoản.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== Role.MANAGER) {
      return apiForbidden('Chỉ Ban quản lý mới có quyền cấp tài khoản cư dân');
    }

    const { id } = await params;
    const body = await req.json();
    const { email, password } = provisionAccountSchema.parse(body);
    const normalizedEmail = email.toLowerCase();

    const resident = await prisma.resident.findUnique({
      where: { id },
      include: { user: { select: { id: true, email: true } } },
    });
    if (!resident) {
      return apiNotFound('Không tìm thấy hồ sơ cư dân');
    }
    if (resident.userId) {
      return apiError('Cư dân này đã có tài khoản đăng nhập', 'ACCOUNT_EXISTS', 409);
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existingUser) {
      return apiError('Email này đã được sử dụng cho tài khoản khác', 'EMAIL_EXISTS', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          fullName: resident.fullName,
          phone: resident.phone,
          role: Role.RESIDENT,
          isActive: true,
        },
        select: {
          id: true,
          email: true,
          isActive: true,
        },
      });

      return tx.resident.update({
        where: { id: resident.id },
        data: {
          userId: user.id,
          email: resident.email || normalizedEmail,
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          user: {
            select: {
              id: true,
              email: true,
              isActive: true,
            },
          },
        },
      });
    });

    return apiSuccess(updated, 'Cấp tài khoản cư dân thành công', undefined, 201);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return apiError(error.errors[0]?.message || 'Dữ liệu không hợp lệ', 'VALIDATION_ERROR', 400);
    }
    return apiError(error.message || 'Cấp tài khoản thất bại', 'PROVISION_FAILED', 500);
  }
}

/**
 * PATCH /api/residents/[id]/account
 * Khóa/mở khóa tài khoản hoặc đặt lại mật khẩu cho cư dân đã có tài khoản.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== Role.MANAGER) {
      return apiForbidden('Chỉ Ban quản lý mới có quyền quản lý tài khoản cư dân');
    }

    const { id } = await params;
    const body = await req.json();
    const { isActive, newPassword } = updateAccountSchema.parse(body);

    const resident = await prisma.resident.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            isActive: true,
          },
        },
      },
    });
    if (!resident) {
      return apiNotFound('Không tìm thấy hồ sơ cư dân');
    }
    if (!resident.user) {
      return apiError('Cư dân này chưa được cấp tài khoản đăng nhập', 'ACCOUNT_NOT_FOUND', 400);
    }
    if (resident.user.role !== Role.RESIDENT) {
      return apiForbidden('Không thể thay đổi tài khoản nhân sự hoặc quản lý tại đây');
    }

    const updateData: { isActive?: boolean; passwordHash?: string } = {};
    if (isActive !== undefined) {
      updateData.isActive = isActive;
    }
    if (newPassword !== undefined) {
      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: resident.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        isActive: true,
      },
    });

    const msg =
      newPassword !== undefined && isActive === undefined
        ? 'Đặt lại mật khẩu cư dân thành công'
        : isActive === false
        ? 'Đã khóa tài khoản cư dân'
        : isActive === true
        ? 'Đã mở khóa tài khoản cư dân'
        : 'Cập nhật tài khoản cư dân thành công';

    return apiSuccess(updatedUser, msg);
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return apiError(error.errors[0]?.message || 'Dữ liệu không hợp lệ', 'VALIDATION_ERROR', 400);
    }
    return apiError(error.message || 'Cập nhật tài khoản thất bại', 'UPDATE_ACCOUNT_FAILED', 500);
  }
}
